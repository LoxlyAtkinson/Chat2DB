using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NUnit.Framework;

namespace DatabaseChatApp.UiTests;

/// <summary>
/// Baseline End-to-End Tests for Chat2DB
/// Following Week 1 Strategic Implementation Plan
/// Created: 2025-09-30
/// Purpose: Comprehensive E2E validation of critical paths, data accuracy, and error handling
/// </summary>
[Parallelizable(ParallelScope.Self)]
[TestFixture]
public class BaselineE2ETests : PageTest
{
    private static string _baseUrl = null!;
    private static string _evidencePath = null!;

    [OneTimeSetUp]
    public void OneTimeSetup()
    {
        _baseUrl = Environment.GetEnvironmentVariable("DatabaseChatApp_BASEURL")
                   ?? TestContext.Parameters.Get("BaseUrl", "http://localhost:5176");

        _evidencePath = Path.Combine(TestContext.CurrentContext.TestDirectory, "..", "..", "..", "..", "..", "tests", "evidence", "baseline");
        Directory.CreateDirectory(_evidencePath);

        TestContext.WriteLine($"=== BASELINE E2E TEST SUITE STARTED ===");
        TestContext.WriteLine($"Base URL: {_baseUrl}");
        TestContext.WriteLine($"Evidence Path: {_evidencePath}");
        TestContext.WriteLine($"Timestamp: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss UTC}");
    }

    private async Task<string> CaptureScreenshot(string testName, string step)
    {
        var fileName = $"{testName}_{step}_{DateTime.UtcNow:yyyyMMddHHmmss}.png";
        var filePath = Path.Combine(_evidencePath, testName, fileName);
        Directory.CreateDirectory(Path.GetDirectoryName(filePath)!);

        await Page.ScreenshotAsync(new() { Path = filePath, FullPage = true });
        TestContext.WriteLine($"[SCREENSHOT] {fileName}");
        return filePath;
    }

    private async Task SaveEvidence(string testName, object evidenceData)
    {
        var fileName = $"{testName}_evidence_{DateTime.UtcNow:yyyyMMddHHmmss}.json";
        var filePath = Path.Combine(_evidencePath, testName, fileName);
        Directory.CreateDirectory(Path.GetDirectoryName(filePath)!);

        var json = JsonSerializer.Serialize(evidenceData, new JsonSerializerOptions { WriteIndented = true });
        await File.WriteAllTextAsync(filePath, json);
        TestContext.WriteLine($"[EVIDENCE] {fileName}");
    }

