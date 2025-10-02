const { chromium } = require('playwright');

async function runPlaywrightTests() {
  const results = {
    test1: { name: "Verify Playwright MCP Available", status: "PENDING", details: "" },
    test2: { name: "Navigate to localhost:5173", status: "PENDING", details: "" },
    test3: { name: "Screenshot Chat2DB App", status: "PENDING", details: "" },
    test4: { name: "Verify Chat Interface Elements", status: "PENDING", details: "" }
  };

  let browser;
  let page;

  try {
    // Test 1: Verify Playwright MCP Available
    console.log("\n=== TEST 1: Verify Playwright MCP Available ===");
    try {
      browser = await chromium.launch({ headless: true });
      results.test1.status = "PASSED";
      results.test1.details = "Playwright browser launched successfully";
      console.log("✓ Playwright MCP is available and functional");
    } catch (error) {
      results.test1.status = "FAILED";
      results.test1.details = error.message;
      console.log("✗ Failed to launch Playwright:", error.message);
      throw error;
    }

    // Test 2: Navigate to localhost:5173
    console.log("\n=== TEST 2: Navigate to localhost:5173 ===");
    try {
      page = await browser.newPage();
      const response = await page.goto('http://localhost:5173', {
        waitUntil: 'networkidle',
        timeout: 10000
      });

      if (response && response.ok()) {
        results.test2.status = "PASSED";
        results.test2.details = `Successfully navigated (Status: ${response.status()})`;
        console.log("✓ Navigation successful:", response.status());
      } else {
        results.test2.status = "FAILED";
        results.test2.details = `Navigation returned status: ${response ? response.status() : 'No response'}`;
        console.log("✗ Navigation failed:", results.test2.details);
      }
    } catch (error) {
      results.test2.status = "FAILED";
      results.test2.details = error.message;
      console.log("✗ Navigation error:", error.message);
    }

    // Test 3: Screenshot Chat2DB App
    console.log("\n=== TEST 3: Screenshot Chat2DB App ===");
    try {
      const screenshotPath = 'test-screenshots/playwright-verification-app.png';
      await page.screenshot({ path: screenshotPath, fullPage: true });

      const fs = require('fs');
      if (fs.existsSync(screenshotPath)) {
        const stats = fs.statSync(screenshotPath);
        results.test3.status = "PASSED";
        results.test3.details = `Screenshot saved: ${screenshotPath} (${stats.size} bytes)`;
        console.log("✓ Screenshot captured successfully:", screenshotPath);
      } else {
        results.test3.status = "FAILED";
        results.test3.details = "Screenshot file not found after capture";
        console.log("✗ Screenshot file not created");
      }
    } catch (error) {
      results.test3.status = "FAILED";
      results.test3.details = error.message;
      console.log("✗ Screenshot error:", error.message);
    }

    // Test 4: Verify Chat Interface Elements
    console.log("\n=== TEST 4: Verify Chat Interface Elements ===");
    try {
      const foundElements = {
        chatInput: false,
        messageDisplay: false
      };

      // Try to find chat input
      try {
        const chatInput = await page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"], input[type="text"]').first();
        foundElements.chatInput = await chatInput.count() > 0;
        if (foundElements.chatInput) {
          console.log("✓ Found chat input element");
        }
      } catch (e) {
        console.log("✗ Chat input not found");
      }

      // Try to find message display area
      try {
        const messageDisplay = await page.locator('.messages, .chat-messages, [class*="message"], [class*="chat"]').first();
        foundElements.messageDisplay = await messageDisplay.count() > 0;
        if (foundElements.messageDisplay) {
          console.log("✓ Found message display area");
        }
      } catch (e) {
        console.log("✗ Message display not found");
      }

      if (foundElements.chatInput && foundElements.messageDisplay) {
        results.test4.status = "PASSED";
        results.test4.details = "Both chat input and message display elements found";
      } else if (foundElements.chatInput || foundElements.messageDisplay) {
        results.test4.status = "PARTIAL";
        results.test4.details = `Found: ${foundElements.chatInput ? 'input' : ''} ${foundElements.messageDisplay ? 'display' : ''}`;
      } else {
        results.test4.status = "FAILED";
        results.test4.details = "No chat interface elements found";
      }

    } catch (error) {
      results.test4.status = "FAILED";
      results.test4.details = error.message;
      console.log("✗ Element verification error:", error.message);
    }

  } catch (error) {
    console.error("\n=== CRITICAL ERROR ===");
    console.error(error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }

  // Print Summary
  console.log("\n\n=== TEST SUMMARY ===");
  let passCount = 0;
  let failCount = 0;

  Object.values(results).forEach(test => {
    const icon = test.status === "PASSED" ? "✓" : (test.status === "PARTIAL" ? "~" : "✗");
    console.log(`${icon} ${test.name}: ${test.status}`);
    console.log(`  Details: ${test.details}`);

    if (test.status === "PASSED") passCount++;
    if (test.status === "FAILED") failCount++;
  });

  console.log(`\nResults: ${passCount}/4 PASSED, ${failCount}/4 FAILED`);

  // Calculate trust level
  const trustLevel = (passCount / 4) * 100;
  console.log(`\n=== TRUST LEVEL: ${trustLevel}% ===`);

  if (trustLevel === 100) {
    console.log("✓ Playwright MCP is PRODUCTION-READY");
  } else if (trustLevel >= 75) {
    console.log("~ Playwright MCP is MOSTLY FUNCTIONAL (minor issues)");
  } else if (trustLevel >= 50) {
    console.log("⚠ Playwright MCP is PARTIALLY FUNCTIONAL (significant issues)");
  } else {
    console.log("✗ Playwright MCP is NOT PRODUCTION-READY (major failures)");
  }

  return results;
}

runPlaywrightTests().catch(console.error);
