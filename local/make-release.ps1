# Builds the zip to attach to a GitHub release. Never includes trials, backups or git files.
# Usage, from the main folder:
#   powershell -ExecutionPolicy Bypass -File local\make-release.ps1 0.1.0
param([Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string]$Version)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$name = "aao-editor-v$Version-windows-x64"
$zip = "$root\release\$name.zip"
$tmp = Join-Path $env:TEMP ('aao-release-' + [guid]::NewGuid())
$out = "$tmp\$name"
try {
    if (Test-Path $zip) { throw "$zip already exists. Use a new version number, or delete it first." }
    if (-not (Test-Path "$root\php\php.exe")) { throw 'PHP is missing. Run Start Editor.bat once, then try again.' }

    New-Item -ItemType Directory -Force $out, "$root\release" | Out-Null
    foreach ($item in 'app', 'docs', 'local', 'README.md', 'Start Editor.bat') {
        Copy-Item "$root\$item" $out -Recurse
    }
    Remove-Item "$out\local\make-release.ps1"
    foreach ($file in Get-Content "$PSScriptRoot\php-files.txt" | Where-Object { $_ }) {
        New-Item -ItemType Directory -Force (Split-Path "$out\php\$file") | Out-Null
        Copy-Item "$root\php\$file" "$out\php\$file"
    }
    Copy-Item "$PSScriptRoot\php.ini" "$out\php\php.ini"

    # Check that the trimmed PHP starts with the parts the editor needs.
    Push-Location $out
    try {
        $modules = & .\php\php.exe -m
        if ($LASTEXITCODE -ne 0) { throw 'The trimmed PHP does not start.' }
        foreach ($module in 'sqlite3', 'mbstring') {
            if ($modules -notcontains $module) { throw "The trimmed PHP cannot load $module." }
        }
    } finally { Pop-Location }

    & "$env:SystemRoot\System32\tar.exe" -a -c -f "$tmp\$name.zip" -C $tmp $name
    if ($LASTEXITCODE -ne 0) { throw 'Could not create the zip.' }
    Move-Item "$tmp\$name.zip" $zip
    Write-Host ("Built {0} ({1:N1} MB)" -f $zip, ((Get-Item $zip).Length / 1MB))
    Write-Host ('SHA-256: ' + (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower())
} catch {
    Write-Host "Release not built: $_" -ForegroundColor Red
    exit 1
} finally {
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