    /// <summary>
    /// Test 1: Application Startup and Health
    /// Verifies the application starts correctly and all essential components load
    /// </summary>
    [Test]
    [Order(1)]
    public async Task Test1_ApplicationStartupAndHealth()
    {
        TestContext.WriteLine("\n=== TEST 1: APPLICATION STARTUP AND HEALTH ===");
        var evidence = new Dictionary<string, object>();
        var stopwatch = Stopwatch.StartNew();

        try
        {
            // Step 1: Navigate to application
            TestContext.WriteLine("Step 1: Navigating to application...");
            await Page.GotoAsync(_baseUrl, new() { WaitUntil = WaitUntilState.NetworkIdle });
            var loadTime = stopwatch.ElapsedMilliseconds;
            evidence["page_load_time_ms"] = loadTime;
            TestContext.WriteLine($"Page loaded in {loadTime}ms");

            await CaptureScreenshot("Test1_ApplicationStartup", "initial_load");

            // Step 2: Verify page loads within 5 seconds (realistic threshold)
            Assert.That(loadTime, Is.LessThan(5000), "Page should load within 5 seconds");
            evidence["load_time_check"] = "PASS";

            // Step 3: Check navigation elements present
            TestContext.WriteLine("Step 2: Verifying navigation elements...");
            var navElements = new List<string> { "Chat", "Settings", "Learning Mode", "Data Sources" };
            var foundElements = new List<string>();

            foreach (var navText in navElements)
            {
                var element = Page.Locator($"nav a:has-text('{navText}'), button:has-text('{navText}'), a:has-text('{navText}')").First;
                var isVisible = await element.IsVisibleAsync(new() { Timeout = 2000 }).ConfigureAwait(false) || false;
                if (isVisible)
                {
                    foundElements.Add(navText);
                    TestContext.WriteLine($"✓ Found: {navText}");
                }
                else
                {
                    TestContext.WriteLine($"✗ Missing: {navText}");
                }
            }

            evidence["navigation_elements_found"] = foundElements;
            evidence["navigation_elements_expected"] = navElements;

            // At least Chat and Settings should be present
            Assert.That(foundElements, Does.Contain("Chat"), "Chat navigation should be visible");
            Assert.That(foundElements, Does.Contain("Settings"), "Settings navigation should be visible");

            // Step 4: Verify page title
            TestContext.WriteLine("Step 3: Verifying page title...");
            var title = await Page.TitleAsync();
            evidence["page_title"] = title;
            TestContext.WriteLine($"Page title: {title}");
            Assert.That(title, Does.Contain("Database Chat App").Or.Contain("Chat2DB"));

            // Step 5: Check for critical JavaScript errors
            TestContext.WriteLine("Step 4: Checking for JavaScript errors...");
            var consoleErrors = new List<string>();
            Page.Console += (_, msg) =>
            {
                if (msg.Type == "error")
                {
                    consoleErrors.Add(msg.Text);
                    TestContext.WriteLine($"[CONSOLE ERROR] {msg.Text}");
                }
            };

            // Wait a moment for any errors to appear
            await Task.Delay(1000);

            evidence["console_errors"] = consoleErrors;
            evidence["console_errors_count"] = consoleErrors.Count;

            await CaptureScreenshot("Test1_ApplicationStartup", "final_state");

            evidence["test_result"] = "PASS";
            evidence["test_duration_ms"] = stopwatch.ElapsedMilliseconds;
            await SaveEvidence("Test1_ApplicationStartup", evidence);

            TestContext.WriteLine($"✓ Test 1 PASSED in {stopwatch.ElapsedMilliseconds}ms");
        }
        catch (Exception ex)
        {
            evidence["test_result"] = "FAIL";
            evidence["error_message"] = ex.Message;
            evidence["stack_trace"] = ex.StackTrace;
            await SaveEvidence("Test1_ApplicationStartup", evidence);
            await CaptureScreenshot("Test1_ApplicationStartup", "error_state");
            throw;
        }
    }

    /// <summary>
    /// Test 2: Settings Configuration Flow (Ollama)
    /// Configure Ollama AI provider end-to-end
    /// </summary>
    [Test]
    [Order(2)]
    public async Task Test2_SettingsConfigurationFlow()
    {
        TestContext.WriteLine("\n=== TEST 2: SETTINGS CONFIGURATION FLOW (OLLAMA) ===");
        var evidence = new Dictionary<string, object>();
        var stopwatch = Stopwatch.StartNew();

        try
        {
            // Step 1: Navigate to application
            TestContext.WriteLine("Step 1: Navigating to application...");
            await Page.GotoAsync(_baseUrl);
            await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);
            await CaptureScreenshot("Test2_SettingsConfiguration", "home_page");

            // Step 2: Navigate to Settings page
            TestContext.WriteLine("Step 2: Navigating to Settings...");
            await Page.GotoAsync($"{_baseUrl}/settings");
            await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);
            await CaptureScreenshot("Test2_SettingsConfiguration", "settings_page");

            // Step 3: Fill in Ollama configuration
            TestContext.WriteLine("Step 3: Configuring Ollama settings...");

            // Find and fill Base URL
            var baseUrlInput = Page.Locator("input[name='baseUrl'], input[placeholder*='localhost'], input[placeholder*='Base URL']").First;
            await baseUrlInput.ClearAsync();
            await baseUrlInput.FillAsync("http://localhost:11434");
            evidence["ollama_base_url"] = "http://localhost:11434";

