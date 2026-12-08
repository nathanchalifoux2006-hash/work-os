#Requires -Version 5.1
<#
  WorkOS - installation du mode kiosque (mode verrouille)
  =======================================================

  A LANCER TOI-MEME, depuis ton compte PRINCIPAL (administrateur), dans PowerShell "Executer en tant qu'administrateur" :
      powershell -ExecutionPolicy Bypass -File "C:\Program Files\WorkOS\resources\scripts\installer-kiosque.ps1"

  Pour voir ce que le script ferait SANS RIEN CHANGER :
      ... installer-kiosque.ps1 -Simulation

  Ce que fait ce script (et rien d'autre) :
    1. Verifie que tu es administrateur et que tu n'es PAS sur le compte vise (ton compte principal n'est jamais modifie).
    2. Cree le compte Windows standard (non administrateur) "Creation" s'il n'existe pas (tu choisis son mot de passe).
    3. Sauvegarde chaque valeur du registre AVANT de la modifier, dans C:\ProgramData\WorkOS\sauvegarde-kiosque.json.
    4. Pour le compte Creation UNIQUEMENT (sa ruche de registre NTUSER.DAT) :
         - remplace son bureau (Shell) par le lanceur de WorkOS : pas de barre des taches, pas de menu Demarrer ;
         - desactive le Gestionnaire des taches (DisableTaskMgr) ;
         - desactive les raccourcis de la touche Windows et la boite Executer (NoWinKeys, NoRun) ;
         - ajoute la variable WORKOS_KIOSQUE=1.
       "Changer d'utilisateur" et "Se deconnecter" restent disponibles (Ctrl+Alt+Suppr).
    5. Option -ConnexionAuto : connexion automatique au compte Creation au demarrage du PC.

  Pour tout annuler : desinstaller-kiosque.ps1 (remet chaque valeur comme avant).
  Si tu es bloque : voir le README, section "Je suis bloque, que faire ?".
#>

param(
  [switch]$Simulation,
  [string]$NomCompte = 'Creation',
  [string]$CheminWorkOS = "$env:ProgramFiles\WorkOS\WorkOS.exe",
  [switch]$ConnexionAuto,
  [switch]$Forcer
)

$ErrorActionPreference = 'Stop'
$dossierDonnees = Join-Path $env:ProgramData 'WorkOS'
$fichierSauvegarde = Join-Path $dossierDonnees 'sauvegarde-kiosque.json'
$ruche = 'HKU\WorkOS_Creation'
$rucheMontee = $false
$compteCree = $false
$sauvegarde = New-Object System.Collections.ArrayList

function Ecrire($texte, $couleur = 'Gray') { Write-Host $texte -ForegroundColor $couleur }
function Etape($texte) { Write-Host ''; Write-Host "== $texte" -ForegroundColor Cyan }

function Lire-Valeur([string]$cle, [string]$nom) {
  # Renvoie @{existait; valeur; type} pour une valeur du registre (cle au format HKU\... ou HKLM\...)
  $chemin = 'Registry::' + $cle
  if (-not (Test-Path $chemin)) { return @{ existait = $false; valeur = $null; type = $null } }
  $item = Get-Item $chemin
  if ($item.GetValueNames() -notcontains $nom) { return @{ existait = $false; valeur = $null; type = $null } }
  return @{ existait = $true; valeur = $item.GetValue($nom, $null, 'DoNotExpandEnvironmentNames'); type = $item.GetValueKind($nom).ToString() }
}

function Definir-Valeur([string]$cle, [string]$nom, $valeur, [string]$type = 'String', [string]$pourquoi = '') {
  $avant = Lire-Valeur $cle $nom
  [void]$sauvegarde.Add([ordered]@{ cle = $cle; nom = $nom; existait = $avant.existait; valeur = $avant.valeur; type = $avant.type })
  $affiche = if ($nom -eq 'DefaultPassword') { '********' } else { $valeur }
  Ecrire ("  {0}\{1} = {2}   ({3})" -f $cle, $nom, $affiche, $pourquoi)
  if ($Simulation) { return }
  $chemin = 'Registry::' + $cle
  if (-not (Test-Path $chemin)) { New-Item -Path $chemin -Force | Out-Null }
  New-ItemProperty -Path $chemin -Name $nom -Value $valeur -PropertyType $type -Force | Out-Null
}

