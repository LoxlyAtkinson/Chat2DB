# Simple Ollama Model Test Script
Write-Host "=== OLLAMA MODEL PERFORMANCE TESTING ===" -ForegroundColor Cyan

$baseUrl = "http://localhost:5169"
$models = @("llama3.1:8b", "sqlcoder:latest", "qwen2.5:7b", "codellama:13b")
$testQuery = "How many users do I have?"

Write-Host "Testing query: '$testQuery'" -ForegroundColor Yellow
Write-Host ""

foreach ($model in $models) {
    Write-Host "Testing model: $model" -ForegroundColor Magenta
    
    try {
        # Set the model
        $settingsJson = @{
            provider = "Ollama"
            ollama = @{
                baseUrl = "http://localhost:11434"
                model = $model
            }
        } | ConvertTo-Json -Depth 3
        
        Write-Host "  Setting model..." -ForegroundColor Gray
        Invoke-RestMethod -Uri "$baseUrl/api/settings/ai-providers" -Method POST -Body $settingsJson -ContentType "application/json" -TimeoutSec 30 | Out-Null
        
        Start-Sleep -Seconds 2
        
        # Send chat request
        $chatJson = @{
            message = $testQuery
            connectionString = "Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;"
        } | ConvertTo-Json
        
        Write-Host "  Sending query..." -ForegroundColor Gray
        $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
        $response = Invoke-RestMethod -Uri "$baseUrl/api/chat" -Method POST -Body $chatJson -ContentType "application/json" -TimeoutSec 180
        $stopwatch.Stop()
        
        Write-Host "  Response time: $($stopwatch.ElapsedMilliseconds)ms" -ForegroundColor Green
        Write-Host "  Response: $($response.reply)" -ForegroundColor White
        if ($response.sql) {
            Write-Host "  SQL: $($response.sql)" -ForegroundColor Cyan
        } else {
            Write-Host "  No SQL generated" -ForegroundColor Red
        }
        
        # Analyze response
        $upperResponse = $response.reply.ToUpper()
        $hasSqlKeywords = $upperResponse -like "*SELECT*" -or $upperResponse -like "*FROM*"
        $isExplanationOnly = ($upperResponse -like "*EXPLANATION*" -or $upperResponse -like "*WOULD*") -and -not $response.sql
        
        if ($isExplanationOnly) {
            Write-Host "  WARNING: Explanation only, no SQL!" -ForegroundColor Red
        } elseif ($response.sql) {
            Write-Host "  GOOD: SQL generated" -ForegroundColor Green
        } elseif ($hasSqlKeywords) {
            Write-Host "  PARTIAL: SQL keywords but no formal SQL" -ForegroundColor Yellow
        }
        
    } catch {
        Write-Host "  ERROR: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            Write-Host "  Error details: $responseBody" -ForegroundColor Red
        }
    }
    
    Write-Host ""
    Start-Sleep -Seconds 3
}

Write-Host "Testing completed!" -ForegroundColor Green