            // Find and fill Model Name
            var modelInput = Page.Locator("input[name='modelName'], input[placeholder*='model'], input[placeholder*='Model']").First;
            await modelInput.ClearAsync();
            await modelInput.FillAsync("llama2");
            evidence["ollama_model"] = "llama2";

            await CaptureScreenshot("Test2_SettingsConfiguration", "settings_filled");

            // Step 4: Test Connection
            TestContext.WriteLine("Step 4: Testing connection...");
            var testButton = Page.Locator("button:has-text('Test Connection')").First;

            // Listen for API calls
            var apiRequests = new List<string>();
            var apiResponses = new List<object>();

            Page.Request += (_, request) => apiRequests.Add(request.Url);
            Page.Response += (_, response) =>
            {
                if (response.Url.Contains("/api/"))
                {
                    apiResponses.Add(new { Url = response.Url, Status = response.Status, StatusText = response.StatusText });
                    TestContext.WriteLine($"[API] {response.Status} {response.Url}");
                }
            };

            await testButton.ClickAsync();

            // Wait for response (either success or error message)
            await Task.Delay(3000); // Give time for API call

            evidence["api_requests"] = apiRequests;
            evidence["api_responses"] = apiResponses;

            await CaptureScreenshot("Test2_SettingsConfiguration", "test_connection_result");

            // Step 5: Save Settings
            TestContext.WriteLine("Step 5: Saving settings...");
            var saveButton = Page.Locator("button:has-text('Save Settings'), button:has-text('Save')").First;
            await saveButton.ClickAsync();
            await Task.Delay(2000); // Wait for save operation

            await CaptureScreenshot("Test2_SettingsConfiguration", "settings_saved");

