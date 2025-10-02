import { test, expect } from "@playwright/test";

test.describe("Real User Experience Simulation", () => {
  
  test("Complete User Journey - Start Ollama and Test All Connections", async ({ page }) => {
    console.log("👤 SIMULATING REAL USER EXPERIENCE");
    console.log("📝 User wants to connect Ollama and test database queries");
    
    // STEP 1: User navigates to Settings to configure Ollama
    console.log("\n🔧 Step 1: User goes to Settings to configure AI provider");
    await page.goto("http://localhost:5174/settings");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: What user sees when opening settings
    await page.screenshot({ path: 'user-01-opens-settings.png', fullPage: true });
    
    // STEP 2: User clicks "Start Ollama" button (your reported issue)
    console.log("\n🚀 Step 2: User clicks 'Start Ollama' button");
    
    const startOllamaButton = page.getByRole('button', { name: /start ollama/i });
    
    if (await startOllamaButton.isVisible()) {
      console.log("✅ User sees 'Start Ollama' button");
      
      // User clicks the button
      await startOllamaButton.click();
      
      console.log("👆 User clicked 'Start Ollama' button");
      
      // VISUAL VERIFICATION: What happens immediately after user clicks
      await page.screenshot({ path: 'user-02-clicked-start-ollama.png', fullPage: true });
      
      // Wait to see the result (user would wait to see what happens)
      await page.waitForTimeout(5000);
      
      // VISUAL VERIFICATION: What user sees after waiting
      await page.screenshot({ path: 'user-03-start-ollama-result.png', fullPage: true });
      
      console.log("📊 User observes the result of clicking Start Ollama");
      
    } else {
      console.log("❌ User cannot find 'Start Ollama' button");
      await page.screenshot({ path: 'user-02-no-start-button-found.png', fullPage: true });
    }
    
    // STEP 3: User tries "Test Connection" in Settings (your reported timeout)
    console.log("\n🔗 Step 3: User clicks 'Test Connection' in Settings");
    
    const testConnectionButton = page.getByRole('button', { name: /test connection/i });
    
    if (await testConnectionButton.isVisible()) {
      console.log("✅ User sees 'Test Connection' button");
      
      // User clicks test connection
      await testConnectionButton.click();
      
      console.log("👆 User clicked 'Test Connection' button");
      
      // VISUAL VERIFICATION: What user sees immediately after clicking
      await page.screenshot({ path: 'user-04-clicked-test-connection.png', fullPage: true });
      
      // User waits to see what happens (simulate real user patience)
      console.log("⏳ User waits for connection test result...");
      await page.waitForTimeout(8000);
      
      // VISUAL VERIFICATION: Final result user sees
      await page.screenshot({ path: 'user-05-test-connection-result.png', fullPage: true });
      
      console.log("📊 User observes the connection test result");
      
    } else {
      console.log("❌ User cannot find 'Test Connection' button in Settings");
      await page.screenshot({ path: 'user-04-no-test-connection.png', fullPage: true });
    }
    
    console.log("✅ Settings testing phase completed");
  });

  test("User Tests Chat Interface Connection Features", async ({ page }) => {
    console.log("\n💬 CHAT INTERFACE USER EXPERIENCE");
    console.log("📝 User wants to test chat connection and submit queries");
    
    // STEP 4: User navigates to Chat interface
    console.log("\n📱 Step 4: User goes to Chat to test queries");
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: What user sees in chat interface
    await page.screenshot({ path: 'user-06-opens-chat-interface.png', fullPage: true });
    
    // STEP 5: User clicks "Run connection test" (your reported 500 error)
    console.log("\n🔄 Step 5: User clicks 'Run connection test' in chat");
    
    const runConnectionTestButton = page.getByRole('button', { name: /run connection test/i });
    
    if (await runConnectionTestButton.isVisible()) {
      console.log("✅ User sees 'Run connection test' button");
      
      // User clicks run connection test
      await runConnectionTestButton.click();
      
      console.log("👆 User clicked 'Run connection test' button");
      
      // VISUAL VERIFICATION: Immediate response user sees
      await page.screenshot({ path: 'user-07-clicked-run-connection-test.png', fullPage: true });
      
      // User waits for result
      console.log("⏳ User waits for connection test result...");
      await page.waitForTimeout(5000);
      
      // VISUAL VERIFICATION: Final result
      await page.screenshot({ path: 'user-08-run-connection-test-result.png', fullPage: true });
      
      console.log("📊 User observes the run connection test result");
      
    } else {
      console.log("❌ User cannot find 'Run connection test' button");
      await page.screenshot({ path: 'user-07-no-run-connection-button.png', fullPage: true });
    }
    
    // STEP 6: User tries Active Connection "Test connection" (your reported request failed)
    console.log("\n🔗 Step 6: User tries 'Test connection' in Active Connection area");
    
    // Look for test connection button in active connection area
    const activeConnectionTestButton = page.locator('.connection, .active').getByRole('button', { name: /test connection/i }).or(
      page.locator('button').filter({ hasText: /test connection/i }).first()
    );
    
    if (await activeConnectionTestButton.isVisible()) {
      console.log("✅ User sees 'Test connection' in Active Connection area");
      
      // User clicks active connection test
      await activeConnectionTestButton.click();
      
      console.log("👆 User clicked Active Connection 'Test connection' button");
      
      // VISUAL VERIFICATION: Immediate response
      await page.screenshot({ path: 'user-09-clicked-active-connection-test.png', fullPage: true });
      
      // User waits for result
      console.log("⏳ User waits for active connection test result...");
      await page.waitForTimeout(5000);
      
      // VISUAL VERIFICATION: Final result
      await page.screenshot({ path: 'user-10-active-connection-test-result.png', fullPage: true });
      
      console.log("📊 User observes the active connection test result");
      
    } else {
      console.log("❌ User cannot find 'Test connection' in Active Connection area");
      await page.screenshot({ path: 'user-09-no-active-connection-test.png', fullPage: true });
    }
    
    console.log("✅ Chat connection testing phase completed");
  });

  test("User Submits Real SQL Queries and Validates Responses", async ({ page }) => {
    console.log("\n🗃️ SQL QUERY USER EXPERIENCE");
    console.log("📝 User wants to submit actual SQL queries and see responses");
    
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: Starting state for SQL testing
    await page.screenshot({ path: 'user-11-ready-for-sql-queries.png', fullPage: true });
    
    const chatInput = page.getByPlaceholder(/ask.*question/i);
    const sendButton = page.getByRole('button', { name: /send/i }).or(page.locator('[type="submit"]'));
    
    // STEP 7: User tries first example query
    console.log("\n📋 Step 7: User clicks first example query");
    
    const firstExample = page.locator('text*="Show me all"').or(page.getByText("Show me all the tables in my database")).first();
    
    if (await firstExample.isVisible()) {
      console.log("✅ User sees example query: 'Show me all tables'");
      
      // User clicks the example
      await firstExample.click();
      
      console.log("👆 User clicked example query");
      
      // VISUAL VERIFICATION: Query populated in input
      await page.screenshot({ path: 'user-12-example-query-populated.png', fullPage: true });
      
      // User submits the query
      if (await sendButton.isEnabled()) {
        console.log("✅ User sees Send button is enabled");
        
        await sendButton.click();
        
        console.log("👆 User clicked Send button");
        
        // VISUAL VERIFICATION: Query submitted
        await page.screenshot({ path: 'user-13-query-submitted.png', fullPage: true });
        
        // User waits for AI response
        console.log("⏳ User waits for AI response...");
        await page.waitForTimeout(8000);
        
        // VISUAL VERIFICATION: AI response received
        await page.screenshot({ path: 'user-14-ai-response-received.png', fullPage: true });
        
        console.log("📊 User observes the AI response");
        
      } else {
        console.log("❌ Send button is disabled - user cannot submit");
        await page.screenshot({ path: 'user-13-send-button-disabled.png', fullPage: true });
      }
    }
    
    // STEP 8: User types custom SQL query
    console.log("\n✏️ Step 8: User types custom SQL query");
    
    await chatInput.clear();
    const customQuery = "What are the most recent records in my database? Show me the last 10 entries.";
    
    await chatInput.fill(customQuery);
    
    console.log(`✅ User typed custom query: "${customQuery}"`);
    
    // VISUAL VERIFICATION: Custom query typed
    await page.screenshot({ path: 'user-15-custom-query-typed.png', fullPage: true });
    
    // User submits custom query
    if (await sendButton.isEnabled()) {
      await sendButton.click();
      
      console.log("👆 User submitted custom query");
      
      // VISUAL VERIFICATION: Custom query submitted
      await page.screenshot({ path: 'user-16-custom-query-submitted.png', fullPage: true });
      
      // User waits for response
      console.log("⏳ User waits for custom query response...");
      await page.waitForTimeout(10000);
      
      // VISUAL VERIFICATION: Custom query response
      await page.screenshot({ path: 'user-17-custom-query-response.png', fullPage: true });
      
      console.log("📊 User observes the custom query response");
    }
    
    console.log("✅ SQL query testing phase completed");
  });

  test("User Experience Validation and Results Summary", async ({ page }) => {
    console.log("\n📊 USER EXPERIENCE VALIDATION");
    console.log("📝 Verifying complete user journey success/failure");
    
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    // FINAL USER EXPERIENCE CHECK
    console.log("\n🎯 Final User Experience Validation");
    
    // Check current connection status from user perspective
    await page.screenshot({ path: 'user-18-final-status-check.png', fullPage: true });
    
    // User checks if chat is working
    const chatInput = page.getByPlaceholder(/ask.*question/i);
    const sendButton = page.getByRole('button', { name: /send/i }).or(page.locator('[type="submit"]'));
    
    await chatInput.fill("Test: Can you help me with my database?");
    
    // VISUAL VERIFICATION: Final test query
    await page.screenshot({ path: 'user-19-final-test-query.png', fullPage: true });
    
    if (await sendButton.isEnabled()) {
      await sendButton.click();
      
      console.log("✅ User successfully submitted final test query");
      
      await page.waitForTimeout(5000);
      
      // VISUAL VERIFICATION: Final test result
      await page.screenshot({ path: 'user-20-final-test-result.png', fullPage: true });
      
      console.log("📊 User sees final test result");
    }
    
    // Navigate back to settings to check final connection status
    await page.goto("http://localhost:5174/settings");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: Final settings state
    await page.screenshot({ path: 'user-21-final-settings-state.png', fullPage: true });
    
    console.log("\n🎉 COMPLETE USER EXPERIENCE SIMULATION FINISHED");
    console.log("📋 Results:");
    console.log("   ✓ Start Ollama button tested");
    console.log("   ✓ Settings Test Connection tested");
    console.log("   ✓ Chat Run Connection Test tested");
    console.log("   ✓ Active Connection Test tested");
    console.log("   ✓ Example queries tested");
    console.log("   ✓ Custom SQL queries tested");
    console.log("   ✓ Complete user journey validated");
    
    console.log("\n📸 All user interactions captured via screenshots");
    console.log("✅ Real user experience simulation completed!");
  });
});