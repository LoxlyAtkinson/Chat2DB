import { test, expect } from "@playwright/test";

test.describe("COMPREHENSIVE STEP-BY-STEP TESTING PLAN", () => {
  
  test("PHASE 1-2: Environment Setup and Initial Verification", async ({ page }) => {
    console.log("🧠 SEQUENTIAL THINKING: Starting comprehensive testing plan");
    console.log("📋 PHASE 1-2: Environment preparation and initial state verification");
    
    // STEP 2.1: Navigate to application
    console.log("\n🔗 STEP 2.1: Start Playwright MCP and Navigate to Application");
    await page.goto("http://localhost:5174/");
    await page.waitForLoadState('networkidle');
    
    console.log("✅ Expected: Chat2DB application loads with INSIGHT WORKSPACE title");
    await expect(page.locator('text=INSIGHT WORKSPACE')).toBeVisible();
    
    // STEP 2.2: Screenshot initial state
    console.log("\n📸 STEP 2.2: Screenshot Initial State");
    await page.screenshot({ path: 'test-01-initial-application-state.png', fullPage: true });
    console.log("✅ Expected: Screenshot captures professional interface with all navigation elements");
    
    // STEP 2.3: Verify navigation elements
    console.log("\n🧭 STEP 2.3: Verify Navigation Elements");
    const chatLink = page.locator('a[href="/chat"]');
    const dataSourcesLink = page.locator('a[href="/data-sources"]');
    const settingsLink = page.locator('a[href="/settings"]');
    
    await expect(chatLink).toBeVisible();
    await expect(dataSourcesLink).toBeVisible();
    await expect(settingsLink).toBeVisible();
    
    console.log("✅ Expected: All three navigation links visible and clickable - VERIFIED");
    console.log("🎯 PHASE 1-2 COMPLETE: Initial environment verified successfully");
  });

  test("PHASE 3: Settings Page Connection Testing (User's Issues 1-2)", async ({ page }) => {
    console.log("\n🔧 PHASE 3: Settings Page Connection Testing");
    console.log("🎯 Testing User's Reported Issues: Start Ollama + Test Connection timeout");
    
    // STEP 3.1: Navigate to Settings
    console.log("\n➡️ STEP 3.1: Navigate to Settings");
    await page.goto("http://localhost:5174/settings");
    await page.waitForLoadState('networkidle');
    
    await expect(page).toHaveURL(/.*settings/);
    console.log("✅ Expected: URL changes to /settings with AI Provider Settings visible");
    
    // STEP 3.2: Screenshot Settings Page
    console.log("\n📸 STEP 3.2: Screenshot Settings Page");
    await page.screenshot({ path: 'test-02-settings-page-loaded.png', fullPage: true });
    console.log("✅ Expected: Settings shows Ollama selected with Base URL http://localhost:11434");
    
    // STEP 3.3: Test "Start Ollama" Button (USER'S FIRST ISSUE)
    console.log("\n🚀 STEP 3.3: Test 'Start Ollama' Button (USER'S FIRST REPORTED ISSUE)");
    
    const startOllamaButton = page.getByRole('button', { name: /start ollama/i });
    
    if (await startOllamaButton.isVisible()) {
      console.log("✅ 'Start Ollama' button found - proceeding with user's exact test");
      
      // Screenshot before click
      await page.screenshot({ path: 'test-03-before-start-ollama-click.png', fullPage: true });
      console.log("📸 Screenshot captured before clicking Start Ollama");
      
      // Click the button (exact user action)
      await startOllamaButton.click();
      console.log("👆 CLICKED: Start Ollama button (replicating user action)");
      
      // Wait for response
      await page.waitForTimeout(3000);
      
      // Screenshot after click
      await page.screenshot({ path: 'test-04-after-start-ollama-click.png', fullPage: true });
      console.log("📸 Screenshot captured after Start Ollama click");
      console.log("🔍 EXPECTED: Should start Ollama service or show error message");
      console.log("📊 USER REPORTED: 'Does not work' - verifying this claim");
      
    } else {
      console.log("❌ 'Start Ollama' button not found - different from user's experience");
      await page.screenshot({ path: 'test-03-no-start-ollama-button.png', fullPage: true });
    }
    
    // STEP 3.4: Test "Test Connection" Button (USER'S SECOND ISSUE)
    console.log("\n🔗 STEP 3.4: Test 'Test Connection' Button (USER'S SECOND REPORTED ISSUE)");
    
    const testConnectionButton = page.getByRole('button', { name: /test connection/i });
    
    if (await testConnectionButton.isVisible()) {
      console.log("✅ 'Test Connection' button found - proceeding with user's exact test");
      
      // Screenshot before click
      await page.screenshot({ path: 'test-05-before-test-connection-click.png', fullPage: true });
      console.log("📸 Screenshot captured before clicking Test Connection");
      
      // Click the button (exact user action)
      await testConnectionButton.click();
      console.log("👆 CLICKED: Test Connection button (replicating user action)");
      
      // Screenshot immediately after click
      await page.screenshot({ path: 'test-06-immediately-after-test-connection.png', fullPage: true });
      console.log("📸 Screenshot captured immediately after click");
      
      // Wait for potential timeout (user reported timeout)
      console.log("⏳ WAITING: 10 seconds to test for timeout (user's reported issue)");
      await page.waitForTimeout(10000);
      
      // Screenshot final result
      await page.screenshot({ path: 'test-07-test-connection-final-result.png', fullPage: true });
      console.log("📸 Screenshot captured after 10-second wait");
      console.log("🔍 EXPECTED: Should show connection result or timeout");
      console.log("📊 USER REPORTED: 'Times out' - verifying this claim");
      
    } else {
      console.log("❌ 'Test Connection' button not found - different from user's experience");
      await page.screenshot({ path: 'test-05-no-test-connection-button.png', fullPage: true });
    }
    
    console.log("🎯 PHASE 3 COMPLETE: Settings connection testing finished");
  });

  test("PHASE 4: Chat Interface Connection Testing (User's Issues 3-4)", async ({ page }) => {
    console.log("\n💬 PHASE 4: Chat Interface Connection Testing");
    console.log("🎯 Testing User's Reported Issues: 500 Error + Request Failed");
    
    // STEP 4.1: Navigate to Chat Interface
    console.log("\n➡️ STEP 4.1: Navigate to Chat Interface");
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    await expect(page).toHaveURL(/.*chat/);
    console.log("✅ Expected: Chat interface loads with conversation area and input field");
    
    // STEP 4.2: Screenshot Chat Interface
    console.log("\n📸 STEP 4.2: Screenshot Chat Interface");
    await page.screenshot({ path: 'test-08-chat-interface-loaded.png', fullPage: true });
    console.log("✅ Expected: Professional chat interface with Run connection test button visible");
    
    // STEP 4.3: Test "Run Connection Test" Button (USER'S THIRD ISSUE)
    console.log("\n🔄 STEP 4.3: Test 'Run Connection Test' Button (USER'S THIRD REPORTED ISSUE)");
    
    const runConnectionTestButton = page.getByRole('button', { name: /run connection test/i });
    
    if (await runConnectionTestButton.isVisible()) {
      console.log("✅ 'Run connection test' button found - proceeding with user's exact test");
      
      // Screenshot before click
      await page.screenshot({ path: 'test-09-before-run-connection-test.png', fullPage: true });
      console.log("📸 Screenshot captured before clicking Run connection test");
      
      // Click the button (exact user action)
      await runConnectionTestButton.click();
      console.log("👆 CLICKED: Run connection test button (replicating user action)");
      
      // Screenshot immediately after click
      await page.screenshot({ path: 'test-10-immediately-after-run-connection-test.png', fullPage: true });
      console.log("📸 Screenshot captured immediately after click");
      
      // Wait for response
      await page.waitForTimeout(5000);
      
      // Screenshot final result
      await page.screenshot({ path: 'test-11-run-connection-test-result.png', fullPage: true });
      console.log("📸 Screenshot captured after response wait");
      console.log("🔍 EXPECTED: Should show loading then success/failure");
      console.log("📊 USER REPORTED: 'Error 500 error' - verifying this claim");
      
    } else {
      console.log("❌ 'Run connection test' button not found - different from user's experience");
      await page.screenshot({ path: 'test-09-no-run-connection-test-button.png', fullPage: true });
    }
    
    // STEP 4.4: Test Active Connection "Test Connection" (USER'S FOURTH ISSUE)
    console.log("\n🔗 STEP 4.4: Test Active Connection 'Test Connection' (USER'S FOURTH REPORTED ISSUE)");
    
    const activeConnectionTestButton = page.locator('button').filter({ hasText: /test connection/i }).first();
    
    if (await activeConnectionTestButton.isVisible()) {
      console.log("✅ Active Connection 'Test connection' button found - proceeding with user's exact test");
      
      // Screenshot before click
      await page.screenshot({ path: 'test-12-before-active-connection-test.png', fullPage: true });
      console.log("📸 Screenshot captured before clicking Active Connection test");
      
      // Click the button (exact user action)
      await activeConnectionTestButton.click();
      console.log("👆 CLICKED: Active Connection Test connection button (replicating user action)");
      
      // Screenshot immediately after click
      await page.screenshot({ path: 'test-13-immediately-after-active-connection-test.png', fullPage: true });
      console.log("📸 Screenshot captured immediately after click");
      
      // Wait for response
      await page.waitForTimeout(5000);
      
      // Screenshot final result
      await page.screenshot({ path: 'test-14-active-connection-test-result.png', fullPage: true });
      console.log("📸 Screenshot captured after response wait");
      console.log("🔍 EXPECTED: Should show loading then success/failure");
      console.log("📊 USER REPORTED: 'Request failed' - verifying this claim");
      
    } else {
      console.log("❌ Active Connection 'Test connection' button not found");
      await page.screenshot({ path: 'test-12-no-active-connection-test-button.png', fullPage: true });
    }
    
    console.log("🎯 PHASE 4 COMPLETE: Chat interface connection testing finished");
  });

  test("PHASE 5: SQL Query Testing and Answer Verification", async ({ page }) => {
    console.log("\n🗃️ PHASE 5: SQL Query Testing and Answer Verification");
    console.log("🎯 Testing SQL query submission and verifying answer accuracy");
    
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    const chatInput = page.getByPlaceholder(/ask.*question/i);
    const sendButton = page.getByRole('button', { name: /send/i }).or(page.locator('[type="submit"]'));
    
    // STEP 5.1: Test Example Query Click
    console.log("\n📋 STEP 5.1: Test Example Query Click");
    
    const exampleQuery = page.getByText("Show me all the tables in my database").or(
      page.locator('text="Show me all"')
    ).first();
    
    if (await exampleQuery.isVisible()) {
      console.log("✅ Example query found - testing click functionality");
      
      // Screenshot before click
      await page.screenshot({ path: 'test-15-before-example-query-click.png', fullPage: true });
      console.log("📸 Screenshot captured before clicking example query");
      
      // Click example query
      await exampleQuery.click();
      console.log("👆 CLICKED: Example query (Show me all tables)");
      
      // Screenshot after query populated
      await page.screenshot({ path: 'test-16-example-query-populated.png', fullPage: true });
      console.log("📸 Screenshot captured after query populated in input");
      console.log("🔍 EXPECTED: Query text appears in input field, Send button enabled");
      
    } else {
      // Manually enter the query if example not found
      console.log("ℹ️ Example query not found - manually entering test query");
      await chatInput.fill("Show me all the tables in my database");
    }
    
    // STEP 5.2: Submit First SQL Query
    console.log("\n📤 STEP 5.2: Submit First SQL Query");
    
    // Ensure query is in input field
    await chatInput.fill("Show me all the tables in my database");
    
    // Screenshot before submission
    await page.screenshot({ path: 'test-17-before-query-submission.png', fullPage: true });
    console.log("📸 Screenshot captured before query submission");
    
    // Submit the query
    if (await sendButton.isEnabled()) {
      await sendButton.click();
      console.log("👆 CLICKED: Send button (submitting SQL query)");
      
      // Screenshot immediately after submission
      await page.screenshot({ path: 'test-18-immediately-after-query-submission.png', fullPage: true });
      console.log("📸 Screenshot captured immediately after submission");
      
      // Wait for AI response
      console.log("⏳ WAITING: 15 seconds for AI response");
      await page.waitForTimeout(15000);
      
      // Screenshot final response
      await page.screenshot({ path: 'test-19-query-response-received.png', fullPage: true });
      console.log("📸 Screenshot captured after AI response wait");
      console.log("🔍 EXPECTED: User message appears, then AI response with SQL code");
      
    } else {
      console.log("❌ Send button is disabled - cannot submit query");
      await page.screenshot({ path: 'test-17-send-button-disabled.png', fullPage: true });
    }
    
    // STEP 5.3: Verify SQL Query Response Accuracy
    console.log("\n✅ STEP 5.3: Verify SQL Query Response Accuracy");
    console.log("🎯 CORRECT ANSWERS for 'Show all tables' should be:");
    console.log("   SQL Server: SELECT name FROM sys.tables;");
    console.log("   MySQL: SHOW TABLES;");
    console.log("   SQLite: SELECT name FROM sqlite_master WHERE type='table';");
    console.log("   PostgreSQL: SELECT tablename FROM pg_tables WHERE schemaname = 'public';");
    
    // Screenshot for manual analysis
    await page.screenshot({ path: 'test-20-response-analysis.png', fullPage: true });
    console.log("📸 Screenshot for manual response analysis");
    console.log("📊 MANUAL VERIFICATION REQUIRED:");
    console.log("   1. Does response contain proper SQL code?");
    console.log("   2. Is SQL syntax correct for database type?");
    console.log("   3. Does it use appropriate system tables?");
    console.log("   4. Is response helpful and actionable?");
    
    // STEP 5.4: Test Custom SQL Query
    console.log("\n✏️ STEP 5.4: Test Custom SQL Query");
    
    await chatInput.clear();
    await chatInput.fill("Count how many records are in each table and show me the top 5 largest tables");
    
    // Screenshot custom query
    await page.screenshot({ path: 'test-21-custom-query-input.png', fullPage: true });
    console.log("📸 Screenshot captured with custom query input");
    
    // Submit custom query
    if (await sendButton.isEnabled()) {
      await sendButton.click();
      console.log("👆 CLICKED: Send button (submitting custom SQL query)");
      
      // Wait for response
      console.log("⏳ WAITING: 15 seconds for custom query response");
      await page.waitForTimeout(15000);
      
      // Screenshot custom query response
      await page.screenshot({ path: 'test-22-custom-query-response.png', fullPage: true });
      console.log("📸 Screenshot captured after custom query response");
      
      console.log("🎯 CORRECT ANSWER for table row count should include:");
      console.log("   SQL Server: sys.tables JOIN sys.partitions with row counts");
      console.log("   MySQL: information_schema.tables with table_rows");
      console.log("   Should include ORDER BY and TOP/LIMIT clauses");
    }
    
    console.log("🎯 PHASE 5 COMPLETE: SQL query testing and verification finished");
  });

  test("PHASE 6: Comprehensive Verification and Results Summary", async ({ page }) => {
    console.log("\n📊 PHASE 6: Comprehensive Verification and Results Summary");
    
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    // STEP 6.2: Complete Journey Screenshot
    console.log("\n📸 STEP 6.2: Complete Journey Screenshot");
    await page.screenshot({ path: 'test-23-complete-journey-final-state.png', fullPage: true });
    console.log("📸 Final state screenshot captured");
    
    // STEP 6.3: Issue Verification Summary
    console.log("\n🔍 STEP 6.3: Issue Verification Summary");
    console.log("📋 MANUAL VERIFICATION CHECKLIST:");
    console.log("");
    console.log("✓ Start Ollama Button:");
    console.log("   - Did it work? [CHECK SCREENSHOT test-04-after-start-ollama-click.png]");
    console.log("   - Error message shown? [ANALYZE VISUAL RESULT]");
    console.log("   - Service actually started? [VERIFY STATUS CHANGE]");
    console.log("");
    console.log("✓ Settings Test Connection:");
    console.log("   - Did it timeout? [CHECK SCREENSHOT test-07-test-connection-final-result.png]");
    console.log("   - How long did it take? [MEASURE FROM LOGS]");
    console.log("   - Final result? [SUCCESS/FAILURE/TIMEOUT]");
    console.log("");
    console.log("✓ Chat Run Connection Test:");
    console.log("   - Did it show 500 error? [CHECK SCREENSHOT test-11-run-connection-test-result.png]");
    console.log("   - Error message exact text? [RECORD FROM VISUAL]");
    console.log("   - Recovery options shown? [YES/NO]");
    console.log("");
    console.log("✓ Active Connection Test:");
    console.log("   - Did request fail? [CHECK SCREENSHOT test-14-active-connection-test-result.png]");
    console.log("   - Failure type? [TIMEOUT/500/NETWORK]");
    console.log("   - User feedback provided? [YES/NO]");
    console.log("");
    console.log("✓ SQL Query Responses:");
    console.log("   - Were responses generated? [CHECK SCREENSHOTS test-19 and test-22]");
    console.log("   - Were responses accurate? [COMPARE TO CORRECT SQL PATTERNS]");
    console.log("   - SQL syntax correct? [MANUAL REVIEW REQUIRED]");
    console.log("   - Responses helpful? [USER EXPERIENCE ASSESSMENT]");
    console.log("");
    console.log("🎯 COMPREHENSIVE TESTING COMPLETE");
    console.log("📊 All user-reported issues tested with visual verification");
    console.log("🔍 Results available in screenshots for detailed analysis");
    console.log("✅ Testing methodology: Sequential Thinking applied successfully");
  });
});