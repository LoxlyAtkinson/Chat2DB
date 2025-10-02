# Ollama Model Performance Testing Script
# Tests different models for SQL database query generation quality

param(
    [string]$BaseUrl = "http://localhost:5169"
)

Write-Host "=== OLLAMA MODEL PERFORMANCE TESTING ===" -ForegroundColor Cyan
Write-Host "Testing SQL generation quality for different Ollama models" -ForegroundColor Green
Write-Host ""

# Test models
$models = @(
    @{name="llama3.2:latest"; display="Llama 3.2 (Current Default)"},
    @{name="sqlcoder:latest"; display="SQLCoder (SQL Specialized)"},
    @{name="qwen2.5:7b"; display="Qwen 2.5 7B"},
    @{name="codellama:13b"; display="CodeLlama 13B"}
)

# Test queries designed to evaluate SQL generation
$testQueries = @(
    @{query="How many users do I have?"; expected_sql="SELECT COUNT(*) FROM users"; complexity="Simple Count"},
    @{query="Show me all users"; expected_sql="SELECT * FROM users"; complexity="Simple Select"},
    @{query="What tables are in my database?"; expected_sql="SQL Server metadata query"; complexity="Metadata"},
    @{query="Show me the latest 5 records from any table"; expected_sql="SELECT TOP 5 with ORDER BY"; complexity="Complex Select"}
)

$results = @()

# Function to test a single model with a single query
function Test-ModelQuery {
    param(
        [string]$ModelName,
        [string]$Query,
        [string]$BaseUrl
    )
    
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    
    try {
        # First, change the model in settings
        Write-Host "  📝 Setting model to: $ModelName" -ForegroundColor Yellow
        
        $settingsPayload = @{
            provider = "Ollama"
            model = $ModelName
            apiKey = ""
            ollamaUrl = "http://localhost:11434"
            timeout = 180
        } | ConvertTo-Json
        
        $settingsResponse = Invoke-RestMethod -Uri "${BaseUrl}/api/settings" -Method POST -Body $settingsPayload -ContentType "application/json" -TimeoutSec 30
        
        Start-Sleep -Seconds 2  # Brief pause to ensure setting is applied
        
        # Send the chat query
        Write-Host "  🚀 Sending query: '$Query'" -ForegroundColor Yellow
        
        $chatPayload = @{
            message = $Query
            connectionString = "Server=(localdb)\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;"
        } | ConvertTo-Json
        
        $chatResponse = Invoke-RestMethod -Uri "${BaseUrl}/api/chat" -Method POST -Body $chatPayload -ContentType "application/json" -TimeoutSec 180
        
        $stopwatch.Stop()
        
        return @{
            Success = $true
            ResponseTimeMs = $stopwatch.ElapsedMilliseconds
            Response = $chatResponse.reply
            Sql = $chatResponse.sql
            Error = $null
        }
    }
    catch {
        $stopwatch.Stop()
        return @{
            Success = $false
            ResponseTimeMs = $stopwatch.ElapsedMilliseconds
            Response = $null
            Sql = $null
            Error = $_.Exception.Message
        }
    }
}

# Function to analyze response quality
function Analyze-ResponseQuality {
    param(
        [string]$Response,
        [string]$Sql,
        [string]$ExpectedSql
    )
    
    $analysis = @{
        SqlQuality = 0
        ExplanationQuality = 0
        HasActualSql = $false
        IsExplanationOnly = $false
        SqlKeywords = @()
    }
    
    $upperResponse = $Response.ToUpper()
    $upperSql = if ($Sql) { $Sql.ToUpper() } else { "" }
    
    # Check for SQL keywords
    $sqlKeywords = @("SELECT", "FROM", "WHERE", "INSERT", "UPDATE", "DELETE", "CREATE", "DROP", "COUNT", "ORDER BY", "GROUP BY")
    $foundKeywords = $sqlKeywords | Where-Object { $upperResponse -like "*$_*" -or $upperSql -like "*$_*" }
    $analysis.SqlKeywords = $foundKeywords
    
    # Check if there's actual SQL vs just explanation
    if ($Sql -and $Sql.Trim() -ne "") {
        $analysis.HasActualSql = $true
        $analysis.SqlQuality = 8  # High score for having SQL field populated
    }
    elseif ($foundKeywords.Count -gt 0) {
        $analysis.SqlQuality = $foundKeywords.Count * 1.5  # Moderate score for SQL keywords in response
    }
    
    # Check for explanatory content
    $explanatoryWords = @("EXPLANATION", "MEANS", "WOULD", "COULD", "SHOULD", "TYPICALLY", "USUALLY", "GENERALLY", "QUERY IS", "THIS WILL")
    $hasExplanation = $explanatoryWords | Where-Object { $upperResponse -like "*$_*" }
    
    if ($hasExplanation -and -not $analysis.HasActualSql) {
        $analysis.IsExplanationOnly = $true
        $analysis.ExplanationQuality = 2  # Low score for explanation without SQL
    }
    elseif ($hasExplanation -and $analysis.HasActualSql) {
        $analysis.ExplanationQuality = 8  # High score for explanation with SQL
    }
    elseif ($analysis.HasActualSql) {
        $analysis.ExplanationQuality = 6  # Medium score for SQL without explanation
    }
    
    # Cap scores at 10
    $analysis.SqlQuality = [Math]::Min($analysis.SqlQuality, 10)
    $analysis.ExplanationQuality = [Math]::Min($analysis.ExplanationQuality, 10)
    
    return $analysis
}

