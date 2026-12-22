
[CmdletBinding()]
param([Parameter(Mandatory)][string]$OutputPath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stage = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$archiveRoot = Split-Path $stage -Leaf
$output = [IO.Path]::GetFullPath($OutputPath)
if ((Test-Path -LiteralPath $output) -or $output.StartsWith($stage+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) {
    throw 'Choose an unused output path outside the staging directory'
}
$files = @(Get-ChildItem -LiteralPath $stage -Recurse -Force -File | ForEach-Object {
    $relative = [IO.Path]::GetRelativePath($stage,$_.FullName).Replace('\','/')
    if ($relative -ne 'validation/checksums.sha256' -and $relative -notmatch '(?:^|/)(?:\.git|node_modules)(?:/|$)|^baseline/expanded/|^evidence/preview-(?:errors|server)\.txt$|^evidence/source-(?:V47|V31-Year-in-Motion|Integrated-V[45])/|^evidence/(?:apply-refinements|finalize-compatibility|fix-implicit-head|guard-optional-webgl|prepare-static-headers|refine-personal-qa)\.mjs$') { $relative }
} | Sort-Object -CaseSensitive)
$shaByFile = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
$lines = @(
    foreach ($file in $files) {
        if ($file -match '(^|/)(?:\.git|node_modules|\.env)(?:/|$)') { throw "Unexpected payload $file" }
        $hash = (Get-FileHash -LiteralPath (Join-Path $stage $file) -Algorithm SHA256).Hash.ToLowerInvariant()
        $shaByFile.Add($file,$hash)
        "$hash  $file"
    }
)
$sumPath = Join-Path $stage 'validation/checksums.sha256'
[IO.File]::WriteAllText($sumPath,($lines -join [char]10)+[char]10,[Text.UTF8Encoding]::new($false))
$sumHash = (Get-FileHash -LiteralPath $sumPath).Hash.ToLowerInvariant()
$pending = "$output.pending"
if (Test-Path -LiteralPath $pending) { throw 'Staging ZIP already exists' }
$zip = [IO.Compression.ZipFile]::Open($pending,[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($file in ($files + 'validation/checksums.sha256' | Sort-Object -CaseSensitive)) {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $stage $file),"$archiveRoot/$file",[IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally { $zip.Dispose() }

$verify = [IO.Compression.ZipFile]::OpenRead($pending)
try {
    $seen = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    if ($verify.Entries.Count -ne $files.Count+1) { throw 'ZIP entry count differs from staged selection' }
    foreach ($entry in $verify.Entries) {
        if (!$entry.FullName.StartsWith("$archiveRoot/")) { throw 'Unexpected archive root' }
        $relative = $entry.FullName.Substring($archiveRoot.Length + 1)
        if (!$seen.Add($relative)) { throw "Duplicate ZIP entry $relative" }
        $expected = if ($relative -eq 'validation/checksums.sha256') { $sumHash } elseif ($shaByFile.ContainsKey($relative)) { $shaByFile[$relative] } else { throw "Unexpected archive member $relative" }
        $stream = $entry.Open()
        try { $actual = (Get-FileHash -InputStream $stream).Hash.ToLowerInvariant() }
        finally { $stream.Dispose() }
        if ($actual -ne $expected) { throw "Extracted bytes differ for $relative" }
    }
    foreach ($need in 'OVERNIGHT-PROGRESS.md','SCENE-REGRESSION.md','LAUNCH-CHECKLIST.md','preview-server.mjs','backup/Intuition-Wrapped-Collective-V47.html','backup/overnight-source.bundle','app/dist/index.html','app/dist/collective-preview.html','app/dist/_headers','evidence/baseline-manifest.json','acceptance/VISUAL-COMPARISON.html','acceptance/X-INTEGRATION.md','acceptance/PHYSICAL-DEVICE-TEST.md','acceptance/automated-tests.txt','acceptance/revision-browser-results.json','acceptance/personal-layout-results.json','acceptance/visual/year-in-motion-complete.mp4','acceptance/visual/collective-complete.mp4','acceptance/visual/personal-live-wallet-complete.mp4','validation/checksums.sha256') {
        if (!$seen.Contains($need)) { throw "Missing handover item $need" }
    }
} finally { $verify.Dispose() }

Move-Item -LiteralPath $pending -Destination $output
Write-Output "PASS decoded and verified $($seen.Count) ZIP entries"
Get-Item -LiteralPath $output | Select-Object Name, Length
Get-FileHash -LiteralPath $output -Algorithm SHA256 | Select-Object Hash


