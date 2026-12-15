# Registers Task Scheduler tasks for the current user (no admin rights needed):
#   CardLesson Start: weekdays at 10:00 and on Windows sign-in (start.ps1 checks the hours itself);
#                     if the PC was off at 10:00, the task runs as soon as it is on;
#   CardLesson Stop:  weekdays at 20:00.
# To remove the tasks: .\register-schedule.ps1 -Unregister
param([switch]$Unregister)
$ErrorActionPreference = 'Stop'
$names = 'CardLesson Start', 'CardLesson Stop'

if ($Unregister) {
  foreach ($name in $names) {
    Unregister-ScheduledTask -TaskName $name -Confirm:$false -ErrorAction SilentlyContinue
  }
  Write-Output 'CardLesson tasks removed.'
  exit 0
}

$days = 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'
$taskSettings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 5)

function New-ScriptAction($script) {
  $path = Join-Path $PSScriptRoot $script
  New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$path`""
}

$startTriggers = @(
  (New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At '10:00'),
  (New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME)
)
Register-ScheduledTask -TaskName $names[0] -Action (New-ScriptAction 'start.ps1') `
  -Trigger $startTriggers -Settings $taskSettings -Force | Out-Null
Register-ScheduledTask -TaskName $names[1] -Action (New-ScriptAction 'stop.ps1') `
  -Trigger (New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At '20:00') `
  -Settings $taskSettings -Force | Out-Null
Write-Output 'CardLesson Start and CardLesson Stop tasks registered.'
