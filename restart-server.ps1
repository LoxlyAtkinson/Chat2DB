# Restart Chat2DB API Server
Write-Host "Stopping existing API server processes..." -ForegroundColor Yellow

# Kill any running DatabaseChatApp.Api processes
Get-Process -Name "DatabaseChatApp.Api" -ErrorAction SilentlyContinue | Stop-Process -Force
Get-Process -Name "dotnet" -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like "*DatabaseChatApp*" } | Stop-Process -Force

Start-Sleep -Seconds 2

Write-Host "Starting API server with routing fixes..." -ForegroundColor Green

# Change to project directory
Set-Location "C:\Users\loxly\Desktop\Projects\Loxly - Personal Projects\Chat2DB"

# Start the API server
Start-Process -FilePath "dotnet" -ArgumentList "run --project src/DatabaseChatApp.Api --urls http://localhost:5000" -WindowStyle Minimized

Write-Host "API server starting on http://localhost:5000" -ForegroundColor Green
Write-Host "Waiting 10 seconds for startup..." -ForegroundColor Yellow

Start-Sleep -Seconds 10

# Test if server is responding
try {
    $response = Invoke-RestMethod -Uri "http://localhost:5000/api/database/info" -Method GET
    Write-Host "✅ API server is responding correctly!" -ForegroundColor Green
    Write-Host "Database: $($response.database)" -ForegroundColor Cyan
    Write-Host "Provider: $($response.provider)" -ForegroundColor Cyan
} catch {
    Write-Host "❌ API server not responding yet. Check manually." -ForegroundColor Red
}