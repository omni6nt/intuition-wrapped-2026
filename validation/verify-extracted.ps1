[CmdletBinding()]
param([Parameter(Mandatory)][string]$ArchivePath, [int]$Port = 4191)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = (Resolve-Path -LiteralPath $ArchivePath).Path
$scratch = Join-Path ([IO.Path]::GetTempPath()) ('intuition-release-validation-' + [guid]::NewGuid())
[IO.Compression.ZipFile]::ExtractToDirectory($archive, $scratch)
$roots = @(Get-ChildItem -LiteralPath $scratch -Directory)
if ($roots.Count -ne 1) { throw 'Expected one extracted candidate directory' }
$root = $roots[0].FullName
$manifest = @(Get-Content -LiteralPath (Join-Path $root 'validation/checksums.sha256'))
$entries = @(Get-ChildItem -LiteralPath $root -Recurse -Force -File)
if ($entries.Count -ne $manifest.Length + 1) { throw 'Extracted file count differs from checksum manifest' }
foreach ($line in $manifest) {
    $expected, $name = $line -split '  ', 2
    $actual = (Get-FileHash -LiteralPath (Join-Path $root $name) -Algorithm SHA256).Hash
    if ($actual -ne $expected) { throw "Extracted checksum differs for $name" }
}

$env:OVERNIGHT_PORT = [string]$Port
$server = Start-Process -FilePath (Get-Command node).Source -ArgumentList 'preview-server.mjs' -WorkingDirectory $root -WindowStyle Hidden -PassThru
try {
    $base = "http://127.0.0.1:$Port"
    $response = $null
    for ($attempt = 0; $attempt -lt 20 -and $null -eq $response; $attempt++) {
        if ($server.HasExited) { throw 'The portable preview server exited during startup' }
        try { $response = Invoke-WebRequest -Uri "$base/" -TimeoutSec 2 }
        catch { Start-Sleep -Milliseconds 100 }
    }
    if ($null -eq $response) { throw 'The portable preview did not start' }
    foreach ($path in '/', '/collective-preview.html', '/app/release-runtime.mjs', '/vendor/three.module.js', '/vendor/space-grotesk-latin.woff2', '/baseline-v47') {
        $route = Invoke-WebRequest -Uri ($base + $path) -TimeoutSec 5
        if ($route.StatusCode -ne 200 -or $route.RawContentLength -le 0) { throw "Broken portable route $path" }
        if ($path -in '/', '/collective-preview.html' -and $route.Content -notmatch 'src="\./app/release-runtime\.mjs"') { throw "Runtime binding missing from $path" }
        Write-Output "PASS $path"
    }
} finally {
    if (!$server.HasExited) { Stop-Process -Id $server.Id }
    Remove-Item Env:OVERNIGHT_PORT
}
Write-Output "PASS $($entries.Count) extracted entries, $($manifest.Length) payload checksums"
