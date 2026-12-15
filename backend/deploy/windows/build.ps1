# Builds the server into backend\bin\cardlesson.exe (requires Go: https://go.dev/dl/).
# After a code update run build.ps1, then stop.ps1 and start.ps1.
$ErrorActionPreference = 'Stop'
$BackendDir = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Push-Location $BackendDir
try {
  go test ./...
  if ($LASTEXITCODE -ne 0) { throw 'Tests failed, build stopped.' }
  go build -trimpath -ldflags '-s -w' -o bin\cardlesson.exe ./cmd/cardlesson
  if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
  Write-Output "Built $BackendDir\bin\cardlesson.exe"
} finally {
  Pop-Location
}
