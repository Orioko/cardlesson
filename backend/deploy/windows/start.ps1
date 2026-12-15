# Starts the server and the tunnel. Task Scheduler runs it on weekdays at 10:00 and on Windows sign-in.
# Outside server hours (a Saturday sign-in, for example) it does nothing; -Force starts anyway.
param([switch]$Force)
. (Join-Path $PSScriptRoot 'common.ps1')

$settings = Import-CardLessonEnv
if (-not $Force -and -not (Test-ServerHours $settings)) {
  Write-CardLessonLog 'start: outside server hours, skipped'
  exit 0
}
if (-not (Test-Path $ExePath)) {
  throw "$ExePath not found. Run build.ps1 first."
}

if (Get-CardLessonProcess) {
  Write-CardLessonLog 'start: server already running'
} else {
  $dataDir = Get-DataDir
  Start-Process -FilePath $ExePath -ArgumentList 'serve' -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $dataDir 'server.log') `
    -RedirectStandardError (Join-Path $dataDir 'server.err.log')
  Write-CardLessonLog "start: server started on $env:CARDLESSON_ADDR"
}

$port = $env:CARDLESSON_ADDR.Split(':')[-1]
switch ($settings['CARDLESSON_TUNNEL']) {
  'tailscale' {
    # --bg leaves Funnel to tailscaled; the address stays https://<pc-name>.<tailnet>.ts.net
    & $Tailscale funnel --bg $port | Out-Null
    Write-CardLessonLog 'start: Tailscale Funnel on'
  }
  'cloudflared' {
    if (-not (Get-Process -Name 'cloudflared' -ErrorAction SilentlyContinue)) {
      Start-Process -FilePath 'cloudflared' -WindowStyle Hidden `
        -ArgumentList @('tunnel', 'run', $settings['CLOUDFLARED_TUNNEL_NAME'])
      Write-CardLessonLog 'start: Cloudflare Tunnel started'
    }
  }
  default { Write-CardLessonLog 'start: no tunnel configured' }
}