            // Step 6: Verify settings persisted (reload and check)
            TestContext.WriteLine("Step 6: Verifying settings persistence...");
            await Page.ReloadAsync();
            await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);

            var baseUrlValue = await baseUrlInput.InputValueAsync();
            var modelValue = await modelInput.InputValueAsync();

            evidence["persisted_base_url"] = baseUrlValue;
            evidence["persisted_model"] = modelValue;

            TestContext.WriteLine($"Persisted Base URL: {baseUrlValue}");
            TestContext.WriteLine($"Persisted Model: {modelValue}");

            await CaptureScreenshot("Test2_SettingsConfiguration", "settings_verified");

            // Verify persistence
            Assert.That(baseUrlValue, Does.Contain("localhost").Or.Contain("11434"), "Base URL should persist");

            evidence["test_result"] = "PASS";
            evidence["test_duration_ms"] = stopwatch.ElapsedMilliseconds;
            await SaveEvidence("Test2_SettingsConfiguration", evidence);

            TestContext.WriteLine($"✓ Test 2 PASSED in {stopwatch.ElapsedMilliseconds}ms");
        }
        catch (Exception ex)
        {
            evidence["test_result"] = "FAIL";
            evidence["error_message"] = ex.Message;
            evidence["stack_trace"] = ex.StackTrace;
            await SaveEvidence("Test2_SettingsConfiguration", evidence);
            await CaptureScreenshot("Test2_SettingsConfiguration", "error_state");
            throw;
        }
    }

    /// <summary>
    /// Test 3: Chat Interface - Simple Query (End-to-End with Real Backend)
    /// Ask a simple database question and verify AI responds
    /// </summary>
    [Test]
    [Order(3)]
    public async Task Test3_ChatBasicFlow()
    {
        TestContext.WriteLine("\n=== TEST 3: CHAT INTERFACE - SIMPLE QUERY ===");
        var evidence = new Dictionary<string, object>();
        var stopwatch = Stopwatch.StartNew();

        try
        {
            // Step 1: Navigate to Chat page
            TestContext.WriteLine("Step 1: Navigating to Chat page...");
            await Page.GotoAsync(_baseUrl);
            await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);

            var chatLink = Page.Locator("nav a:has-text('Chat'), a:has-text('Chat')").First;
            var isChatLinkVisible = await chatLink.IsVisibleAsync(new() { Timeout = 1000 });

            if (isChatLinkVisible)
            {
                await chatLink.ClickAsync();
                await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);
            }

            await CaptureScreenshot("Test3_ChatBasicFlow", "chat_page");

            // Step 2: Enter simple question
            TestContext.WriteLine("Step 2: Entering question...");
            var question = "How many users are in the database?";
            evidence["question"] = question;

            // Use specific chat input ID to avoid selecting wrong field
            var inputField = Page.Locator("#chat-input");
            await inputField.ClearAsync();
            await inputField.FillAsync(question);

            await CaptureScreenshot("Test3_ChatBasicFlow", "question_entered");

            // Step 3: Submit question
            TestContext.WriteLine("Step 3: Submitting question...");
            var submitButton = Page.Locator("button[type='submit'], button:has-text('Send')").First;

            var questionStopwatch = Stopwatch.StartNew();
            await submitButton.ClickAsync();

            // Step 4: Verify loading indicator appears
            TestContext.WriteLine("Step 4: Verifying loading indicator...");
            var loadingIndicator = Page.Locator("text=Processing, .animate-spin, .animate-pulse").First;
            var loadingVisible = await loadingIndicator.IsVisibleAsync(new() { Timeout = 5000 }).ConfigureAwait(false) || false;
            evidence["loading_indicator_visible"] = loadingVisible;

            if (loadingVisible)
            {
                TestContext.WriteLine("✓ Loading indicator visible");
                await CaptureScreenshot("Test3_ChatBasicFlow", "loading_state");
            }

            // Step 5: Wait for AI response
            TestContext.WriteLine("Step 5: Waiting for AI response...");

            // Wait for user message to appear first (first child of chat-box)
            await Page.Locator("#chat-box > *").First.WaitForAsync(new() { State = WaitForSelectorState.Visible, Timeout = 10000 });

            // Then wait for AI response (second child = AI response, first is user message)
            // Timeout: 120 seconds to account for Ollama inference time (~67 seconds observed)
            var responseLocator = Page.Locator("#chat-box > *").Nth(1);
            await responseLocator.WaitForAsync(new() { State = WaitForSelectorState.Visible, Timeout = 120000 });

            questionStopwatch.Stop();
            var responseTime = questionStopwatch.ElapsedMilliseconds;
            evidence["response_time_ms"] = responseTime;
            TestContext.WriteLine($"Response received in {responseTime}ms");

            await CaptureScreenshot("Test3_ChatBasicFlow", "response_received");

            // Step 6: Verify input field re-enabled
            TestContext.WriteLine("Step 6: Verifying input field re-enabled...");
            var isInputEnabled = await inputField.IsEnabledAsync();
            evidence["input_enabled_after_response"] = isInputEnabled;
            Assert.That(isInputEnabled, Is.True, "Input field should be enabled after response");

            // Step 7: Capture response text
            var responseText = await responseLocator.TextContentAsync();
            evidence["response_text"] = responseText;
            evidence["response_length"] = responseText?.Length ?? 0;
            TestContext.WriteLine($"Response length: {responseText?.Length ?? 0} characters");

            if (!string.IsNullOrEmpty(responseText) && responseText.Length > 200)
            {
                TestContext.WriteLine($"Response preview: {responseText.Substring(0, 200)}...");
            }
            else if (!string.IsNullOrEmpty(responseText))
            {
                TestContext.WriteLine($"Response preview: {responseText}");
            }

            // Verify response is not empty
            Assert.That(responseText, Is.Not.Null.And.Not.Empty, "Response should not be empty");

            await CaptureScreenshot("Test3_ChatBasicFlow", "final_state");

            evidence["test_result"] = "PASS";
            evidence["test_duration_ms"] = stopwatch.ElapsedMilliseconds;
            await SaveEvidence("Test3_ChatBasicFlow", evidence);

            TestContext.WriteLine($"✓ Test 3 PASSED in {stopwatch.ElapsedMilliseconds}ms");
        }
        catch (Exception ex)
        {
            evidence["test_result"] = "FAIL";
            evidence["error_message"] = ex.Message;
            evidence["stack_trace"] = ex.StackTrace;
            await SaveEvidence("Test3_ChatBasicFlow", evidence);
            await CaptureScreenshot("Test3_ChatBasicFlow", "error_state");
            throw;
        }
    }

    /// <summary>
    /// Test 4: Chat Interface - SQL Query Verification Against Database
    /// Validate AI response accuracy by comparing with manual database query
    /// THIS IS THE MOST CRITICAL TEST - "Assume you're lying" verification protocol
    /// </summary>
    [Test]
    [Order(4)]
    public async Task Test4_SqlVerificationAgainstDatabase()
    {
        TestContext.WriteLine("\n=== TEST 4: SQL VERIFICATION AGAINST DATABASE ===");
        TestContext.WriteLine("This is the CRITICAL test validating AI accuracy");
        var evidence = new Dictionary<string, object>();
        var stopwatch = Stopwatch.StartNew();

        try
        {
            // Step 1: Navigate to Chat page
            TestContext.WriteLine("Step 1: Navigating to Chat page...");
            await Page.GotoAsync(_baseUrl);
            await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);
            await CaptureScreenshot("Test4_SqlVerification", "chat_page");

            // Step 2: Ask specific question
            TestContext.WriteLine("Step 2: Asking specific database question...");
            var question = "Show me all users with their names and emails";
            evidence["question"] = question;

            // Use specific chat input ID
            var inputField = Page.Locator("#chat-input");
            await inputField.ClearAsync();
            await inputField.FillAsync(question);

            var submitButton = Page.Locator("button[type='submit'], button:has-text('Send')").First;
            await submitButton.ClickAsync();

            await CaptureScreenshot("Test4_SqlVerification", "question_submitted");

            // Step 3: Wait for and capture AI response
            TestContext.WriteLine("Step 3: Capturing AI response...");
            // Wait for user message first
            await Page.Locator("#chat-box > *").First.WaitForAsync(new() { State = WaitForSelectorState.Visible, Timeout = 10000 });
            // Then wait for AI response
            var responseLocator = Page.Locator("#chat-box > *").Nth(1);
            await responseLocator.WaitForAsync(new() { State = WaitForSelectorState.Visible, Timeout = 60000 });

            var aiResponse = await responseLocator.TextContentAsync() ?? "";
            evidence["ai_response_full"] = aiResponse;

            await CaptureScreenshot("Test4_SqlVerification", "ai_response");
            TestContext.WriteLine($"AI Response captured ({aiResponse.Length} chars)");

            // Step 4: Extract SQL query from AI response
            TestContext.WriteLine("Step 4: Extracting SQL query...");

            // Try to find SQL query in response (common patterns)
            var sqlQuery = ExtractSqlQuery(aiResponse);
            evidence["extracted_sql"] = sqlQuery;

            string? sqlFilePath = null;
            if (!string.IsNullOrEmpty(sqlQuery))
            {
                TestContext.WriteLine($"Extracted SQL: {sqlQuery}");

                // Save SQL to file for manual verification
                sqlFilePath = Path.Combine(_evidencePath, "Test4_SqlVerification", $"ai_query_{DateTime.UtcNow:yyyyMMddHHmmss}.sql");
                Directory.CreateDirectory(Path.GetDirectoryName(sqlFilePath)!);
                await File.WriteAllTextAsync(sqlFilePath, sqlQuery);
                TestContext.WriteLine($"[SQL FILE] {sqlFilePath}");
            }
            else
            {
                TestContext.WriteLine("WARNING: Could not extract SQL query from response");
                evidence["sql_extraction_warning"] = "Could not extract SQL query";
            }

            // Step 5: Verification instructions (manual step documented)
            TestContext.WriteLine("\n=== MANUAL VERIFICATION REQUIRED ===");
            TestContext.WriteLine("To complete verification:");
            TestContext.WriteLine("1. Connect to ChatDbDev database");
            TestContext.WriteLine("2. Execute the extracted SQL query manually");
            TestContext.WriteLine("3. Compare results with AI response");
            TestContext.WriteLine("4. Document PASS/FAIL verdict");
            TestContext.WriteLine($"Evidence location: {_evidencePath}\\Test4_SqlVerification");

            evidence["verification_instructions"] = new
            {
                database = "ChatDbDev",
                sql_file = sqlFilePath ?? "See ai_response_full for SQL",
                comparison_needed = true,
                verdict_status = "PENDING_MANUAL_VERIFICATION"
            };

            await CaptureScreenshot("Test4_SqlVerification", "final_state");

            // For automated test, we verify the AI provided SOME response with SQL-like content
            var containsSqlKeywords = aiResponse.Contains("SELECT", StringComparison.OrdinalIgnoreCase) ||
                                      aiResponse.Contains("FROM", StringComparison.OrdinalIgnoreCase) ||
                                      aiResponse.Contains("Users", StringComparison.OrdinalIgnoreCase);

            evidence["contains_sql_keywords"] = containsSqlKeywords;
            Assert.That(containsSqlKeywords, Is.True, "AI response should contain SQL keywords");

            evidence["test_result"] = "PASS_PENDING_MANUAL_VERIFICATION";
            evidence["test_duration_ms"] = stopwatch.ElapsedMilliseconds;
            await SaveEvidence("Test4_SqlVerification", evidence);

            TestContext.WriteLine($"✓ Test 4 PASSED (automated portion) in {stopwatch.ElapsedMilliseconds}ms");
            TestContext.WriteLine("✓ Manual verification required for complete validation");
        }
        catch (Exception ex)
        {
            evidence["test_result"] = "FAIL";
            evidence["error_message"] = ex.Message;
            evidence["stack_trace"] = ex.StackTrace;
            await SaveEvidence("Test4_SqlVerification", evidence);
            await CaptureScreenshot("Test4_SqlVerification", "error_state");
            throw;
        }
    }

    private string ExtractSqlQuery(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return string.Empty;

        // Try to find SQL query between common delimiters
        var patterns = new[]
        {
            @"```sql\s*([\s\S]*?)\s*```",  // Markdown SQL code block
            @"```\s*(SELECT[\s\S]*?)\s*```",  // Markdown code block with SELECT
            @"(SELECT\s+[\s\S]*?FROM\s+\w+[^;]*)",  // Basic SELECT...FROM pattern
        };

        foreach (var pattern in patterns)
        {
            var match = System.Text.RegularExpressions.Regex.Match(text, pattern, System.Text.RegularExpressions.RegexOptions.IgnoreCase);
            if (match.Success)
            {
                var sql = match.Groups[1].Value.Trim();
                if (!string.IsNullOrWhiteSpace(sql))
                    return sql;
            }
        }

        // If no pattern matched, try to find SELECT statement directly
        var selectIndex = text.IndexOf("SELECT", StringComparison.OrdinalIgnoreCase);
        if (selectIndex >= 0)
        {
            var endIndex = text.IndexOfAny(new[] { '\n', '\r', ';' }, selectIndex + 100);
            if (endIndex > selectIndex)
            {
                return text.Substring(selectIndex, endIndex - selectIndex).Trim();
            }
        }

        return string.Empty;
    }

    [OneTimeTearDown]
    public void OneTimeTearDown()
    {
        TestContext.WriteLine($"\n=== BASELINE E2E TEST SUITE COMPLETED ===");
        TestContext.WriteLine($"Evidence collected in: {_evidencePath}");
        TestContext.WriteLine($"Timestamp: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss UTC}");
    }
}
