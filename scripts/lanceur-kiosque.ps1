# WorkOS - lanceur du compte « Creation » (remplace le bureau Windows de ce compte).
# Installe par installer-kiosque.ps1 comme « shell » du compte Creation uniquement.
# - Lance WorkOS en mode verrouille (--kiosque).
# - Si WorkOS plante, il est relance automatiquement (5 fois maximum en 2 minutes).
# - Si tu quittes WorkOS avec ton mot de passe, la session se ferme : tu reviens a l'ecran de connexion
#   et tu peux choisir ton compte principal.

param([string]$Exe = "$env:ProgramFiles\WorkOS\WorkOS.exe")

$relances = @()
while ($true) {
  if (-not (Test-Path $Exe)) {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show("WorkOS est introuvable ($Exe). La session va se fermer : connecte-toi a ton compte principal.", 'WorkOS') | Out-Null
    shutdown.exe /l
    exit 1
  }
  $p = Start-Process -FilePath $Exe -ArgumentList '--kiosque' -PassThru
  $p.WaitForExit()
  if ($p.ExitCode -eq 0) {
    # Sortie normale (mot de passe + compte a rebours) : on ferme la session.
    shutdown.exe /l
    exit 0
  }
  # Plantage : on relance, sauf s'il plante en boucle.
  $maintenant = Get-Date
  $relances = @($relances | Where-Object { ($maintenant - $_).TotalSeconds -lt 120 }) + $maintenant
  if ($relances.Count -ge 5) {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show("WorkOS a plante plusieurs fois de suite. La session va se fermer : connecte-toi a ton compte principal et lance desinstaller-kiosque.ps1 si besoin.", 'WorkOS') | Out-Null
    shutdown.exe /l
    exit 1
  }
  Start-Sleep -Seconds 2
}
