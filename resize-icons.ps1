Add-Type -AssemblyName System.Drawing

$srcPath = Join-Path $PSScriptRoot "icons\icon128.png"

# Read entire file into memory to avoid locking
$bytes = [System.IO.File]::ReadAllBytes($srcPath)
$ms = New-Object System.IO.MemoryStream(,$bytes)
$src = [System.Drawing.Image]::FromStream($ms)

foreach ($s in @(16, 48, 128)) {
    $dst = New-Object System.Drawing.Bitmap($s, $s)
    $g = [System.Drawing.Graphics]::FromImage($dst)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.DrawImage($src, 0, 0, $s, $s)
    $g.Dispose()
    $outPath = Join-Path $PSScriptRoot "icons\icon$s.png"
    $dst.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dst.Dispose()
    Write-Host "Created icon${s}.png"
}

$src.Dispose()
$ms.Dispose()
Write-Host "All icons resized!"
