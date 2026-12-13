# Run after `expo export` (from the frontend folder): fixes assets for GitHub and makes the site installable (PWA).
$w = Join-Path $PSScriptRoot "..\..\backend\web" | Resolve-Path
if (Test-Path "$w\assets\node_modules") { Rename-Item "$w\assets\node_modules" "vendor" }   # folders named node_modules get dropped on upload
Get-ChildItem $w -Recurse -File | Where-Object { $_.Extension -in '.js','.html','.json' } | ForEach-Object {
  $t = [IO.File]::ReadAllText($_.FullName, [Text.Encoding]::UTF8)
  if ($t.Contains('assets/node_modules')) { [IO.File]::WriteAllText($_.FullName, $t.Replace('assets/node_modules','assets/vendor'), (New-Object Text.UTF8Encoding $false)) }
}
$i = "$w\index.html"; $h = [IO.File]::ReadAllText($i, [Text.Encoding]::UTF8)
if ($h -notmatch 'rel="manifest"') {
  $tags = '<link rel="manifest" href="/manifest.json"/><meta name="theme-color" content="#000000"/><link rel="apple-touch-icon" href="/apple-touch-icon.png"/><meta name="apple-mobile-web-app-capable" content="yes"/><meta name="mobile-web-app-capable" content="yes"/><meta name="apple-mobile-web-app-title" content="قصصهم عبرة"/>'
  $h = $h.Replace('</head>', $tags + '</head>').Replace('<html lang="en">','<html lang="ar">')
  [IO.File]::WriteAllText($i, $h, (New-Object Text.UTF8Encoding $false))
}
"postbuild done"