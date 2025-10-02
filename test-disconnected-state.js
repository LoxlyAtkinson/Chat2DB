const { chromium } = require('playwright');

(async () => {
  console.log('Testing Start Ollama button when disconnected...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:5174/settings');
    await page.waitForLoadState('networkidle');

    // Listen for console errors and network requests
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('Console Error:', msg.text());
      }
    });
    
    page.on('requestfailed', request => {
      console.log('Request Failed:', request.url(), request.failure().errorText);
    });

    // Change the base URL to something that will fail to simulate disconnected state
    console.log('Changing base URL to force disconnected state...');
    const baseUrlInput = page.locator('input[value="http://localhost:11434"]');
    await baseUrlInput.fill('http://localhost:99999'); // Invalid port
    await page.waitForTimeout(500);
    
    // Now test connection to get disconnected state
    console.log('Testing connection with invalid URL...');
    const testButton = page.locator('button:has-text("Test Connection")');
    await testButton.click();
    await page.waitForTimeout(3000);
    
    // Check for disconnected status
    const disconnectedStatus = page.locator('text=Disconnected');
    if (await disconnectedStatus.count() > 0) {
      console.log('Successfully set to disconnected state');
      
      // Now look for Start Ollama button
      const startButton = page.locator('button:has-text("Start Ollama")');
      if (await startButton.count() > 0) {
        console.log('Start Ollama button found! Clicking...');
        await startButton.click();
        await page.waitForTimeout(5000);
        
        // Check what happens after clicking
        const statusAfter = page.locator('text=Starting, text=Error, text=Failed');
        if (await statusAfter.count() > 0) {
          const status = await statusAfter.first().textContent();
          console.log(`Status after Start button click: ${status}`);
        }
      } else {
        console.log('Start Ollama button not found even in disconnected state');
      }
    } else {
      console.log('Failed to set disconnected state');
    }
    
    await page.screenshot({ path: 'test-start-button.png' });
    console.log('Screenshot saved');
    
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await browser.close();
  }
})();