function Demonter-Ruche {
  if ($rucheMontee) {
    [gc]::Collect(); [gc]::WaitForPendingFinalizers()
    Start-Sleep -Milliseconds 500
    & reg.exe unload $ruche | Out-Null
    $script:rucheMontee = $false
  }
}

try {
  Ecrire 'WorkOS - installation du mode kiosque' 'White'
  if ($Simulation) { Ecrire 'MODE SIMULATION : rien ne sera modifie.' 'Yellow' }

  Etape '1. Verifications'
  $admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $admin -and -not $Simulation) { throw 'Lance PowerShell en tant qu''administrateur (clic droit > Executer en tant qu''administrateur).' }
  if ($env:USERNAME -ieq $NomCompte) { throw "Tu es connecte sur le compte $NomCompte. Lance ce script depuis ton compte principal : le mode kiosque ne doit jamais s'appliquer au compte qui sert de porte de sortie." }
  $edition = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion').EditionID
  Ecrire "  Edition de Windows : $edition"
  if ($edition -match 'Core|Home') {
    Ecrire '  Windows Famille : la methode utilisee (Shell par utilisateur dans le registre) fonctionne, mais sans strategies de groupe.' 'Yellow'
  } else {
    Ecrire '  Windows Pro : methode = Shell par utilisateur dans le registre (Shell Launcher de Microsoft demande Entreprise/Education).'
  }
  if (-not (Test-Path $CheminWorkOS)) { throw "WorkOS introuvable : $CheminWorkOS. Installe d'abord WorkOS (installateur .exe, pour tous les utilisateurs)." }
  $lanceur = Join-Path (Split-Path $CheminWorkOS) 'resources\scripts\lanceur-kiosque.ps1'
  if (-not (Test-Path $lanceur)) { throw "Lanceur introuvable : $lanceur" }
  if ((Test-Path $fichierSauvegarde) -and -not $Forcer) { throw "Le mode kiosque semble deja installe (sauvegarde trouvee : $fichierSauvegarde). Lance d'abord desinstaller-kiosque.ps1, ou ajoute -Forcer." }
  Ecrire '  OK' 'Green'

  Etape "2. Compte Windows '$NomCompte'"
  $compte = Get-LocalUser -Name $NomCompte -ErrorAction SilentlyContinue
  if (-not $compte) {
    Ecrire "  Le compte n'existe pas : il va etre cree (compte standard, sans droits administrateur)."
    if (-not $Simulation) {
      $mdp = Read-Host -AsSecureString "  Choisis le mot de passe Windows du compte $NomCompte"
      $compte = New-LocalUser -Name $NomCompte -Password $mdp -FullName 'WorkOS Creation' -Description 'Compte de creation verrouille par WorkOS' -PasswordNeverExpires
      Add-LocalGroupMember -SID 'S-1-5-32-545' -Member $NomCompte  # groupe Utilisateurs (quel que soit la langue de Windows)
      $compteCree = $true
      Ecrire '  Compte cree.' 'Green'
    }
  } else {
    Ecrire '  Le compte existe deja.'
  }
  if ($compte) {
    $admins = Get-LocalGroupMember -SID 'S-1-5-32-544' -ErrorAction SilentlyContinue | Where-Object { $_.SID -eq $compte.SID }
    if ($admins) { throw "Le compte $NomCompte est administrateur. Pour ta securite, le mode kiosque ne s'installe que sur un compte standard." }
  }

  Etape '3. Profil du compte'
  $profil = if ($compte) { Get-CimInstance Win32_UserProfile | Where-Object { $_.SID -eq $compte.SID.Value } } else { $null }
  if (-not $profil) {
    Ecrire "  Le profil de $NomCompte n'existe pas encore." 'Yellow'
    Ecrire "  -> Connecte-toi UNE fois au compte $NomCompte (Ctrl+Alt+Suppr > Changer d'utilisateur), attends le bureau, deconnecte-toi, puis relance ce script." 'Yellow'
    if (-not $Simulation) { exit 0 }
    $ntuser = "C:\Users\$NomCompte\NTUSER.DAT"
  } else {
    if ($profil.Loaded) { throw "Le compte $NomCompte est connecte en ce moment. Deconnecte-le (Gestionnaire des taches > Utilisateurs > Se deconnecter), puis relance." }
    $ntuser = Join-Path $profil.LocalPath 'NTUSER.DAT'
  }
  Ecrire "  Ruche du compte : $ntuser"
  if (-not $Simulation) {
    & reg.exe load $ruche $ntuser | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Impossible de charger $ntuser" }
    $rucheMontee = $true
  }

  Etape "4. Modifications (compte $NomCompte uniquement)"
  $shell = "powershell.exe -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -File `"$lanceur`" -Exe `"$CheminWorkOS`""
  Definir-Valeur "$ruche\Software\Microsoft\Windows NT\CurrentVersion\Winlogon" 'Shell' $shell 'String' 'WorkOS remplace le bureau : pas de barre des taches ni de menu Demarrer'
  Definir-Valeur "$ruche\Software\Microsoft\Windows\CurrentVersion\Policies\System" 'DisableTaskMgr' 1 'DWord' 'Gestionnaire des taches desactive (Changer d''utilisateur et Se deconnecter restent)'
  Definir-Valeur "$ruche\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" 'NoWinKeys' 1 'DWord' 'raccourcis de la touche Windows desactives'
  Definir-Valeur "$ruche\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer" 'NoRun' 1 'DWord' 'boite Executer desactivee'
  Definir-Valeur "$ruche\Environment" 'WORKOS_KIOSQUE' '1' 'String' 'WorkOS sait qu''il est en mode verrouille'

  if ($ConnexionAuto) {
    Etape '5. Connexion automatique au demarrage (option)'
    Ecrire '  Attention : Windows stocke alors le mot de passe du compte Creation dans le registre (lisible par un administrateur).' 'Yellow'
    Ecrire '  Plus sur : l''outil Autologon de Microsoft Sysinternals, qui le chiffre. Voir le README.' 'Yellow'
    $mdpAuto = if ($Simulation) { 'simulation' } else { [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR((Read-Host -AsSecureString "  Mot de passe Windows du compte $NomCompte (pour la connexion auto)"))) }
    $wl = 'HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon'
    Definir-Valeur $wl 'AutoAdminLogon' '1' 'String' 'connexion automatique'
    Definir-Valeur $wl 'DefaultUserName' $NomCompte 'String' 'compte connecte automatiquement'
    Definir-Valeur $wl 'DefaultDomainName' $env:COMPUTERNAME 'String' 'ordinateur local'
    Definir-Valeur $wl 'DefaultPassword' $mdpAuto 'String' 'mot de passe du compte Creation'
  }

  Etape '6. Sauvegarde'
  $donnees = [ordered]@{ date = (Get-Date).ToString('s'); compte = $NomCompte; sid = $(if ($compte) { $compte.SID.Value } else { '' }); ntuser = $ntuser; compteCreeParWorkOS = $compteCree; valeurs = $sauvegarde }
  foreach ($v in $donnees.valeurs) { if ($v.nom -eq 'DefaultPassword') { $v.valeur = $null } }
  Ecrire "  $($sauvegarde.Count) valeurs sauvegardees dans $fichierSauvegarde"
  if (-not $Simulation) {
    New-Item -ItemType Directory -Force -Path $dossierDonnees | Out-Null
    $donnees | ConvertTo-Json -Depth 5 | Set-Content -Path $fichierSauvegarde -Encoding UTF8
  }

  Demonter-Ruche
  Etape 'Termine'
  if ($Simulation) {
    Ecrire 'Simulation terminee : rien n''a ete modifie.' 'Yellow'
  } else {
    Ecrire 'Le mode kiosque est installe pour le compte Creation.' 'Green'
    Ecrire 'AVANT de t''en servir, teste toutes les sorties (README, section "Tester les sorties") :' 'White'
    Ecrire '  - Ctrl+Alt+Suppr > Changer d''utilisateur > ton compte principal' 'White'
    Ecrire '  - quitter WorkOS avec ton mot de passe (la session se ferme)' 'White'
    Ecrire '  - le code de secours' 'White'
    Ecrire '  - desinstaller-kiosque.ps1 depuis ton compte principal' 'White'
  }
} catch {
  Write-Host ''
  Write-Host ('ERREUR : ' + $_.Exception.Message) -ForegroundColor Red
  Demonter-Ruche
  exit 1
}