# Test each model with each query
foreach ($model in $models) {
    Write-Host ""
    Write-Host "🤖 TESTING MODEL: $($model.display)" -ForegroundColor Magenta
    Write-Host "Model ID: $($model.name)" -ForegroundColor Gray
    Write-Host "=" * 50
    
    foreach ($testQuery in $testQueries) {
        Write-Host ""
        Write-Host "📊 Query: $($testQuery.query)" -ForegroundColor Cyan
        Write-Host "Complexity: $($testQuery.complexity)" -ForegroundColor Gray
        
        $result = Test-ModelQuery -ModelName $model.name -Query $testQuery.query -BaseUrl $BaseUrl
        
        if ($result.Success) {
            Write-Host "  ✅ Response received in: $($result.ResponseTimeMs)ms" -ForegroundColor Green
            
            $analysis = Analyze-ResponseQuality -Response $result.Response -Sql $result.Sql -ExpectedSql $testQuery.expected_sql
            
            Write-Host "  📈 SQL Quality: $($analysis.SqlQuality)/10" -ForegroundColor $(if ($analysis.SqlQuality -ge 7) { "Green" } elseif ($analysis.SqlQuality -ge 4) { "Yellow" } else { "Red" })
            Write-Host "  📝 Explanation Quality: $($analysis.ExplanationQuality)/10" -ForegroundColor $(if ($analysis.ExplanationQuality -ge 7) { "Green" } elseif ($analysis.ExplanationQuality -ge 4) { "Yellow" } else { "Red" })
            
            if ($analysis.HasActualSql) {
                Write-Host "  🎯 Generated SQL: $($result.Sql)" -ForegroundColor Green
            } else {
                Write-Host "  ❌ No SQL generated" -ForegroundColor Red
            }
            
            if ($analysis.IsExplanationOnly) {
                Write-Host "  ⚠️  WARNING: Response is explanation only, no actionable SQL" -ForegroundColor Red
            }
            
            if ($analysis.SqlKeywords.Count -gt 0) {
                Write-Host "  🔍 SQL Keywords found: $($analysis.SqlKeywords -join ', ')" -ForegroundColor Blue
            }
            
            # Show response preview
            $preview = if ($result.Response.Length -gt 200) { $result.Response.Substring(0, 200) + "..." } else { $result.Response }
            Write-Host "  📋 Response preview: $preview" -ForegroundColor Gray
        }
        else {
            Write-Host "  ❌ FAILED: $($result.Error)" -ForegroundColor Red
        }
        
        # Store result for final report
        $results += @{
            Model = $model.name
            ModelDisplay = $model.display
            Query = $testQuery.query
            Complexity = $testQuery.complexity
            Success = $result.Success
            ResponseTimeMs = $result.ResponseTimeMs
            Response = $result.Response
            Sql = $result.Sql
            Error = $result.Error
            Analysis = if ($result.Success) { $analysis } else { $null }
        }
        
        # Brief pause between queries
        Start-Sleep -Seconds 2
    }
}

# Generate summary report
Write-Host ""
Write-Host ""
Write-Host "📊 FINAL PERFORMANCE REPORT" -ForegroundColor Cyan
Write-Host "=" * 60

$successfulTests = $results | Where-Object { $_.Success }
$failedTests = $results | Where-Object { -not $_.Success }

Write-Host ""
Write-Host "📈 SUMMARY STATISTICS:" -ForegroundColor Yellow
Write-Host "  Total tests: $($results.Count)"
Write-Host "  Successful: $($successfulTests.Count)"
Write-Host "  Failed: $($failedTests.Count)"
Write-Host "  Success rate: $('{0:P0}' -f ($successfulTests.Count / $results.Count))"

