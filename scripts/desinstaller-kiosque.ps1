#Requires -Version 5.1
<#
  WorkOS - desinstallation du mode kiosque : remet TOUT comme avant
  ================================================================

  A lancer depuis ton compte PRINCIPAL, dans PowerShell "Executer en tant qu'administrateur" :
      powershell -ExecutionPolicy Bypass -File "C:\Program Files\WorkOS\resources\scripts\desinstaller-kiosque.ps1"

  Options :
      -Simulation       montre ce qui serait remis en place, sans rien changer
      -SupprimerCompte  supprime aussi le compte Windows "Creation" (ses fichiers du dossier C:\Users\Creation restent)

  Ce que fait ce script : relit C:\ProgramData\WorkOS\sauvegarde-kiosque.json et, pour chaque valeur du registre
  modifiee par installer-kiosque.ps1, remet l'ancienne valeur (ou la supprime si elle n'existait pas avant).
  Fonctionne aussi depuis le mode sans echec de Windows.
#>

param(
  [switch]$Simulation,
  [switch]$SupprimerCompte
)

$ErrorActionPreference = 'Stop'
$fichierSauvegarde = Join-Path $env:ProgramData 'WorkOS\sauvegarde-kiosque.json'
$ruche = 'HKU\WorkOS_Creation'
$rucheMontee = $false

function Ecrire($texte, $couleur = 'Gray') { Write-Host $texte -ForegroundColor $couleur }

try {
  Ecrire 'WorkOS - desinstallation du mode kiosque' 'White'
  if ($Simulation) { Ecrire 'MODE SIMULATION : rien ne sera modifie.' 'Yellow' }

  $admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $admin -and -not $Simulation) { throw 'Lance PowerShell en tant qu''administrateur.' }
  if (-not (Test-Path $fichierSauvegarde)) { throw "Aucune sauvegarde trouvee ($fichierSauvegarde) : le mode kiosque n'est pas installe, ou la sauvegarde a ete supprimee. Voir le README, section 'Je suis bloque', pour la methode manuelle." }

  $s = Get-Content $fichierSauvegarde -Raw -Encoding UTF8 | ConvertFrom-Json
  Ecrire "Sauvegarde du $($s.date) pour le compte $($s.compte)"

  $besoinRuche = @($s.valeurs | Where-Object { $_.cle -like 'HKU\WorkOS_Creation*' }).Count -gt 0
  if ($besoinRuche) {
    $compte = Get-LocalUser -Name $s.compte -ErrorAction SilentlyContinue
    $profil = if ($compte) { Get-CimInstance Win32_UserProfile | Where-Object { $_.SID -eq $compte.SID.Value } } else { $null }
    if ($profil -and $profil.Loaded) { throw "Le compte $($s.compte) est connecte. Deconnecte-le d'abord (Gestionnaire des taches > Utilisateurs)." }
    if (-not $Simulation) {
      & reg.exe load $ruche $s.ntuser | Out-Null
      if ($LASTEXITCODE -ne 0) { throw "Impossible de charger $($s.ntuser)" }
      $rucheMontee = $true
    }
  }

  # Remise en place dans l'ordre inverse
  $valeurs = @($s.valeurs)
  [array]::Reverse($valeurs)
  foreach ($v in $valeurs) {
    $chemin = 'Registry::' + $v.cle
    if ($v.existait) {
      Ecrire ("  remis : {0}\{1}" -f $v.cle, $v.nom)
      if (-not $Simulation) {
        if ($v.nom -eq 'DefaultPassword' -and $null -eq $v.valeur) { Remove-ItemProperty -Path $chemin -Name $v.nom -ErrorAction SilentlyContinue; continue }
        if (-not (Test-Path $chemin)) { New-Item -Path $chemin -Force | Out-Null }
        New-ItemProperty -Path $chemin -Name $v.nom -Value $v.valeur -PropertyType $v.type -Force | Out-Null
      }
    } else {
      Ecrire ("  supprime : {0}\{1} (n'existait pas avant)" -f $v.cle, $v.nom)
      if (-not $Simulation -and (Test-Path $chemin)) { Remove-ItemProperty -Path $chemin -Name $v.nom -ErrorAction SilentlyContinue }
    }
  }

  if ($rucheMontee) {
    [gc]::Collect(); [gc]::WaitForPendingFinalizers(); Start-Sleep -Milliseconds 500
    & reg.exe unload $ruche | Out-Null
    $rucheMontee = $false
  }

  if ($SupprimerCompte) {
    Ecrire "  Suppression du compte Windows $($s.compte)" 'Yellow'
    if (-not $Simulation) { Remove-LocalUser -Name $s.compte -ErrorAction SilentlyContinue }
  }

  if (-not $Simulation) { Rename-Item $fichierSauvegarde ("sauvegarde-kiosque-restauree-{0}.json" -f (Get-Date -Format 'yyyyMMdd-HHmmss')) }
  Ecrire ''
  Ecrire $(if ($Simulation) { 'Simulation terminee : rien n''a ete modifie.' } else { 'Tout est revenu comme avant. Le compte Creation retrouve un bureau Windows normal.' }) 'Green'
} catch {
  Write-Host ''
  Write-Host ('ERREUR : ' + $_.Exception.Message) -ForegroundColor Red
  if ($rucheMontee) { [gc]::Collect(); & reg.exe unload $ruche | Out-Null }
  exit 1
}
