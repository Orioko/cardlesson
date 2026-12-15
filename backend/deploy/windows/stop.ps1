# Stops the tunnel and the server. Task Scheduler runs it on weekdays at 20:00.
# The tunnel goes first, so clients see "offline" and keep their changes locally.
# SQLite in WAL mode survives the process being stopped without losing committed data.
. (Join-Path $PSScriptRoot 'common.ps1')

$settings = Import-CardLessonEnv
switch ($settings['CARDLESSON_TUNNEL']) {
  'tailscale' { & $Tailscale funnel --https=443 off | Out-Null }
  'cloudflared' {
    Get-Process -Name 'cloudflared' -ErrorAction SilentlyContinue | Stop-Process -Force
  }
}

$server = Get-CardLessonProcess
if ($server) {
  $server | Stop-Process -Force
  Write-CardLessonLog 'stop: server stopped'
} else {
  Write-CardLessonLog 'stop: server was not running'
}
