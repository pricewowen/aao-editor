# Downloads the official portable PHP from php.net and checks its SHA-256. Installs nothing system-wide.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$root = Split-Path $PSScriptRoot
$base = 'https://downloads.php.net/~windows/releases'
$branch = '8.4'
$tmp = Join-Path $env:TEMP ('aao-php-' + [guid]::NewGuid())
try {
    New-Item -ItemType Directory $tmp | Out-Null
    $release = (Invoke-RestMethod "$base/releases.json" -UseBasicParsing).$branch
    $build = ($release.PSObject.Properties | Where-Object Name -like 'nts-*-x64' | Select-Object -First 1).Value.zip
    if (-not $build) { throw "No PHP $branch build found on php.net." }
    Write-Host "Downloading $($build.path) ..."
    Invoke-WebRequest "$base/$($build.path)" -OutFile "$tmp\php.zip" -UseBasicParsing
    if ((Get-FileHash "$tmp\php.zip" -Algorithm SHA256).Hash -ne $build.sha256) { throw 'The download is damaged (checksum mismatch).' }
    Expand-Archive "$tmp\php.zip" "$tmp\php"
    # Keep only the files the editor uses.
    foreach ($file in Get-Content "$PSScriptRoot\php-files.txt" | Where-Object { $_ }) {
        New-Item -ItemType Directory -Force (Split-Path "$tmp\keep\$file") | Out-Null
        Copy-Item "$tmp\php\$file" "$tmp\keep\$file"
    }
    Copy-Item "$PSScriptRoot\php.ini" "$tmp\keep\php.ini"
    Move-Item "$tmp\keep" "$root\php"
    Write-Host "PHP $($release.version) is ready."
} catch {
    Write-Host "Could not get PHP: $_" -ForegroundColor Red
    exit 1
} finally {
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
