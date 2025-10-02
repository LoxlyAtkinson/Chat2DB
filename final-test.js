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

async function runFinalTest() {
  console.log('🚀 Starting Final Comprehensive Chat2DB Testing...\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  try {
    // ============================================================
    // STEP 1: Navigate to Chat Page
    // ============================================================
    console.log('📍 Step 1: Navigating to chat page...');
    await page.goto(`${FRONTEND_URL}/chat`);
    await page.waitForLoadState('networkidle');
    await sleep(2000);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '01-chat-page-loaded.png'),
      fullPage: true
    });
    console.log('✅ Chat page loaded\n');

    // ============================================================
    // STEP 2: Configure Database Connection
    // ============================================================
    console.log('📍 Step 2: Configuring SQLite database connection...');

    // Select SQLite from provider dropdown
    const providerSelect = await page.locator('select#provider-select');
    await providerSelect.selectOption('SQLite');
    console.log('  - Selected SQLite database type');
    await sleep(1000);

    // Fill connection string textarea
    const connectionString = `Data Source=${DB_PATH};`;
    const connectionTextarea = await page.locator('textarea#connection-string');
    await connectionTextarea.fill(connectionString);
    console.log(`  - Filled connection string: ${connectionString}`);
    await sleep(500);

    // Click Test Connection button
    const testBtn = await page.locator('button:has-text("Test connection")');
    await testBtn.click();
    console.log('  - Clicked Test Connection button');
    await sleep(3000); // Wait for connection test

    await sleep(1000);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '02-database-configured.png'),
      fullPage: true
    });
    console.log('✅ Database configuration completed\n');

    // ============================================================
    // STEP 3: Execute Query with Default Model
    // ============================================================
    console.log('📍 Step 3: Executing query "show me all the tables in my database"...');

    const chatInput = await page.locator('input[type="text"][placeholder*="Ask"]');
    await chatInput.fill('show me all the tables in my database');
    await sleep(500);

    // Find and click send button
    const sendButton = await page.locator('button:has-text("Send")');
    await sendButton.click();
    console.log('  - Query sent, waiting for AI response (up to 120 seconds)...');

    // Wait for response with extended timeout
    await sleep(5000); // Initial wait for processing to start

    // Look for response indicators
    let responseReceived = false;
    let attempts = 0;
    const maxAttempts = 24; // 120 seconds total (24 * 5 seconds)

    while (!responseReceived && attempts < maxAttempts) {
      const messages = await page.locator('.message, .response, [class*="message"], [class*="response"]').all();
      if (messages.length > 1) { // More than just the user's query
        console.log(`  - Response detected after ${(attempts + 1) * 5} seconds`);
        responseReceived = true;
        break;
      }
      await sleep(5000);
      attempts++;
      if (attempts % 4 === 0) {
        console.log(`  - Still waiting... (${attempts * 5}s elapsed)`);
      }
    }

    await sleep(3000); // Extra time for complete rendering

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '03-query-response-default-model.png'),
      fullPage: true
    });

    // Extract AI response text
    const responseText = await page.locator('body').textContent();
    console.log('  - Response received');

    // Check if all expected tables are mentioned
    const foundTables = EXPECTED_TABLES.filter(table =>
      responseText.toLowerCase().includes(table.toLowerCase())
    );

    console.log(`  - Found ${foundTables.length}/${EXPECTED_TABLES.length} expected tables: ${foundTables.join(', ')}`);
    console.log('✅ Query execution completed\n');

    // ============================================================
    // STEP 4: Test Ollama Connection in Settings
    // ============================================================
    console.log('📍 Step 4: Testing Ollama connection in Settings...');
    await page.goto(`${FRONTEND_URL}/settings`);
    await page.waitForLoadState('networkidle');
    await sleep(2000);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, '04-settings-page.png'),
      fullPage: true
    });

    // Find and click Test Connection button
    const testConnectionBtn = await page.locator('button:has-text("Test Connection"), button:has-text("Test"), button[type="button"]').first();
    if (await testConnectionBtn.count() > 0) {
      await testConnectionBtn.click();
      console.log('  - Test Connection button clicked');
      await sleep(3000);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, '05-connection-test-result.png'),
        fullPage: true
      });

      const statusText = await page.locator('body').textContent();
      if (statusText.toLowerCase().includes('connected') ||
          statusText.toLowerCase().includes('success')) {
        console.log('  - ✅ Connection status: CONNECTED');
      } else {
        console.log('  - ⚠️ Connection status unclear, see screenshot');
      }
    } else {
      console.log('  - ⚠️ Test Connection button not found');
    }
    console.log('✅ Connection test completed\n');

    // ============================================================
    // STEP 5-7: Test Each Model
    // ============================================================
    for (let i = 0; i < MODELS.length; i++) {
      const model = MODELS[i];
      console.log(`📍 Step ${5 + i}: Testing with ${model}...`);

      // Navigate to settings if not already there
      if (page.url() !== `${FRONTEND_URL}/settings`) {
        await page.goto(`${FRONTEND_URL}/settings`);
        await page.waitForLoadState('networkidle');
        await sleep(2000);
      }

      // Find model selector
      const modelSelect = await page.locator('select, [role="combobox"]').filter({ hasText: /model/i }).first();
      if (await modelSelect.count() === 0) {
        // Try finding by nearby label
        const allSelects = await page.locator('select').all();
        if (allSelects.length > 0) {
          await allSelects[0].selectOption({ label: model });
          console.log(`  - Selected model: ${model}`);
        } else {
          console.log(`  - ⚠️ Model selector not found, trying direct input`);
          const modelInput = await page.locator('input[name*="model"], input[id*="model"]').first();
          if (await modelInput.count() > 0) {
            await modelInput.fill(model);
            console.log(`  - Filled model input: ${model}`);
          }
        }
      } else {
        await modelSelect.selectOption({ label: model });
        console.log(`  - Selected model: ${model}`);
      }

      await sleep(1000);

      // Save settings
      const saveButton = await page.locator('button:has-text("Save"), button[type="submit"]').first();
      if (await saveButton.count() > 0) {
        await saveButton.click();
        console.log('  - Settings saved');
        await sleep(2000);
      }

      // Navigate back to chat
      await page.goto(`${FRONTEND_URL}/chat`);
      await page.waitForLoadState('networkidle');
      await sleep(2000);

      // Re-configure database if needed (some apps reset on navigation)
      const dbInputCheck = await page.locator('input[type="text"]').first();
      const currentValue = await dbInputCheck.inputValue();
      if (!currentValue.includes('ECommerceTest')) {
        console.log('  - Re-configuring database path...');
        const dbInputs = await page.locator('input[type="text"]').all();
        for (const input of dbInputs) {
          await input.fill(DB_PATH);
          break;
        }
        await sleep(1000);
      }

      // Make sure database is still configured
      await page.goto(`${FRONTEND_URL}/chat`);
      await page.waitForLoadState('networkidle');
      await sleep(2000);

      const providerSelectCheck = await page.locator('select#provider-select');
      const currentProvider = await providerSelectCheck.inputValue();
      if (currentProvider !== 'SQLite') {
        console.log('  - Re-configuring database...');
        await providerSelectCheck.selectOption('SQLite');
        await sleep(500);
        const connTextarea = await page.locator('textarea#connection-string');
        await connTextarea.fill(`Data Source=${DB_PATH};`);
        await sleep(500);
        const testBtnAgain = await page.locator('button:has-text("Test connection")');
        await testBtnAgain.click();
        await sleep(2000);
      }

      // Execute the same query
      const chatInput2 = await page.locator('input[type="text"][placeholder*="Ask"]');
      await chatInput2.fill('show me all the tables in my database');
      await sleep(500);

      const sendButton2 = await page.locator('button:has-text("Send")');
      await sendButton2.click();
      console.log(`  - Query sent with ${model}, waiting for response...`);

      // Wait for response
      await sleep(5000);
      responseReceived = false;
      attempts = 0;

      while (!responseReceived && attempts < maxAttempts) {
        const messages = await page.locator('.message, .response, [class*="message"]').all();
        if (messages.length > 1) {
          responseReceived = true;
          break;
        }
        await sleep(5000);
        attempts++;
        if (attempts % 4 === 0) {
          console.log(`  - Still waiting... (${attempts * 5}s elapsed)`);
        }
      }

      await sleep(3000);

      const screenshotName = `0${6 + i}-query-response-${model.replace(':', '-').replace('.', '-')}.png`;
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, screenshotName),
        fullPage: true
      });

      const responseText2 = await page.locator('body').textContent();
      const foundTables2 = EXPECTED_TABLES.filter(table =>
        responseText2.toLowerCase().includes(table.toLowerCase())
      );

      console.log(`  - Found ${foundTables2.length}/${EXPECTED_TABLES.length} tables: ${foundTables2.join(', ')}`);
      console.log(`✅ ${model} testing completed\n`);
    }

    // ============================================================
    // FINAL SUMMARY
    // ============================================================
    console.log('=' .repeat(60));
    console.log('🎉 FINAL COMPREHENSIVE TESTING COMPLETED');
    console.log('=' .repeat(60));
    console.log(`\n📁 All screenshots saved to: ${SCREENSHOT_DIR}`);
    console.log('\n📸 Screenshots captured:');
    console.log('  1. Chat page loaded');
    console.log('  2. Database configured');
    console.log('  3. Query response (default model)');
    console.log('  4. Settings page');
    console.log('  5. Connection test result');
    console.log('  6. Query response (sqlcoder:latest)');
    console.log('  7. Query response (codellama:13b)');
    console.log('  8. Query response (qwen2.5:7b)');
    console.log('\n✅ Expected tables: ' + EXPECTED_TABLES.join(', '));
    console.log('\n🔍 Review screenshots to verify:');
    console.log('  - All 5 tables appear in AI responses');
    console.log('  - Connection status shows "connected"');
    console.log('  - All 3 models successfully processed the query');
    console.log('\n' + '='.repeat(60));

  } catch (error) {
    console.error('❌ Test failed with error:', error);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'ERROR-screenshot.png'),
      fullPage: true
    });
  } finally {
    await browser.close();
    console.log('\n🏁 Browser closed. Testing session complete.');
  }
}

// Run the test
runFinalTest().catch(console.error);