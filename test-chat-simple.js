const { chromium } = require('playwright');

(async () => {
  console.log('🧪 Testing chat with simple message...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Monitor network requests
    page.on('response', response => {
      if (response.url().includes('/api/Chat')) {
        console.log(`📡 Chat API Response: ${response.status()} ${response.statusText()}`);
        if (response.status() >= 400) {
          response.text().then(body => {
            console.log(`📡 Response body: ${body}`);
          });
        }
      }
    });

    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`❌ Console Error: ${msg.text()}`);
      }
    });

    // Navigate to chat
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    
    // Go to chat page if not already there
    if (!page.url().includes('/chat')) {
      const chatLink = page.locator('a[href="/chat"]');
      if (await chatLink.count() > 0) {
        await chatLink.click();
        await page.waitForLoadState('networkidle');
      }
    }

    await page.waitForTimeout(2000);

    console.log('💬 Current page URL:', page.url());

    // Find chat input and send a very simple message
    const chatInput = page.locator('input[placeholder*="data"], textarea[placeholder*="data"]');
    
    if (await chatInput.count() > 0) {
      console.log('✅ Found chat input');
      
      // Send a simple message that shouldn't require database schema
      await chatInput.fill('Hello, just testing');
      
      const sendButton = page.locator('button:has-text("Send")');
      if (await sendButton.count() > 0) {
        console.log('📤 Clicking Send button...');
        await sendButton.click();
        
        console.log('⏳ Waiting for response...');
        
        // Wait for either success or error response
        try {
          await page.waitForSelector('text=Request failed, .message, .response, [role="log"]', { timeout: 15000 });
          
          // Check what we got
          const errorMsg = page.locator('text=Request failed');
          if (await errorMsg.count() > 0) {
            const errorText = await errorMsg.first().textContent();
            console.log(`❌ Error response: ${errorText}`);
            
            // Take screenshot of error
            await page.screenshot({ path: 'chat-error-response.png' });
          } else {
            const messages = page.locator('.message, .response');
            if (await messages.count() > 0) {
              console.log('✅ Got successful response!');
              const responseText = await messages.last().textContent();
              console.log(`📝 Response: "${responseText?.substring(0, 100)}..."`);
            }
          }
          
        } catch (waitError) {
          console.log('⏰ No response within 15 seconds');
          
          // Check if there's still a loading state
          const loading = page.locator('text=Sending, .spinner, .loading');
          if (await loading.count() > 0) {
            console.log('📡 Request still processing...');
          }
        }
      } else {
        console.log('❌ Send button not found');
      }
    } else {
      console.log('❌ Chat input not found');
    }

    await page.screenshot({ path: 'chat-simple-test-final.png', fullPage: true });
    console.log('📸 Final screenshot saved');

  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'chat-simple-test-error.png' });
  } finally {
    await browser.close();
  }
})();