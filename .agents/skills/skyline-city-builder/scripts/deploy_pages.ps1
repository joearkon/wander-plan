<#
.SYNOPSIS
  Safe production bundler & Cloudflare Pages deployer for Skyline 3D multi-city site.
  Automatically excludes >24MB raw local GLBs and verifies direct HTTP 200 OK (no 308 redirect).
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .agents/skills/skyline-city-builder/scripts/deploy_pages.ps1 -Slug otaru
#>
param(
  [switch]$PrepareOnly,
  [string]$Slug = "",
  [string]$ProjectName = "shanghai-lujiazui-3d",
  [string]$Domain = "https://shanghai.kunkun1023.xyz"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")
# Every invocation gets its own output directory, including concurrent previews.
$StageDir = Join-Path ([IO.Path]::GetTempPath()) ("skyline_cf_" + [guid]::NewGuid().ToString("N"))
[IO.Directory]::CreateDirectory($StageDir) | Out-Null
function Copy-RuntimeFile($source, $relative) {
  $target = Join-Path $StageDir $relative
  if (Test-Path -LiteralPath $target) { return }
  [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target)) | Out-Null
  Copy-Item -LiteralPath $source -Destination $target
}

# Use the same root precedence as server.js. Ignore source archives and dev utilities.
foreach ($prefix in @("web_viewer","hakone_tokyo3/web")) {
  $files = git -C $RepoRoot -c core.quotepath=false ls-files --cached --others --exclude-standard -- $prefix
  if ($LASTEXITCODE -ne 0) { throw "Cannot enumerate $prefix" }
  foreach ($file in $files) {
    $relative = $file.Substring($prefix.Length + 1)
    if ($relative -match '(^|/)[.]|^edition051/|^(serve_viewer[.]py|start_viewer[.]bat|lujiazui_1to1[.]glb)$') { continue }
    if ($prefix -eq 'hakone_tokyo3/web' -and $relative -eq 'models/tokyo3.glb') { continue }
    Copy-RuntimeFile (Join-Path $RepoRoot $file) $relative
  }
}

# These site recordings are supplied locally, independently of the Git checkout.
foreach ($asset in @("web_viewer/audio/city_hunter.mp3","hakone_tokyo3/web/score-local/invasion.mp3","hakone_tokyo3/web/score-local/sunrise.mp3")) {
  $source = Join-Path $RepoRoot $asset
  if (!(Test-Path -LiteralPath $source)) { throw "Supply local recording before packaging: $asset" }
  Copy-RuntimeFile $source ($asset -replace '^(web_viewer|hakone_tokyo3/web)/','')
}
$oversize = Get-ChildItem $StageDir -Recurse -File | Where-Object { $_.Length -gt 24MB }
if ($oversize.Count -gt 0) {
  Write-Error ("Aborting deploy: found files > 24MB: " + (($oversize | Select-Object -ExpandProperty Name) -join ", "))
  exit 1
}

$totalMB = [math]::Round(((Get-ChildItem $StageDir -Recurse -File | Measure-Object Length -Sum).Sum / 1MB), 2)
Write-Host "Prepared $StageDir ($totalMB MB, 0 oversized files)."
if ($PrepareOnly) { return }

Push-Location $RepoRoot
try {
  npx wrangler pages deploy "$StageDir" --project-name="$ProjectName" --branch=main --commit-dirty=true
  if ($LASTEXITCODE -ne 0) { throw "Pages deployment failed ($LASTEXITCODE)" }
} finally {
  Pop-Location
}

# Verify direct HTTP 200 OK (zero 308 redirects)
$checkUrls = @(
  "$Domain/",
  "$Domain/tokyo",
  "$Domain/skyline_portal.js"
)
if ($Slug -ne "") {
  $cleanSlug = $Slug.Trim("/")
  $checkUrls += "$Domain/$cleanSlug"
  $checkUrls += "$Domain/$cleanSlug?from=shanghai&lang=en"
}

Write-Host "`nVerifying live endpoints (MaximumRedirection=0)..."
foreach ($u in $checkUrls) {
  $r = Invoke-WebRequest -Uri $u -Method Head -MaximumRedirection 0 -UseBasicParsing -TimeoutSec 15
  Write-Host ("OK " + $r.StatusCode + "  " + $u)
}
