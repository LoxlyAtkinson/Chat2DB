using Microsoft.Playwright;
using NUnit.Framework;
using System.Diagnostics;

namespace DatabaseChatApp.UiTests
{
    [TestFixture]
    public class SqlGenerationQualityTest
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
                SlowMo = 1000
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

        [Test]
        public async Task TestCurrentModel_SqlGeneration()
        {
            Console.WriteLine("=== TESTING CURRENT MODEL SQL GENERATION ===");
            
            var testQueries = new[]
            {
                "How many users do I have?",
                "Show me all users",
                "What tables are in my database?",
                "Show me the latest 5 records from any table"
            };

            foreach (var query in testQueries)
            {
                Console.WriteLine($"\n🔍 Testing query: '{query}'");
                await TestSingleQuery(query);
                await Task.Delay(3000); // Wait between queries
            }
        }

        private async Task TestSingleQuery(string query)
        {
            var stopwatch = new Stopwatch();

            try
            {
                // Navigate to Chat page
                await _page.GotoAsync($"{_baseUrl}/");
                
                // Clear any existing chat
                var resetButton = _page.GetByRole(AriaRole.Button, new() { Name = "Reset" });
                if (await resetButton.IsVisibleAsync())
                {
                    await resetButton.ClickAsync();
                    await _page.WaitForTimeoutAsync(1000);
                }

                // Find the input field and send query
                var chatInput = _page.Locator("form input[placeholder*='Ask']");
                await chatInput.FillAsync(query);

                Console.WriteLine("   📤 Sending query...");
                stopwatch.Start();

                // Send the message
                var sendButton = _page.Locator("button[type='submit']");
                await sendButton.ClickAsync();

                // Wait for response - look for response message
                try
                {
                    await _page.WaitForSelectorAsync("article:has-text('I')", new() { Timeout = 60000 });
                    stopwatch.Stop();

                    var responseElement = _page.Locator("article:has-text('I')").Last;
                    var responseText = await responseElement.TextContentAsync() ?? "";

                    Console.WriteLine($"   ⏱️  Response time: {stopwatch.ElapsedMilliseconds}ms");
                    Console.WriteLine($"   📝 Response length: {responseText.Length} characters");
                    
                    // Analyze the response
                    AnalyzeResponse(responseText);
                }
                catch (TimeoutException)
                {
                    stopwatch.Stop();
                    Console.WriteLine($"   ❌ Timeout after {stopwatch.ElapsedMilliseconds}ms");
                }
            }
            catch (Exception ex)
            {
                stopwatch.Stop();
                Console.WriteLine($"   ❌ Error: {ex.Message}");
            }
        }

        private void AnalyzeResponse(string response)
        {
            Console.WriteLine("   🔍 RESPONSE ANALYSIS:");
            
            var upperResponse = response.ToUpper();
            
            // Check for SQL keywords
            var sqlKeywords = new[] { "SELECT", "FROM", "WHERE", "INSERT", "UPDATE", "DELETE", "CREATE", "DROP" };
            var foundKeywords = sqlKeywords.Where(keyword => upperResponse.Contains(keyword)).ToList();
            
            if (foundKeywords.Any())
            {
                Console.WriteLine($"   ✅ SQL Keywords found: {string.Join(", ", foundKeywords)}");
            }
            else
            {
                Console.WriteLine("   ❌ No SQL keywords found");
            }

            // Check for actual SQL statements
            var lines = response.Split('\n');
            var sqlLines = lines.Where(line => 
                line.Trim().ToUpper().StartsWith("SELECT") ||
                line.Trim().ToUpper().Contains("SELECT ") && line.Trim().ToUpper().Contains("FROM")).ToList();

            if (sqlLines.Any())
            {
                Console.WriteLine("   ✅ SQL Statements found:");
                foreach (var sqlLine in sqlLines)
                {
                    Console.WriteLine($"      {sqlLine.Trim()}");
                }
            }
            else
            {
                Console.WriteLine("   ❌ No complete SQL statements found");
            }

            // Check for explanatory content vs actionable SQL
            var explanatoryWords = new[] { "EXPLANATION", "MEANS", "WOULD", "COULD", "SHOULD", "TYPICALLY", "USUALLY", "GENERALLY" };
            var hasExplanation = explanatoryWords.Any(word => upperResponse.Contains(word));
            
            if (hasExplanation)
            {
                Console.WriteLine("   📚 Contains explanatory content");
            }

            // Check for code blocks
            if (response.Contains("```"))
            {
                Console.WriteLine("   ✅ Contains code blocks");
            }

            // Overall assessment
            var hasSql = foundKeywords.Any() && sqlLines.Any();
            var isExplanationOnly = hasExplanation && !hasSql;

            if (isExplanationOnly)
            {
                Console.WriteLine("   ⚠️  ISSUE: Response is explanatory only, no actual SQL generated");
            }
            else if (hasSql)
            {
                Console.WriteLine("   ✅ Good: Response contains actual SQL");
            }
            else
            {
                Console.WriteLine("   ❓ Response type unclear");
            }

            // Show first 200 characters for debugging
            var preview = response.Length > 200 ? response.Substring(0, 200) + "..." : response;
            Console.WriteLine($"   📋 Preview: {preview}");
        }
    }
}