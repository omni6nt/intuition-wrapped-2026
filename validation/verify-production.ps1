[CmdletBinding()]
param([Parameter(Mandatory)][string]$ArchivePath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = (Resolve-Path -LiteralPath $ArchivePath).Path
$scratch = Join-Path ([IO.Path]::GetTempPath()) ('intuition-final-check-'+[guid]::NewGuid())
[IO.Compression.ZipFile]::ExtractToDirectory($archive,$scratch)
$root = Join-Path $scratch 'Final-Production'
$manifest = @(Get-Content -LiteralPath (Join-Path $root 'validation/checksums.sha256'))
$extracted = @(Get-ChildItem -LiteralPath $root -Recurse -Force -File)
if ($extracted.Count -ne $manifest.Count+1){throw 'Archive count differs from its manifest'}
foreach ($line in $manifest) {
    $hash, $path = $line -split '  ',2
    if ($path -match '(^/|(?:^|/)\.\.(?:/|$)|:|\\)'){throw "Bad archive path $path"}
    if ((Get-FileHash -LiteralPath (Join-Path $root $path)).Hash -ne $hash){throw "Checksum mismatch $path"}
}
"PASS $($manifest.Count) extracted payload checksums"
Push-Location (Join-Path $root 'app')
try {
    npm ci --offline --no-audit --no-fund
    if ($LASTEXITCODE){throw 'Fresh installation failed'}
    npm run build:production
    if ($LASTEXITCODE){throw 'Fresh production build failed'}
    npm test
    if ($LASTEXITCODE){throw 'Fresh test run failed'}
} finally { Pop-Location }
foreach ($path in 'index.html','collective-preview.html','methodology.html','social-preview.png','app/production-theme.css','app/release-runtime.mjs') {
    if (!(Test-Path -LiteralPath (Join-Path $root ".vercel/output/static/$path"))){throw "Missing deployment artifact $path"}
}
"PASS clean install, build, tests and deployment inventory from a fresh extraction"