if ($successfulTests.Count -gt 0) {
    Write-Host ""
    Write-Host "🏆 MODEL PERFORMANCE RANKING:" -ForegroundColor Yellow
    
    $modelPerformance = $successfulTests | Group-Object Model | ForEach-Object {
        $modelTests = $_.Group
        $avgSqlQuality = ($modelTests.Analysis.SqlQuality | Measure-Object -Average).Average
        $avgExplanationQuality = ($modelTests.Analysis.ExplanationQuality | Measure-Object -Average).Average
        $avgResponseTime = ($modelTests.ResponseTimeMs | Measure-Object -Average).Average
        $sqlGenerationRate = ($modelTests.Analysis | Where-Object { $_.HasActualSql }).Count / $modelTests.Count
        $explanationOnlyRate = ($modelTests.Analysis | Where-Object { $_.IsExplanationOnly }).Count / $modelTests.Count
        
        @{
            Model = $_.Name
            ModelDisplay = $modelTests[0].ModelDisplay
            AvgSqlQuality = $avgSqlQuality
            AvgExplanationQuality = $avgExplanationQuality
            AvgResponseTime = $avgResponseTime
            SqlGenerationRate = $sqlGenerationRate
            ExplanationOnlyRate = $explanationOnlyRate
            OverallScore = ($avgSqlQuality + $avgExplanationQuality) * (1 - $explanationOnlyRate) + ($sqlGenerationRate * 5) - ($avgResponseTime / 1000)
        }
    } | Sort-Object OverallScore -Descending
    
    foreach ($model in $modelPerformance) {
        Write-Host ""
        Write-Host "  Model: $($model.ModelDisplay)" -ForegroundColor White
        Write-Host "    SQL Quality: $('{0:F1}' -f $model.AvgSqlQuality)/10" -ForegroundColor $(if ($model.AvgSqlQuality -ge 7) { "Green" } elseif ($model.AvgSqlQuality -ge 4) { "Yellow" } else { "Red" })
        Write-Host "    Explanation Quality: $('{0:F1}' -f $model.AvgExplanationQuality)/10" -ForegroundColor $(if ($model.AvgExplanationQuality -ge 7) { "Green" } elseif ($model.AvgExplanationQuality -ge 4) { "Yellow" } else { "Red" })
        Write-Host "    Avg Response Time: $('{0:F0}' -f $model.AvgResponseTime)ms" -ForegroundColor Blue
        Write-Host "    SQL Generation Rate: $('{0:P0}' -f $model.SqlGenerationRate)" -ForegroundColor $(if ($model.SqlGenerationRate -ge 0.7) { "Green" } elseif ($model.SqlGenerationRate -ge 0.4) { "Yellow" } else { "Red" })
        Write-Host "    Explanation Only Rate: $('{0:P0}' -f $model.ExplanationOnlyRate)" -ForegroundColor $(if ($model.ExplanationOnlyRate -le 0.2) { "Green" } elseif ($model.ExplanationOnlyRate -le 0.5) { "Yellow" } else { "Red" })
        Write-Host "    Overall Score: $('{0:F1}' -f $model.OverallScore)" -ForegroundColor Magenta
    }
    
    Write-Host ""
    Write-Host "🎯 RECOMMENDATIONS:" -ForegroundColor Yellow
    $bestOverall = $modelPerformance[0]
    $fastestModel = $modelPerformance | Sort-Object AvgResponseTime | Select-Object -First 1
    $bestSqlModel = $modelPerformance | Sort-Object AvgSqlQuality -Descending | Select-Object -First 1
    
    Write-Host "  🏅 BEST OVERALL: $($bestOverall.ModelDisplay)" -ForegroundColor Green
    Write-Host "  ⚡ FASTEST: $($fastestModel.ModelDisplay) ($('{0:F0}' -f $fastestModel.AvgResponseTime)ms avg)" -ForegroundColor Blue
    Write-Host "  🎯 BEST SQL GENERATION: $($bestSqlModel.ModelDisplay) ($('{0:F1}' -f $bestSqlModel.AvgSqlQuality)/10)" -ForegroundColor Cyan
    
    if ($modelPerformance | Where-Object { $_.ExplanationOnlyRate -gt 0.5 }) {
        Write-Host ""
        Write-Host "  ⚠️  MODELS WITH HIGH EXPLANATION-ONLY RATES:" -ForegroundColor Red
        $modelPerformance | Where-Object { $_.ExplanationOnlyRate -gt 0.5 } | ForEach-Object {
            Write-Host "    - $($_.ModelDisplay): $('{0:P0}' -f $_.ExplanationOnlyRate) explanation-only responses" -ForegroundColor Red
        }
    }
}

if ($failedTests.Count -gt 0) {
    Write-Host ""
    Write-Host "❌ FAILED TESTS:" -ForegroundColor Red
    $failedTests | ForEach-Object {
        Write-Host "  Model: $($_.ModelDisplay) | Query: $($_.Query) | Error: $($_.Error)" -ForegroundColor Red
    }
}

# Export detailed results to JSON
$exportPath = "ollama-model-test-results.json"
$results | ConvertTo-Json -Depth 10 | Out-File -FilePath $exportPath -Encoding UTF8

Write-Host ""
Write-Host "Detailed results exported to: $exportPath" -ForegroundColor Green
Write-Host ""
Write-Host "Testing completed!" -ForegroundColor Cyan