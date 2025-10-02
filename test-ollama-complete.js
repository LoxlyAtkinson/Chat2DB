const { chromium } = require('playwright');

async function stopOllamaFirst() {
  console.log('🔄 Stopping Ollama to test Start button...');
  try {
    const response = await fetch('http://localhost:5000/api/ollama/stop', { method: 'POST' });
    const data = await response.json();
    console.log(`✅ Ollama stopped: ${data.message}`);
    return true;
  } catch (error) {
    console.log(`❌ Failed to stop Ollama: ${error.message}`);
    return false;
  }
}

async function testCompleteOllamaWorkflow() {
  // Stop Ollama first
  await stopOllamaFirst();
  await new Promise(resolve => setTimeout(resolve, 3000)); // Wait for stop to complete
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('🔍 Testing Complete Ollama Start Button Workflow');
    console.log('===================================================');
    
    // Navigate to the application
    console.log('1. Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
    
    // Navigate to Settings page
    console.log('2. Navigating to Settings...');
    const settingsLink = page.locator('text=Settings').or(page.locator('[href*="settings"]'));
    
    if (await settingsLink.count() > 0) {
      await settingsLink.first().click();
    } else {
      await page.goto('http://localhost:5173/settings');
    }
    
    await page.waitForTimeout(2000);
    
    // Select Ollama provider
    console.log('3. Selecting Ollama provider...');
    const ollamaProviderButton = page.locator('button').filter({ hasText: /^Ollama$/ });
    if (await ollamaProviderButton.count() > 0) {
      await ollamaProviderButton.first().click();
      await page.waitForTimeout(1000);
    }
    
    // Test connection to verify disconnected state
    console.log('4. Testing connection to verify disconnected state...');
    const testConnectionButton = page.locator('button:has-text("Test Connection")');
    if (await testConnectionButton.count() > 0) {
      await testConnectionButton.click();
      await page.waitForTimeout(3000);
    }
    
    await page.screenshot({ path: 'ollama-complete-test-disconnected.png' });
    console.log('📸 Screenshot saved: ollama-complete-test-disconnected.png');
    
    // Now look for Start Ollama button
    console.log('5. Looking for Start Ollama button...');
    const startOllamaButton = page.locator('button').filter({ hasText: /Start Ollama/ });
    
    if (await startOllamaButton.count() > 0) {
      console.log('✅ Start Ollama button found!');
      
      const isEnabled = await startOllamaButton.isEnabled();
      console.log(`   Button enabled: ${isEnabled}`);
      
      if (isEnabled) {
        console.log('6. Clicking Start Ollama button...');
        
        // Set up network monitoring
        let requestCaptured = false;
        let responseCaptured = false;
        
        page.on('request', request => {
          if (request.url().includes('/api/ollama/start') && request.method() === 'POST') {
            console.log(`   📡 API Request: ${request.method()} ${request.url()}`);
            requestCaptured = true;
          }
        });
        
        page.on('response', async response => {
          if (response.url().includes('/api/ollama/start')) {
            console.log(`   📡 API Response: ${response.status()} ${response.statusText()}`);
            try {
              const responseBody = await response.json();
              console.log(`   📡 Response Body: ${JSON.stringify(responseBody)}`);
              responseCaptured = true;
            } catch (error) {
              console.log(`   📡 Response parsing error: ${error.message}`);
            }
          }
        });
        
        // Click the button
        await startOllamaButton.click();
        console.log('✅ Clicked Start Ollama button');
        
        // Wait for network activity
        await page.waitForTimeout(5000);
        
        console.log(`   Network Request Captured: ${requestCaptured}`);
        console.log(`   Network Response Captured: ${responseCaptured}`);
        
        // Take screenshot after clicking
        await page.screenshot({ path: 'ollama-complete-test-after-start.png' });
        console.log('📸 Screenshot saved: ollama-complete-test-after-start.png');
        
        // Test connection again to verify it started
        console.log('7. Testing connection again...');
        const testConnectionButton2 = page.locator('button:has-text("Test Connection")');
        if (await testConnectionButton2.count() > 0) {
          await testConnectionButton2.click();
          await page.waitForTimeout(3000);
        }
        
        // Check if Start button disappeared
        const startButtonAfter = page.locator('button').filter({ hasText: /Start Ollama/ });
        const startButtonCount = await startButtonAfter.count();
        console.log(`   Start button count after restart: ${startButtonCount}`);
        
        // Look for status messages
        const connectedStatus = page.locator('text=Connected').or(page.locator('text=connected'));
        const disconnectedStatus = page.locator('text=Disconnected').or(page.locator('text=disconnected'));
        
        if (await connectedStatus.count() > 0) {
          console.log('✅ Ollama shows as connected after start');
        } else if (await disconnectedStatus.count() > 0) {
          console.log('❌ Ollama still shows as disconnected');
        }
        
      } else {
        console.log('❌ Start Ollama button is disabled');
      }
    } else {
      console.log('❌ Start Ollama button not found');
    }
    
    // Take final screenshot
    await page.screenshot({ path: 'ollama-complete-test-final.png' });
    console.log('📸 Screenshot saved: ollama-complete-test-final.png');
    
    // Verify API endpoint status
    console.log('8. Verifying final API status...');
    const finalStatusResponse = await page.request.get('http://localhost:5000/api/ollama/status');
    if (finalStatusResponse.ok()) {
      const statusData = await finalStatusResponse.json();
      console.log(`   Final Status: ${JSON.stringify(statusData)}`);
    }
    
    console.log('===================================================');
    console.log('🏁 Complete workflow test finished!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'ollama-complete-test-error.png' });
    console.log('📸 Error screenshot saved: ollama-complete-test-error.png');
  } finally {
    await browser.close();
  }
}

testCompleteOllamaWorkflow();