using Microsoft.Playwright;
using NUnit.Framework;
using System.Diagnostics;
using System.Text.Json;

namespace DatabaseChatApp.UiTests
{
    [TestFixture]
    public class OllamaModelPerformanceTests
    {
        private IPlaywright? _playwright;
        private IBrowser? _browser;
        private IPage? _page;
        private readonly string _baseUrl = "http://localhost:5169";

        [SetUp]
        public async Task Setup()
        {
            _playwright = await Playwright.CreateAsync();
            _browser = await _playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions
            {
                Headless = false,
                SlowMo = 500
            });
            _page = await _browser.NewPageAsync();
            await _page.GotoAsync(_baseUrl);
        }

        [TearDown]
        public async Task TearDown()
        {
            await _page?.CloseAsync();
            await _browser?.CloseAsync();
            _playwright?.Dispose();
        }

        public class ModelTestResult
        {
            public string ModelName { get; set; } = "";
            public long ResponseTimeMs { get; set; }
            public string SqlQuery { get; set; } = "";
            public string Response { get; set; } = "";
            public bool Success { get; set; }
            public string ErrorMessage { get; set; } = "";
            public int SqlQuality { get; set; } // 1-10 scale
            public int ExplanationQuality { get; set; } // 1-10 scale
        }

        [Test]
        public async Task TestAllModels_ComprehensiveComparison()
        {
            var models = new[]
            {
                "sqlcoder:latest",
                "qwen2.5:7b", 
                "codellama:13b",
                "llama3.2:latest" // Adding current default for comparison
            };

            var testQuery = "Show me all users";
            var results = new List<ModelTestResult>();

            Console.WriteLine("=== OLLAMA MODEL PERFORMANCE TESTING ===");
            Console.WriteLine($"Testing {models.Length} models with query: '{testQuery}'");
            Console.WriteLine();

            foreach (var model in models)
            {
                Console.WriteLine($"🔄 Testing model: {model}");
                var result = await TestSingleModel(model, testQuery);
                results.Add(result);
                
                Console.WriteLine($"✅ Model: {model} | Time: {result.ResponseTimeMs}ms | Success: {result.Success}");
                Console.WriteLine($"   SQL Quality: {result.SqlQuality}/10 | Explanation: {result.ExplanationQuality}/10");
                if (!result.Success)
                {
                    Console.WriteLine($"   ❌ Error: {result.ErrorMessage}");
                }
                Console.WriteLine();

                // Wait between tests to prevent overwhelming the system
                await Task.Delay(2000);
            }

            GeneratePerformanceReport(results);
            
            // Verify at least one model worked
            Assert.That(results.Any(r => r.Success), "At least one model should work successfully");
        }

        private async Task<ModelTestResult> TestSingleModel(string modelName, string query)
        {
            var result = new ModelTestResult { ModelName = modelName };
            var stopwatch = new Stopwatch();

            try
            {
                // Navigate to Settings page
                await _page.GetByRole(AriaRole.Link, new() { Name = "Settings" }).ClickAsync();
                await _page.WaitForURLAsync("**/settings");

                // Find and change the model
                var modelInput = _page.Locator("input[value*='llama'], input[value*='qwen'], input[value*='sql'], input[value*='code']").First;
                await modelInput.ClearAsync();
                await modelInput.FillAsync(modelName);

                // Save settings
                var saveButton = _page.GetByRole(AriaRole.Button, new() { Name = "Save Configuration" });
                await saveButton.ClickAsync();

                // Wait for save confirmation
                await _page.WaitForTimeoutAsync(1000);

                // Navigate to Chat page
                await _page.GetByRole(AriaRole.Link, new() { Name = "Chat" }).ClickAsync();
                await _page.WaitForURLAsync("**/");

                // Clear any existing chat
                var resetButton = _page.GetByRole(AriaRole.Button, new() { Name = "Reset" });
                if (await resetButton.IsVisibleAsync())
                {
                    await resetButton.ClickAsync();
                    await _page.WaitForTimeoutAsync(500);
                }

                // Find the input field and send query
                var chatInput = _page.Locator("form input[placeholder*='Ask']");
                await chatInput.FillAsync(query);

                // Start timing
                stopwatch.Start();

                // Send the message
                var sendButton = _page.Locator("button[type='submit']");
                await sendButton.ClickAsync();

                // Wait for response - look for response message or timeout
                try
                {
                    // Wait for response to appear
                    await _page.WaitForSelectorAsync("article:has-text('I')", new() { Timeout = 180000 }); // 3 minutes max
                    stopwatch.Stop();

                    // Get the response text
                    var responseElement = _page.Locator("article:has-text('I')").Last;
                    var responseText = await responseElement.TextContentAsync() ?? "";

                    result.ResponseTimeMs = stopwatch.ElapsedMilliseconds;
                    result.Response = responseText;
                    result.Success = true;

                    // Analyze SQL quality (look for SELECT, FROM, etc.)
                    result.SqlQuality = AnalyzeSqlQuality(responseText);
                    result.ExplanationQuality = AnalyzeExplanationQuality(responseText);

                    // Try to extract SQL from response
                    result.SqlQuery = ExtractSqlFromResponse(responseText);
                }
                catch (TimeoutException)
                {
                    stopwatch.Stop();
                    result.Success = false;
                    result.ErrorMessage = "Response timeout (180 seconds)";
                    result.ResponseTimeMs = stopwatch.ElapsedMilliseconds;
                }
            }
            catch (Exception ex)
            {
                stopwatch.Stop();
                result.Success = false;
                result.ErrorMessage = ex.Message;
                result.ResponseTimeMs = stopwatch.ElapsedMilliseconds;
            }

            return result;
        }

