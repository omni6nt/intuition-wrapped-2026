param([Parameter(Mandatory=$true)][string]$Destination)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$project = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$destinationPath = [IO.Path]::GetFullPath($Destination)
if (Test-Path -LiteralPath $destinationPath) {
    throw 'Archive already exists. Use a new filename.'
}
$allocated = Join-Path ([IO.Path]::GetTempPath()) ('wrapped-package-' + [Guid]::NewGuid())
$stage = Join-Path $allocated 'Intuition-Wrapped-2026'
[IO.Directory]::CreateDirectory($stage) | Out-Null
$contents = @('AGENTS.md','CODEX_START_PROMPT.txt','MASTER_CODEX_ASSIGNMENT.md','README.md','RELEASE_NOTES.md',
    'package.json','package-lock.json','index.html','app','creative','data','dist','evidence','handoff','prototypes','research',
    'scripts','specifications','tests','review')
foreach ($item in $contents) {
    Copy-Item -LiteralPath (Join-Path $project $item) -Destination $stage -Recurse
}
if (Test-Path -LiteralPath (Join-Path $stage 'dist/review')) { throw 'Keep the local visual review out of the deployment build' }
$manifest = @(
    Get-ChildItem -LiteralPath $stage -Recurse -File | Sort-Object FullName | ForEach-Object {
        $relative = [IO.Path]::GetRelativePath($stage,$_.FullName).Replace('\','/')
        (Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName).Hash + '  ' + $relative
    }
)
[IO.File]::WriteAllLines((Join-Path $stage 'PACKAGE_SHA256.txt'),[string[]]$manifest,[Text.UTF8Encoding]::new($false))
[IO.Compression.ZipFile]::CreateFromDirectory($stage,$destinationPath,[IO.Compression.CompressionLevel]::Optimal,$true)
$archive = [IO.Compression.ZipFile]::OpenRead($destinationPath)
try {
    $names = @($archive.Entries | ForEach-Object { $_.FullName.Replace('\','/') })
    foreach ($required in @('README.md','dist/index.html','creative/references/02-canonical-landing-desktop-mobile.png',
        'evidence/production-unit-run.txt','evidence/production-browser-run.txt','evidence/reconciliation.json','data/edition-evidence.json',
        'evidence/final-unit-run.txt','evidence/final-browser-run.txt','evidence/final-live-recheck.json',
        'evidence/VISUAL_FIDELITY_AUDIT.md','review/index.html','PACKAGE_SHA256.txt')) {
        if ('Intuition-Wrapped-2026/' + $required -notin $names) { throw "Archive missing $required" }
    }
    if ($names -match '/(?:node_modules|\.git|\.env[^/]*)/') { throw 'Unexpected package content' }
    $verification = Join-Path $allocated 'verify'
    [IO.Compression.ZipFile]::ExtractToDirectory($destinationPath,$verification)
    $checkout = Join-Path $verification 'Intuition-Wrapped-2026'
    function Confirm-PackagedFiles([string[]]$lines,[string]$folder) {
        foreach ($line in $lines) {
            $expected,$relative = $line -split '  ',2
            $path = Join-Path $folder $relative
            if ((Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash -ne $expected) { throw "Checksum mismatch: $relative" }
        }
    }
    Confirm-PackagedFiles $manifest $checkout
    Push-Location $checkout
    try {
        npm ci --offline
        if ($LASTEXITCODE -ne 0) { throw 'Offline install failed' }
        npm run build
        if ($LASTEXITCODE -ne 0) { throw 'Extracted build failed' }
        Confirm-PackagedFiles @($manifest | Where-Object { $_ -match '  dist/' }) $checkout
        npm test
        if ($LASTEXITCODE -ne 0) { throw 'Extracted tests failed' }
    } finally { Pop-Location }
    $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $destinationPath).Hash
    Write-Output ('Verified ' + $names.Count + ' archive entries and ' + $manifest.Count + ' file checksums, including rebuilt static assets')
    Write-Output ('SHA256 ' + $hash)
} finally { $archive.Dispose() }
