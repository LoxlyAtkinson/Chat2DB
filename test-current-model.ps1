# Test current model without changing settings
Write-Host "=== TESTING CURRENT MODEL ===" -ForegroundColor Cyan

$baseUrl = "http://localhost:5169"
$testQuery = "How many users do I have?"

Write-Host "Testing query: '$testQuery'" -ForegroundColor Yellow
Write-Host "Using current model configuration..." -ForegroundColor Yellow

try {
    # Get current settings first
    $currentSettings = Invoke-RestMethod -Uri "$baseUrl/api/settings/ai-providers" -Method GET -TimeoutSec 30
    Write-Host "Current Provider: $($currentSettings.provider)" -ForegroundColor Green
    Write-Host "Current Model: $($currentSettings.ollama.model)" -ForegroundColor Green
    Write-Host "Ollama Base URL: $($currentSettings.ollama.baseUrl)" -ForegroundColor Green
    
    # Send chat request without changing anything
    $chatJson = @{
        message = $testQuery
        connectionString = "Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;"
    } | ConvertTo-Json
    
    Write-Host ""
    Write-Host "Sending query..." -ForegroundColor Gray
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    $response = Invoke-RestMethod -Uri "$baseUrl/api/chat" -Method POST -Body $chatJson -ContentType "application/json" -TimeoutSec 180
    $stopwatch.Stop()
    
    Write-Host "SUCCESS! Response time: $($stopwatch.ElapsedMilliseconds)ms" -ForegroundColor Green
    Write-Host ""
    Write-Host "Response: $($response.reply)" -ForegroundColor White
    if ($response.sql) {
        Write-Host ""
        Write-Host "Generated SQL: $($response.sql)" -ForegroundColor Cyan
    } else {
        Write-Host ""
        Write-Host "No SQL generated" -ForegroundColor Red
    }
    
    # Analyze response quality
    $upperResponse = $response.reply.ToUpper()
    $hasSqlKeywords = $upperResponse -like "*SELECT*" -or $upperResponse -like "*FROM*"
    $isExplanationOnly = ($upperResponse -like "*EXPLANATION*" -or $upperResponse -like "*WOULD*" -or $upperResponse -like "*QUERY*IS*") -and -not $response.sql
    
    Write-Host ""
    Write-Host "=== ANALYSIS ===" -ForegroundColor Yellow
    if ($isExplanationOnly) {
        Write-Host "Result: EXPLANATION ONLY - No actual SQL generated!" -ForegroundColor Red
        Write-Host "This confirms the issue you reported." -ForegroundColor Red
    } elseif ($response.sql) {
        Write-Host "Result: GOOD - SQL generated successfully" -ForegroundColor Green
    } elseif ($hasSqlKeywords) {
        Write-Host "Result: PARTIAL - SQL keywords found but no formal SQL" -ForegroundColor Yellow
    } else {
        Write-Host "Result: POOR - No SQL content detected" -ForegroundColor Red
    }
    
} catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Error details: $responseBody" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Test completed!" -ForegroundColor Green