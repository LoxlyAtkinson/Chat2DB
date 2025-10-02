const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  console.log('Starting LLM answer capture test...');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Step 1: Check backend health
    console.log('Step 1: Checking backend health...');
    const healthResponse = await fetch('http://localhost:5175/api/health');
    const healthData = await healthResponse.json();
    console.log('Backend health:', healthData);

    // Step 2: Navigate to frontend
    console.log('Step 2: Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Step 3: Go to Settings to verify connection
    console.log('Step 3: Checking Settings...');
    const settingsLink = page.locator('a[href="/settings"]');
    if (await settingsLink.count() > 0) {
      await settingsLink.click();
      await page.waitForTimeout(2000);

      // Check if data source is configured
      console.log('Verifying data source configuration...');
      const dataSourceInput = page.locator('input[value*="demo.db"], input[value*=".db"]');
      if (await dataSourceInput.count() > 0) {
        console.log('Data source is configured');
      } else {
        console.log('Warning: Data source might not be configured');
      }
    }

    // Step 4: Navigate to Chat
    console.log('Step 4: Navigating to Chat interface...');
    await page.goto('http://localhost:5173/chat', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Step 5: Ask a database question
    console.log('Step 5: Asking database question...');
    const question = 'Show me all the tables in my database';

    // Find the chat input - it's an input[type="text"] with placeholder about database
    const chatInput = page.locator('input[type="text"][placeholder*="database"]');
    await chatInput.waitFor({ state: 'visible', timeout: 10000 });

    await chatInput.click();
    await page.waitForTimeout(500);
    await chatInput.fill(question);
    await page.waitForTimeout(1000);

    // Press Enter to send
    await chatInput.press('Enter');
    console.log('Question sent:', question);

    // Step 6: Wait for LLM response
    console.log('Step 6: Waiting for LLM response...');
    await page.waitForTimeout(3000); // Initial wait

    // Wait for response to appear (look for bot/assistant article elements)
    let retries = 0;
    const maxRetries = 60; // 60 seconds max for LLM response
    while (retries < maxRetries) {
      const articles = await page.locator('article').count();
      if (articles >= 2) { // User message + assistant response
        console.log('Response detected!');
        break;
      }
      await page.waitForTimeout(1000);
      retries++;
      if (retries % 5 === 0) {
        console.log(`Still waiting... (${retries}s)`);
      }
    }

    // Wait for "Processing..." indicator to disappear (means LLM finished responding)
    console.log('Waiting for response to complete...');
    await page.waitForSelector('button:has-text("Processing")', { state: 'hidden', timeout: 60000 }).catch(() => {
      console.log('Processing button not found or already hidden');
    });

    // Extra wait to ensure response is fully rendered
    await page.waitForTimeout(5000);

    // Step 7: Capture screenshot
    console.log('Step 7: Capturing screenshot...');
    const screenshotDir = path.join(__dirname, 'test-screenshots');
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }

    const screenshotPath = path.join(screenshotDir, 'llm-answer-proof.png');
    await page.screenshot({
      path: screenshotPath,
      fullPage: true
    });
    console.log('Screenshot saved to:', screenshotPath);

    // Step 8: Extract the answer
    console.log('Step 8: Extracting answer...');
    const articles = await page.locator('article').all();
    console.log(`Found ${articles.length} messages`);

    let answer = 'Unable to extract answer';
    if (articles.length >= 2) {
      // Get the last article (assistant's response)
      const lastArticle = articles[articles.length - 1];
      // Try to get the actual response text (not the header)
      const responseText = await lastArticle.locator('p').first().textContent().catch(() => '');
      answer = responseText || await lastArticle.textContent();
    }

    console.log('\n=== TEST RESULTS ===');
    console.log('Question:', question);
    console.log('Answer:', answer);
    console.log('Screenshot Path:', screenshotPath);
    console.log('====================\n');

    // Return results
    const results = {
      question,
      answer,
      screenshotPath,
      success: true
    };

    fs.writeFileSync(
      path.join(__dirname, 'llm-answer-results.json'),
      JSON.stringify(results, null, 2)
    );

  } catch (error) {
    console.error('Error during test:', error);

    // Capture error screenshot
    const errorScreenshotPath = path.join(__dirname, 'test-screenshots', 'error-capture.png');
    await page.screenshot({ path: errorScreenshotPath, fullPage: true });
    console.log('Error screenshot saved to:', errorScreenshotPath);

    throw error;
  } finally {
    await browser.close();
  }
})();