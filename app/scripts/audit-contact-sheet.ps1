param([string]$Evidence = 'evidence/final-browser')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$project = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$out = Join-Path $project $Evidence
$references = Join-Path $project 'creative/references'
function Render-Sheet([string]$name, [string[]]$images, [int]$columns, [int]$cellWidth, [int]$cellHeight) {
    $rows = [Math]::Ceiling($images.Count / $columns)
    $bitmap = [Drawing.Bitmap]::new($columns*$cellWidth, [int]$rows*$cellHeight)
    $canvas = [Drawing.Graphics]::FromImage($bitmap)
    $font = [Drawing.Font]::new('Segoe UI',12)
    try {
        $canvas.Clear([Drawing.Color]::FromArgb(12,14,23))
        $canvas.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        for ($i=0; $i -lt $images.Count; $i++) {
            $source = [Drawing.Image]::FromFile($images[$i])
            try {
                $x = ($i % $columns)*$cellWidth
                $y = [Math]::Floor($i/$columns)*$cellHeight
                $canvas.DrawString([IO.Path]::GetFileNameWithoutExtension($images[$i]),$font,[Drawing.Brushes]::White,[single]($x+12),[single]($y+6))
                $scale = [Math]::Min(($cellWidth-24)/$source.Width,($cellHeight-36)/$source.Height)
                $w = [int]($source.Width*$scale)
                $h = [int]($source.Height*$scale)
                $canvas.DrawImage($source,[int]($x+($cellWidth-$w)/2),[int]($y+28),$w,$h)
            } finally { $source.Dispose() }
        }
        $bitmap.Save((Join-Path $out ($name+'.jpg')),[Drawing.Imaging.ImageFormat]::Jpeg)
    } finally { $font.Dispose();$canvas.Dispose();$bitmap.Dispose() }
}
function Evidence-Path([string]$name){ Join-Path $out ($name+'.png') }
Render-Sheet 'landing-comparison' @(
    (Join-Path $references '02-canonical-landing-desktop-mobile.png'),
    (Evidence-Path 'landing-desktop'),
    (Evidence-Path 'landing-390')
) 3 590 510
Render-Sheet 'opening-contact-sheet' @(
    (Evidence-Path 'storyboard-0'),(Evidence-Path 'storyboard-1'),(Evidence-Path 'storyboard-2_2'),
    (Evidence-Path 'storyboard-3_5'),(Evidence-Path 'storyboard-4_7'),(Evidence-Path 'storyboard-6')
) 3 500 320
Render-Sheet 'collective-contact-sheet' @(
    (Evidence-Path 'collective-intro-1440'),(Evidence-Path 'collective-genesis-1440'),
    (Evidence-Path 'collective-building-1440'),(Evidence-Path 'collective-beyond-1440'),
    (Evidence-Path 'collective-language-1440'),(Evidence-Path 'collective-voices-1440'),
    (Evidence-Path 'collective-timeline-1440'),(Evidence-Path 'collective-next-1440')
) 4 440 285
Render-Sheet 'wallet-contact-sheet' @(
    (Evidence-Path 'wallet-entry-390'),(Evidence-Path 'wallet-genesis-browser-live'),
    (Evidence-Path 'wallet-rhythm-390-synthetic'),(Evidence-Path 'wallet-conviction-390-synthetic'),
    (Evidence-Path 'wallet-footprints-390-synthetic'),(Evidence-Path 'wallet-identity-mobile-synthetic'),
    (Evidence-Path 'wallet-legacy-390-synthetic'),(Evidence-Path 'contributor-share-desktop')
) 4 390 550