        private int AnalyzeSqlQuality(string response)
        {
            var score = 0;
            var upperResponse = response.ToUpper();

            // Basic SQL keywords presence
            if (upperResponse.Contains("SELECT")) score += 2;
            if (upperResponse.Contains("FROM")) score += 2;
            if (upperResponse.Contains("WHERE")) score += 1;
            if (upperResponse.Contains("ORDER BY")) score += 1;

            // SQL structure
            if (upperResponse.Contains("SELECT * FROM")) score += 2;
            if (upperResponse.Contains("USERS") || upperResponse.Contains("USER")) score += 2;

            return Math.Min(score, 10);
        }

        private int AnalyzeExplanationQuality(string response)
        {
            var score = 0;

            // Length and detail
            if (response.Length > 50) score += 2;
            if (response.Length > 100) score += 2;

            // Technical explanations
            if (response.Contains("query") || response.Contains("Query")) score += 1;
            if (response.Contains("database") || response.Contains("Database")) score += 1;
            if (response.Contains("table") || response.Contains("Table")) score += 1;
            if (response.Contains("SQL") || response.Contains("sql")) score += 1;

            // Helpfulness indicators
            if (response.Contains("This") || response.Contains("this")) score += 1;
            if (response.Contains("will") || response.Contains("Would")) score += 1;

            return Math.Min(score, 10);
        }

        private string ExtractSqlFromResponse(string response)
        {
            // Look for SQL code blocks or common SQL patterns
            var lines = response.Split('\n');
            foreach (var line in lines)
            {
                var trimmed = line.Trim().ToUpper();
                if (trimmed.StartsWith("SELECT") || trimmed.Contains("SELECT"))
                {
                    return line.Trim();
                }
            }

            // Look for SQL in code blocks
            if (response.Contains("```"))
            {
                var parts = response.Split("```");
                for (int i = 1; i < parts.Length; i += 2)
                {
                    if (parts[i].ToUpper().Contains("SELECT"))
                    {
                        return parts[i].Trim();
                    }
                }
            }

            return "";
        }

        private void GeneratePerformanceReport(List<ModelTestResult> results)
        {
            Console.WriteLine();
            Console.WriteLine("=== PERFORMANCE COMPARISON REPORT ===");
            Console.WriteLine();

            var successfulResults = results.Where(r => r.Success).ToList();
            var failedResults = results.Where(r => !r.Success).ToList();

            Console.WriteLine($"📊 SUMMARY:");
            Console.WriteLine($"   Successful: {successfulResults.Count}/{results.Count} models");
            Console.WriteLine($"   Failed: {failedResults.Count}/{results.Count} models");
            Console.WriteLine();

            if (successfulResults.Any())
            {
                Console.WriteLine("🏆 SUCCESSFUL MODELS (by speed):");
                foreach (var result in successfulResults.OrderBy(r => r.ResponseTimeMs))
                {
                    Console.WriteLine($"   {result.ModelName}: {result.ResponseTimeMs}ms (SQL: {result.SqlQuality}/10, Explanation: {result.ExplanationQuality}/10)");
                }
                Console.WriteLine();

                var fastest = successfulResults.OrderBy(r => r.ResponseTimeMs).First();
                var highest_sql = successfulResults.OrderByDescending(r => r.SqlQuality).First();
                var best_explanation = successfulResults.OrderByDescending(r => r.ExplanationQuality).First();

                Console.WriteLine("🎯 RECOMMENDATIONS:");
                Console.WriteLine($"   Fastest Model: {fastest.ModelName} ({fastest.ResponseTimeMs}ms)");
                Console.WriteLine($"   Best SQL Quality: {highest_sql.ModelName} ({highest_sql.SqlQuality}/10)");
                Console.WriteLine($"   Best Explanations: {best_explanation.ModelName} ({best_explanation.ExplanationQuality}/10)");
                
                // Overall recommendation
                var overall = successfulResults
                    .OrderByDescending(r => (r.SqlQuality + r.ExplanationQuality) * 1000 / Math.Max(r.ResponseTimeMs, 1))
                    .First();
                Console.WriteLine($"   🏅 BEST OVERALL: {overall.ModelName}");
                Console.WriteLine();
            }

            if (failedResults.Any())
            {
                Console.WriteLine("❌ FAILED MODELS:");
                foreach (var result in failedResults)
                {
                    Console.WriteLine($"   {result.ModelName}: {result.ErrorMessage}");
                }
                Console.WriteLine();
            }

            // Export results to JSON for further analysis
            var jsonResults = JsonSerializer.Serialize(results, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText("model_test_results.json", jsonResults);
            Console.WriteLine("📁 Detailed results saved to: model_test_results.json");
        }
    }
}