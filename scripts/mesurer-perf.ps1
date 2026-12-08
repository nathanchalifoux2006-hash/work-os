# Outil de développement : mesure le CPU et la mémoire de WorkOS au repos sur l'accueil (10 s, après 15 s de chauffe).
param([string]$Sortie = "$env:TEMP\workos-perf", [int]$Chauffe = 15, [string]$Scenario = 'tests\capture\repos.json')
$env:Path = [System.Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [System.Environment]::GetEnvironmentVariable('Path', 'User')
Set-Location (Join-Path $PSScriptRoot '..')
npx electron-vite build 2>&1 | Out-Null
Remove-Item -Recurse -Force "$Sortie-donnees" -ErrorAction SilentlyContinue
$env:WORKOS_DATA = "$Sortie-donnees"; $env:WORKOS_CAPTURE = $Sortie; $env:WORKOS_CAPTURE_SCRIPT = (Resolve-Path $Scenario).Path
$p = Start-Process -FilePath 'node_modules\electron\dist\electron.exe' -ArgumentList '.' -PassThru
Start-Sleep -Seconds $Chauffe
$racine = (Resolve-Path 'node_modules\electron\dist\electron.exe').Path
function Mesure { Get-Process electron -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $racine } }
$a = Mesure | Measure-Object CPU -Sum
Start-Sleep -Seconds 10
$b = Mesure
$cpu = (($b | Measure-Object CPU -Sum).Sum - $a.Sum) / 10 / [Environment]::ProcessorCount * 100
$mem = ($b | Measure-Object WorkingSet64 -Sum).Sum / 1MB
"CPU moyen : {0:N1} % de la machine ({1} coeurs) | Memoire : {2:N0} Mo | processus : {3}" -f $cpu, [Environment]::ProcessorCount, $mem, $b.Count
$p.WaitForExit(30000) | Out-Null
