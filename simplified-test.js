const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const FRONTEND_URL = 'http://localhost:5174';
const DB_PATH = 'C:\\Users\\loxly\\Desktop\\Projects\\Loxly - Personal Projects\\Chat2DB\\test-data\\ECommerceTest.db';
const SCREENSHOT_DIR = 'C:\\Users\\loxly\\Desktop\\Projects\\Loxly - Personal Projects\\Chat2DB\\test-screenshots-final';
const EXPECTED_TABLES = ['Categories', 'OrderItems', 'Orders', 'Products', 'Users'];
const MODELS = ['sqlcoder:latest', 'codellama:13b', 'qwen2.5:7b'];

// Ensure screenshot directory exists
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runSimplifiedTest() {
  console.log('🚀 Starting Simplified Final Chat2DB Testing...\n');
  console.log('This test validates UI functionality and documents findings.\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 300
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  const results = {
    steps: [],
    screenshots: [],
    findings: [],
    success: [],
    failures: []
  };

  try {
    // ============================================================
    // TEST 1: Chat Page Load
    // ============================================================
    console.log('📍 Test 1: Loading chat page...');
    await page.goto(`${FRONTEND_URL}/chat`);
    await page.waitForLoadState('networkidle');
    await sleep(2000);

    const screenshot1 = '01-chat-page-loaded.png';
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, screenshot1),
      fullPage: true
    });

    results.screenshots.push(screenshot1);
    results.success.push('Chat page loaded successfully');
    console.log('✅ Chat page loaded\n');

    // ============================================================
    // TEST 2: SQLite Database Configuration
    // ============================================================
    console.log('📍 Test 2: Configuring SQLite database connection...');

    // Check if SQLite option is available
    const providerSelect = await page.locator('select#provider-select');
    const options = await providerSelect.locator('option').allTextContents();
    const hasSQLite = options.some(opt => opt.includes('SQLite'));

    if (hasSQLite) {
      results.success.push('SQLite option available in provider dropdown');
      console.log('  ✅ SQLite option found in dropdown');
    } else {
      results.failures.push('SQLite option not found in provider dropdown');
      console.log('  ❌ SQLite option not found');
    }

    // Select SQLite
    await providerSelect.selectOption('SQLite');
    console.log('  - Selected SQLite database type');
    await sleep(1000);

    // Fill connection string
    const connectionString = `Data Source=${DB_PATH};`;
    const connectionTextarea = await page.locator('textarea#connection-string');
    await connectionTextarea.fill(connectionString);
    console.log(`  - Filled connection string: ${connectionString}`);
    await sleep(500);

    // Test connection
    const testBtn = await page.locator('button:has-text("Test connection")');
    await testBtn.click();
    console.log('  - Clicked Test Connection button');
    await sleep(3000);

    const screenshot2 = '02-database-configured-and-tested.png';
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, screenshot2),
      fullPage: true
    });
    results.screenshots.push(screenshot2);

    // Check for status message
    const pageText = await page.locator('body').textContent();
    if (pageText.includes('Connection successful') || pageText.includes('successful')) {
      results.success.push('Database connection test succeeded');
      console.log('  ✅ Connection test successful');
    } else if (pageText.includes('failed') || pageText.includes('error')) {
      results.findings.push('Database connection test showed error/failure message');
      console.log('  ⚠️ Connection test showed failure message');
    } else {
      results.findings.push('Connection test status unclear from page text');
      console.log('  ⚠️ Connection status unclear');
    }

    console.log('✅ Database configuration test completed\n');

    // ============================================================
    // TEST 3: Chat Query Execution
    // ============================================================
    console.log('📍 Test 3: Executing chat query...');

    const chatInput = await page.locator('input[type="text"][placeholder*="Ask"]');
    await chatInput.fill('show me all the tables in my database');
    console.log('  - Filled query: "show me all the tables in my database"');
    await sleep(500);

    const sendButton = await page.locator('button:has-text("Send")');
    await sendButton.click();
    console.log('  - Clicked Send button');
    console.log('  - Waiting for AI response (up to 60 seconds)...');

    // Wait for response or error
    await sleep(5000);

    let responseDetected = false;
    let attempts = 0;
    const maxAttempts = 12; // 60 seconds total

    while (!responseDetected && attempts < maxAttempts) {
      const currentText = await page.locator('body').textContent();

      // Check if response appeared
      if (currentText.includes('ASSISTANT') ||
          currentText.includes('SQL') ||
          currentText.toLowerCase().includes('tables') ||
          currentText.includes('error') ||
          currentText.includes('Error')) {
        responseDetected = true;
        break;
      }

      await sleep(5000);
      attempts++;
      if (attempts % 3 === 0) {
        console.log(`  - Still waiting... (${attempts * 5}s elapsed)`);
      }
    }

    await sleep(3000); // Extra time for rendering

    const screenshot3 = '03-query-execution-result.png';
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, screenshot3),
      fullPage: true
    });
    results.screenshots.push(screenshot3);

    // Analyze response
    const finalText = await page.locator('body').textContent();

    // Check for error messages
    if (finalText.includes('AI service issue') ||
        finalText.includes('AI Service Error') ||
        finalText.includes('service error')) {
      results.failures.push('AI service error displayed in chat');
      results.findings.push('Backend API may not be properly connected to Ollama');
      console.log('  ❌ AI service error detected');
    } else if (finalText.includes('ASSISTANT')) {
      results.success.push('AI response received');

      // Check which tables were mentioned
      const foundTables = EXPECTED_TABLES.filter(table =>
        finalText.toLowerCase().includes(table.toLowerCase())
      );

      if (foundTables.length === EXPECTED_TABLES.length) {
        results.success.push(`All ${EXPECTED_TABLES.length} tables mentioned in response`);
        console.log(`  ✅ All ${EXPECTED_TABLES.length} tables found: ${foundTables.join(', ')}`);
      } else if (foundTables.length > 0) {
        results.findings.push(`Only ${foundTables.length}/${EXPECTED_TABLES.length} tables found: ${foundTables.join(', ')}`);
        console.log(`  ⚠️ Partial match: ${foundTables.length}/${EXPECTED_TABLES.length} tables`);
      } else {
        results.failures.push('No expected tables found in AI response');
        console.log('  ❌ No expected tables found in response');
      }
    } else {
      results.findings.push('No clear AI response or error detected');
      console.log('  ⚠️ Response status unclear');
    }

    console.log('✅ Query execution test completed\n');

    // ============================================================
    // TEST 4: Settings Page Navigation
    // ============================================================
    console.log('📍 Test 4: Testing Settings page...');

    await page.goto(`${FRONTEND_URL}/settings`);
    await page.waitForLoadState('networkidle');
    await sleep(2000);

    const screenshot4 = '04-settings-page.png';
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, screenshot4),
      fullPage: true
    });
    results.screenshots.push(screenshot4);
    results.success.push('Settings page loaded successfully');
    console.log('  ✅ Settings page loaded');

    // Check for Ollama configuration section
    const settingsText = await page.locator('body').textContent();
    if (settingsText.includes('Ollama') || settingsText.includes('ollama')) {
      results.success.push('Ollama configuration section found in Settings');
      console.log('  ✅ Ollama configuration section found');
    } else {
      results.findings.push('Ollama configuration section not clearly visible');
      console.log('  ⚠️ Ollama section not clearly visible');
    }

    // Check for model selection
    const modelSelects = await page.locator('select').all();
    console.log(`  - Found ${modelSelects.length} select dropdowns`);

    if (modelSelects.length > 0) {
      results.success.push(`Found ${modelSelects.length} configuration dropdowns in Settings`);
    }

    console.log('✅ Settings page test completed\n');

    // ============================================================
    // TEST 5: Model Configuration Test
    // ============================================================
    console.log('📍 Test 5: Testing model configuration...');

    // Try to find and interact with model selector
    let modelConfigured = false;
    for (const model of MODELS) {
      console.log(`  - Looking for model: ${model}`);

      const bodyText = await page.locator('body').textContent();
      if (bodyText.includes(model)) {
        results.success.push(`Model ${model} found in UI`);
        console.log(`    ✅ Found ${model} in UI`);
        modelConfigured = true;
      } else {
        results.findings.push(`Model ${model} not visible in UI`);
        console.log(`    ⚠️ ${model} not visible`);
      }
    }

    const screenshot5 = '05-model-configuration.png';
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, screenshot5),
      fullPage: true
    });
    results.screenshots.push(screenshot5);

    if (modelConfigured) {
      results.success.push('At least one test model found in configuration');
    } else {
      results.findings.push('No test models found in UI');
    }

    console.log('✅ Model configuration test completed\n');

    // ============================================================
    // FINAL SUMMARY
    // ============================================================
    console.log('=' .repeat(70));
    console.log('🎉 SIMPLIFIED TESTING COMPLETED');
    console.log('=' .repeat(70));
    console.log(`\n📁 Screenshots saved to: ${SCREENSHOT_DIR}\n`);

    console.log(`📸 ${results.screenshots.length} Screenshots captured:`);
    results.screenshots.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));

    console.log(`\n✅ ${results.success.length} Successful Tests:`);
    results.success.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));

    if (results.findings.length > 0) {
      console.log(`\n⚠️ ${results.findings.length} Findings/Observations:`);
      results.findings.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
    }

    if (results.failures.length > 0) {
      console.log(`\n❌ ${results.failures.length} Failed Tests:`);
      results.failures.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
    }

    console.log('\n' + '='.repeat(70));
    console.log('\n📋 RECOMMENDATIONS:');
    console.log('  1. Review screenshots to verify visual appearance');
    console.log('  2. Check backend API logs for AI service connection issues');
    console.log('  3. Verify Ollama is accessible from backend (not just localhost)');
    console.log('  4. Test with different models if primary model fails');
    console.log('  5. Check frontend-backend API endpoint configuration');
    console.log('\n' + '='.repeat(70));

    // Save results to JSON
    const resultsFile = path.join(SCREENSHOT_DIR, 'test-results.json');
    fs.writeFileSync(resultsFile, JSON.stringify(results, null, 2));
    console.log(`\n📄 Detailed results saved to: ${resultsFile}`);

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    results.failures.push(`Test suite error: ${error.message}`);

    const errorScreenshot = 'ERROR-screenshot.png';
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, errorScreenshot),
      fullPage: true
    });
    results.screenshots.push(errorScreenshot);
    console.log(`\n📸 Error screenshot saved: ${errorScreenshot}`);
  } finally {
    await browser.close();
    console.log('\n🏁 Browser closed. Testing session complete.');
  }
}

// Run the test
runSimplifiedTest().catch(console.error);