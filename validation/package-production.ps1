[CmdletBinding()]
param([Parameter(Mandatory)][string]$OutputPath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$archive = [IO.Path]::GetFullPath($OutputPath)
if ([IO.File]::Exists($archive) -or $archive.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) {
    throw 'Choose a new archive path outside the release directory'
}
$includes = @('.env.example','.gitignore','preview-server.mjs','server','AGENTS.md','HANDOVER.md','PROJECT-STATUS.md','LAUNCH.md','FINAL-RELEASE-REPORT.md','FINAL-LAUNCH-CHECKLIST.md','PRODUCTION-RUNBOOK.md','PROVIDER-CAPABILITIES.md','IDENTITY-CLASSIFICATION.md','assets/ASSET-LICENSES.md','assets/original','app/AGENTS.md','app/package.json','app/package-lock.json','app/index.html','app/app','app/scripts','app/data','app/tests','app/prototypes','app/creative','app/production','app/evidence/indexer-probe.json','app/evidence/chain-probe.json','backup/Intuition-Wrapped-Collective-V47.html','reference/Intuition-Wrapped-Final-Humanity-Preview.html','reference/Intuition-Wrapped-Integrated-V5.html','reference/Intuition-Wrapped-Page08-V16.html','reference/Intuition-Wrapped-Final-Robot-Preview.html','reference/READ-ME-FIRST.txt','evidence/baseline-manifest.json','qa','validation/package-production.ps1','validation/verify-production.ps1')
$files = foreach ($path in $includes) {
    $item = Get-Item -LiteralPath (Join-Path $root $path)
    if ($item.PSIsContainer) { Get-ChildItem -LiteralPath $item.FullName -Recurse -File }
    else { $item }
}
$fileByName = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
$hashByName = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
foreach ($file in $files) {
    $relative = [IO.Path]::GetRelativePath($root,$file.FullName).Replace('\','/')
    if ($relative -match '(?:^|/)(?:\.env(?:\.(?!example$)[^/]+)?|node_modules|\.git|\.vercel)(?:/|$)|(?:credentials?|secrets?)\.(?:txt|json)$') { throw "Unexpected private file name $relative" }
    if (!$file.Length) { continue }
    if ($relative -match '\.(?:json|mjs|md|txt|css|html|ps1)$|^\.env\.example$') {
        $body = [IO.File]::ReadAllText($file.FullName)
        if ($body -match '(?m)^(?:APIFY_TOKEN|TWEXAPI_KEY|INSIGHTSOCIAL_API_KEY|VERCEL_TOKEN)[ \t]*=[ \t]*[^\s#]+|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----') { throw "Potential credential in $relative" }
    }
    $fileByName.Add($relative,$file.FullName)
    $hashByName.Add($relative,(Get-FileHash -LiteralPath $file.FullName).Hash.ToLowerInvariant())
}
$ordered = @($fileByName.Keys | Sort-Object -CaseSensitive)
$manifest = ($ordered | ForEach-Object { "$($hashByName[$_])  $_" }) -join "`n"
$manifestPath = Join-Path $root 'validation/checksums.sha256'
[IO.File]::WriteAllText($manifestPath,$manifest+"`n",[Text.UTF8Encoding]::new($false))
$pending = "$archive.pending"
$zip = [IO.Compression.ZipFile]::Open($pending,[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($path in $ordered) {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$fileByName[$path],"Final-Production/$path",[IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$manifestPath,'Final-Production/validation/checksums.sha256',[IO.Compression.CompressionLevel]::Optimal) | Out-Null
} finally { $zip.Dispose() }
Move-Item -LiteralPath $pending -Destination $archive
"Wrote $($ordered.Length+1) entries"
(Get-FileHash -LiteralPath $archive).Hash
