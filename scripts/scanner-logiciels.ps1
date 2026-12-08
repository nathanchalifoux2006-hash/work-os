# WorkOS - liste des programmes installes (lecture seule, ne modifie rien).
# Sources : cles Uninstall du registre (32 et 64 bits, machine et utilisateur),
# raccourcis du menu Demarrer, applications du Microsoft Store (Get-StartApps).
# Sortie : un seul objet JSON sur la sortie standard.

$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$cles = @(
  'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
  'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
  'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
  'HKCU:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
)
$registre = foreach ($c in $cles) {
  Get-ItemProperty $c | Where-Object { $_.DisplayName } | ForEach-Object {
    [pscustomobject]@{ nom = "$($_.DisplayName)"; dossier = "$($_.InstallLocation)"; icone = "$($_.DisplayIcon)" }
  }
}

$shell = New-Object -ComObject WScript.Shell
$dossiers = @("$env:ProgramData\Microsoft\Windows\Start Menu\Programs", "$env:APPDATA\Microsoft\Windows\Start Menu\Programs")
$raccourcis = foreach ($d in $dossiers) {
  Get-ChildItem -Path $d -Recurse -Filter *.lnk | ForEach-Object {
    $cible = $shell.CreateShortcut($_.FullName).TargetPath
    if ($cible -and $cible.ToLower().EndsWith('.exe')) {
      [pscustomobject]@{ nom = $_.BaseName; cible = $cible }
    }
  }
}

$store = @()
try { $store = Get-StartApps | ForEach-Object { [pscustomobject]@{ nom = $_.Name; id = $_.AppID } } } catch {}

@{ registre = @($registre); raccourcis = @($raccourcis); store = @($store) } | ConvertTo-Json -Compress -Depth 3
