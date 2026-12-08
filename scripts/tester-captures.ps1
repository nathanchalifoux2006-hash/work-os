# Outil de développement : compile WorkOS puis l'exécute en mode capture (données temporaires,
# ta vraie base n'est pas touchée). Usage : .\scripts\tester-captures.ps1 -Script tests\capture\phase1.json -Sortie C:\chemin\captures
param(
  [Parameter(Mandatory = $true)][string]$Script,
  [Parameter(Mandatory = $true)][string]$Sortie,
  [string]$Donnees = "$env:TEMP\workos-test-donnees",
  [switch]$GarderDonnees,
  [int]$Delai = 120
)
$env:Path = [System.Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [System.Environment]::GetEnvironmentVariable('Path', 'User')
Set-Location (Join-Path $PSScriptRoot '..')
$b = npx electron-vite build 2>&1
if ($LASTEXITCODE -ne 0) { $b | Select-Object -Last 30; exit 1 }
if (-not $GarderDonnees) { Remove-Item -Recurse -Force $Donnees -ErrorAction SilentlyContinue }
Remove-Item -Recurse -Force $Sortie -ErrorAction SilentlyContinue
$env:WORKOS_DATA = $Donnees
$env:WORKOS_CAPTURE = $Sortie
$env:WORKOS_CAPTURE_SCRIPT = (Resolve-Path $Script).Path
$p = Start-Process -FilePath 'node_modules\electron\dist\electron.exe' -ArgumentList '.' -PassThru -RedirectStandardError "$Sortie.err.txt" -RedirectStandardOutput "$Sortie.out.txt"
if (-not $p.WaitForExit($Delai * 1000)) { $p.Kill(); 'DELAI DEPASSE' }
Get-ChildItem $Sortie -ErrorAction SilentlyContinue | ForEach-Object { $_.Name }
'--- journal ---'
Get-Content "$Sortie\journal.txt" -ErrorAction SilentlyContinue | Where-Object { $_ -notmatch 'Download the React DevTools' } | Select-Object -Last 40
'--- erreurs processus principal ---'
Get-Content "$Sortie.err.txt" -ErrorAction SilentlyContinue | Select-Object -Last 20
