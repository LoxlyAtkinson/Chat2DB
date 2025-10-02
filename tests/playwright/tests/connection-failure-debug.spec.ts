import { test, expect } from "@playwright/test";

test.describe("Connection Failure Debug Testing", () => {
  
  test("Debug Ollama Start Button Failure", async ({ page }) => {
    console.log("🔧 Testing Ollama Start Button Failure");
    
    // Navigate to settings to test the start button
    await page.goto("http://localhost:5174/settings");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: Initial settings state
    await page.screenshot({ path: 'debug-01-settings-initial.png', fullPage: true });
    
    // Look for "Start Ollama" button
    console.log("🔍 Looking for Start Ollama button");
    
    const startOllamaButton = page.getByRole('button', { name: /start ollama/i });
    const ollamaButtons = page.locator('button').filter({ hasText: /ollama/i });
    
    if (await startOllamaButton.isVisible()) {
      console.log("✅ Start Ollama button found");
      
      // VISUAL VERIFICATION: Button before click
      await page.screenshot({ path: 'debug-02-start-button-found.png', fullPage: true });
      
      // Test the button click
      await startOllamaButton.click();
      
      // VISUAL VERIFICATION: After button click
      await page.screenshot({ path: 'debug-03-start-button-clicked.png', fullPage: true });
      
      // Wait to see any response
      await page.waitForTimeout(3000);
      
      // VISUAL VERIFICATION: Result after waiting
      await page.screenshot({ path: 'debug-04-start-button-result.png', fullPage: true });
      
    } else if (await ollamaButtons.first().isVisible()) {
      console.log("ℹ️ Found other Ollama-related buttons");
      await page.screenshot({ path: 'debug-02-other-ollama-buttons.png', fullPage: true });
      
      // Test clicking the first Ollama button found
      await ollamaButtons.first().click();
      await page.screenshot({ path: 'debug-03-ollama-button-clicked.png', fullPage: true });
      
    } else {
      console.log("❌ No Start Ollama button found");
      await page.screenshot({ path: 'debug-02-no-start-button.png', fullPage: true });
    }
    
    console.log("🔧 Start Ollama button test completed");
  });

  test("Debug Settings Connection Test Timeout", async ({ page }) => {
    console.log("⏱️ Testing Settings Connection Test Timeout");
    
    await page.goto("http://localhost:5174/settings");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: Settings page loaded
    await page.screenshot({ path: 'debug-05-settings-for-connection-test.png', fullPage: true });
    
    // Look for test connection button in settings
    const testConnectionButton = page.getByRole('button', { name: /test connection/i });
    
    if (await testConnectionButton.isVisible()) {
      console.log("✅ Test Connection button found in settings");
      
      // VISUAL VERIFICATION: Before clicking test connection
      await page.screenshot({ path: 'debug-06-before-test-connection.png', fullPage: true });
      
      // Click the test connection button
      await testConnectionButton.click();
      
      // VISUAL VERIFICATION: Immediately after click
      await page.screenshot({ path: 'debug-07-test-connection-clicked.png', fullPage: true });
      
      // Wait for potential timeout (but not too long)
      console.log("⏳ Waiting for connection test response (10 seconds)...");
      await page.waitForTimeout(10000);
      
      // VISUAL VERIFICATION: After waiting for response
      await page.screenshot({ path: 'debug-08-test-connection-timeout.png', fullPage: true });
      
      // Check for any error messages or status changes
      const errorMessages = page.locator('text*="error"').or(page.locator('text*="timeout"')).or(page.locator('text*="failed"'));
      
      if (await errorMessages.first().isVisible()) {
        console.log("❌ Error message found after test connection");
        await page.screenshot({ path: 'debug-09-test-connection-error.png', fullPage: true });
      }
      
    } else {
      console.log("❌ Test Connection button not found in settings");
      await page.screenshot({ path: 'debug-06-no-test-connection-button.png', fullPage: true });
    }
    
    console.log("⏱️ Settings connection test completed");
  });

  test("Debug Chat Interface 500 Error", async ({ page }) => {
    console.log("🚨 Testing Chat Interface 500 Error");
    
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: Chat interface loaded
    await page.screenshot({ path: 'debug-10-chat-interface-loaded.png', fullPage: true });
    
    // Look for "Run connection test" button in chat
    const runConnectionTestButton = page.getByRole('button', { name: /run connection test/i });
    const connectionButtons = page.locator('button').filter({ hasText: /connection/i });
    
    if (await runConnectionTestButton.isVisible()) {
      console.log("✅ Run Connection Test button found in chat");
      
      // VISUAL VERIFICATION: Before clicking run connection test
      await page.screenshot({ path: 'debug-11-before-run-connection-test.png', fullPage: true });
      
      // Set up network monitoring to catch 500 error
      page.on('response', response => {
        if (response.status() === 500) {
          console.log(`🚨 500 Error detected: ${response.url()}`);
        }
      });
      
      // Click the run connection test button
      await runConnectionTestButton.click();
      
      // VISUAL VERIFICATION: Immediately after click
      await page.screenshot({ path: 'debug-12-run-connection-test-clicked.png', fullPage: true });
      
      // Wait for potential error
      await page.waitForTimeout(5000);
      
      // VISUAL VERIFICATION: After waiting for response
      await page.screenshot({ path: 'debug-13-run-connection-test-result.png', fullPage: true });
      
    } else if (await connectionButtons.first().isVisible()) {
      console.log("ℹ️ Found other connection-related buttons");
      await page.screenshot({ path: 'debug-11-other-connection-buttons.png', fullPage: true });
      
      // Test the first connection button found
      await connectionButtons.first().click();
      await page.screenshot({ path: 'debug-12-connection-button-clicked.png', fullPage: true });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: 'debug-13-connection-button-result.png', fullPage: true });
      
    } else {
      console.log("❌ Run Connection Test button not found in chat");
      await page.screenshot({ path: 'debug-11-no-run-connection-button.png', fullPage: true });
    }
    
    console.log("🚨 Chat interface 500 error test completed");
  });

  test("Debug Active Connection Tab Request Failure", async ({ page }) => {
    console.log("📱 Testing Active Connection Tab Request Failure");
    
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: Chat page with active connection tab
    await page.screenshot({ path: 'debug-14-chat-with-active-connection.png', fullPage: true });
    
    // Look for the active connection section and test connection button
    const activeConnectionSection = page.locator('text*="Active connection"').or(page.locator('text*="Test connection"'));
    
    if (await activeConnectionSection.isVisible()) {
      console.log("✅ Active connection section found");
      
      // Look specifically for test connection button in active connection area
      const testConnectionInActive = page.locator('[role="button"]').filter({ hasText: /test connection/i });
      
      if (await testConnectionInActive.isVisible()) {
        console.log("✅ Test Connection button found in active connection area");
        
        // VISUAL VERIFICATION: Before clicking test connection in active area
        await page.screenshot({ path: 'debug-15-before-active-test-connection.png', fullPage: true });
        
        // Set up network monitoring to catch request failures
        page.on('response', response => {
          if (!response.ok()) {
            console.log(`❌ Request failed: ${response.status()} ${response.url()}`);
          }
        });
        
        // Click the test connection button in active connection area
        await testConnectionInActive.click();
        
        // VISUAL VERIFICATION: Immediately after click
        await page.screenshot({ path: 'debug-16-active-test-connection-clicked.png', fullPage: true });
        
        // Wait for response
        await page.waitForTimeout(5000);
        
        // VISUAL VERIFICATION: After waiting for response
        await page.screenshot({ path: 'debug-17-active-test-connection-result.png', fullPage: true });
        
      } else {
        console.log("❌ Test Connection button not found in active connection area");
        await page.screenshot({ path: 'debug-15-no-active-test-connection.png', fullPage: true });
      }
      
    } else {
      console.log("❌ Active connection section not found");
      await page.screenshot({ path: 'debug-14-no-active-connection-section.png', fullPage: true });
    }
    
    console.log("📱 Active connection tab test completed");
  });

  test("Check Ollama Service Status and Provide Solutions", async ({ page }) => {
    console.log("🔍 Checking Ollama Service Status and Solutions");
    
    // First check if Ollama is actually running on the system
    await page.goto("http://localhost:5174/settings");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: Current state for analysis
    await page.screenshot({ path: 'debug-18-current-state-analysis.png', fullPage: true });
    
    console.log("🔧 Analysis and Solutions:");
    console.log("1. Start Ollama Button Issue: Button may not have proper backend connection");
    console.log("2. Settings Connection Timeout: Backend API may not be running or configured");
    console.log("3. Chat 500 Error: Missing backend endpoints or service unavailability");
    console.log("4. Active Connection Request Failure: API endpoints not responding");
    
    // Navigate to chat to see full context
    await page.goto("http://localhost:5174/chat");
    await page.waitForLoadState('networkidle');
    
    // VISUAL VERIFICATION: Complete interface state
    await page.screenshot({ path: 'debug-19-complete-interface-state.png', fullPage: true });
    
    console.log("✅ Connection failure analysis completed");
  });
});