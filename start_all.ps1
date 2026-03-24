Write-Host "Starting MasterMind AI System..." -ForegroundColor Cyan

# Kill existing processes on ports 8000 and 5173
Write-Host "Cleaning up existing ports..." -ForegroundColor Yellow
$backendPort = (Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue).OwningProcess
if ($backendPort) { Stop-Process -Id $backendPort -Force -ErrorAction SilentlyContinue }

$frontendPort = (Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue).OwningProcess
if ($frontendPort) { Stop-Process -Id $frontendPort -Force -ErrorAction SilentlyContinue }

# Start Backend
Write-Host "Starting FastAPI Backend on Port 8000..." -ForegroundColor Green
Start-Process -FilePath "$PSScriptRoot\venv\Scripts\python.exe" -ArgumentList "main.py" -WorkingDirectory "$PSScriptRoot\backend" -WindowStyle Normal

Start-Sleep -Seconds 3

# Start Dashboard
Write-Host "Starting React Dashboard on Port 5173..." -ForegroundColor Green
Start-Process -FilePath "npm" -ArgumentList "run dev" -WorkingDirectory "$PSScriptRoot\dashboard" -WindowStyle Normal

Write-Host "System Started Successfully! Both backend and dashboard should now be running in separate windows." -ForegroundColor Magenta
Write-Host "Press any key to close this window..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
