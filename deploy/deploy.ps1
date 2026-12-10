# Rebuild and deploy Q1 Pickup to IIS (Windows Server). Copy to C:\q1-pickup\deploy.ps1.
#   deploy.ps1        - rebuild the current code (fresh menus), for the scheduler
#   deploy.ps1 -Pull  - fetch new code from main first (site update)
# Layout: code in C:\q1-pickup\src, releases in C:\q1-pickup\releases, IIS site "q1-pickup".
# Switches the site only when every venue page and sitemap.xml were built; keeps 5 releases.
param([switch]$Pull)
$ErrorActionPreference = 'Stop'
Start-Transcript -Path C:\q1-pickup\deploy.log -Append | Out-Null
try {
  Import-Module WebAdministration
  Set-Location C:\q1-pickup\src
  if ($Pull) {
    cmd /c "git pull --ff-only 2>&1"; if ($LASTEXITCODE) { throw 'git pull failed' }
    cmd /c "npm ci --no-audit --no-fund 2>&1"; if ($LASTEXITCODE) { throw 'npm ci failed' }
  }
  $out = cmd /c "npm run build 2>&1" | Out-String
  if ($LASTEXITCODE) { $out; throw 'BUILD FAILED' }
  $m = [regex]::Match($out, 'prerender: (\d+)/(\d+) venue[^\r\n]*')
  "$(Get-Date -Format 'yyyy-MM-dd HH:mm') $($m.Value)"
  # Every venue page built and sitemap.xml present, otherwise keep the current release.
  if (-not $m.Success -or [int]$m.Groups[1].Value -eq 0 -or
      $m.Groups[1].Value -ne $m.Groups[2].Value -or $m.Value -notlike '*sitemap.xml*') {
    throw 'Prerender incomplete, release NOT switched'
  }
  $rel = 'C:\q1-pickup\releases\' + (Get-Date -Format 'yyyyMMdd-HHmmss')
  New-Item -ItemType Directory $rel | Out-Null
  Copy-Item -Recurse C:\q1-pickup\src\dist\* $rel
  Copy-Item C:\q1-pickup\src\deploy\web.config $rel
  Set-ItemProperty IIS:\Sites\q1-pickup -Name physicalPath -Value $rel
  "Live: $rel"
  # Keep the 5 newest releases for rollback.
  Get-ChildItem C:\q1-pickup\releases -Directory | Sort-Object Name -Descending |
    Select-Object -Skip 5 | Remove-Item -Recurse -Force
} finally {
  Stop-Transcript | Out-Null
}
