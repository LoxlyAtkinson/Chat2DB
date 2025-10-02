const { chromium } = require('playwright');

(async () => {
  console.log('Starting Ollama button test...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to the React app
    console.log('Navigating to http://localhost:5174...');
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');

    // Look for Settings navigation
    console.log('Looking for Settings navigation...');
    const settingsLink = page.locator('a[href*="settings"], button:has-text("Settings"), nav a:has-text("Settings")');
    
    if (await settingsLink.count() > 0) {
      console.log('Found Settings link, clicking...');
      await settingsLink.first().click();
      await page.waitForLoadState('networkidle');
    } else {
      console.log('No Settings link found, checking current page for Ollama settings...');
    }

    // Listen for console errors and network requests
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('Browser Console Error:', msg.text());
      }
    });
    
    page.on('requestfailed', request => {
      console.log('Network Request Failed:', request.url(), request.failure().errorText);
    });

    // Wait for Ollama provider tab to be selected (it's already selected by default)
    await page.waitForTimeout(1000);
    
    // Look for Ollama configuration section
    console.log('Looking for Ollama elements...');
    
    // Check if Ollama tab is selected (use more specific selector)
    const ollamaTab = page.locator('button:has-text("Ollama"):not(:has-text("Start"))');
    if (await ollamaTab.count() > 0) {
      console.log('Found Ollama tab, ensuring it\'s selected...');
      await ollamaTab.first().click();
      await page.waitForTimeout(500);
    }
    
    // Look for Test Connection button specifically
    const testButton = page.locator('button:has-text("Test Connection")');
    if (await testButton.count() > 0) {
      console.log('Found Test Connection button, clicking...');
      await testButton.click();
      await page.waitForTimeout(3000);
      
      // Check for connection status change
      const statusText = page.locator('text=Connected, text=Disconnected, text=Checking');
      if (await statusText.count() > 0) {
        const status = await statusText.first().textContent();
        console.log(`Connection status after test: ${status}`);
      }
    } else {
      console.log('Test Connection button not found');
    }
    
    // Look for Start Ollama button specifically
    const startButton = page.locator('button:has-text("Start Ollama")');
    if (await startButton.count() > 0) {
      console.log('Found Start Ollama button, clicking...');
      await startButton.click();
      await page.waitForTimeout(5000); // Give more time for the start process
      
      // Check for any error messages or status changes
      const statusAfterStart = page.locator('text=Connected, text=Disconnected, text=Starting, text=Error');
      if (await statusAfterStart.count() > 0) {
        const status = await statusAfterStart.first().textContent();
        console.log(`Status after clicking Start: ${status}`);
      }
      
      // Look for any error messages
      const errorMsg = page.locator('.text-red-400, text=Failed, text=Error');
      if (await errorMsg.count() > 0) {
        const error = await errorMsg.first().textContent();
        console.log(`Error found: ${error}`);
      }
    } else {
      console.log('Start Ollama button not found - checking current status...');
      
      // Check current connection status
      const currentStatus = page.locator('text=Connected, text=Disconnected');
      if (await currentStatus.count() > 0) {
        const status = await currentStatus.first().textContent();
        console.log(`Current connection status: ${status}`);
      }
    }
    
    // Take final screenshot
    await page.screenshot({ path: 'debug-after-test.png' });
    console.log('Final screenshot saved as debug-after-test.png');

    console.log('Test completed');
    
  } catch (error) {
    console.error('Test failed:', error);
    await page.screenshot({ path: 'error-screenshot.png' });
  } finally {
    await browser.close();
  }
})();