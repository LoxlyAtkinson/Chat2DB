const { chromium } = require('playwright');

(async () => {
  console.log('Testing chat functionality with increased timeout...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Listen for console messages
    page.on('console', msg => {
      console.log(`🔊 ${msg.type()}: ${msg.text()}`);
    });
    
    page.on('requestfailed', request => {
      console.log('🚫 Request Failed:', request.url(), request.failure().errorText);
    });

    page.on('response', response => {
      if (response.url().includes('/api/Chat')) {
        console.log(`💬 Chat API Response: ${response.status()} ${response.statusText()}`);
      }
    });

    // Navigate to the chat page
    console.log('🌐 Navigating to chat...');
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    
    // Navigate to chat if needed
    const chatLink = page.locator('a[href*="chat"], button:has-text("Chat")');
    if (await chatLink.count() > 0) {
      await chatLink.first().click();
      await page.waitForLoadState('networkidle');
    }

    // Find chat input
    const chatInput = page.locator('input[type="text"], textarea').first();
    if (await chatInput.count() > 0) {
      console.log('💬 Sending test message...');
      
      // Send a simple message that should be quick
      await chatInput.fill('Hello, what can you help me with?');
      
      const sendButton = page.locator('button:has-text("Send"), button[type="submit"]');
      if (await sendButton.count() > 0) {
        await sendButton.first().click();
      } else {
        await chatInput.press('Enter');
      }
      
      console.log('⏳ Waiting for response (up to 3 minutes)...');
      
      // Wait for response with generous timeout
      try {
        await page.waitForSelector('text=Request failed, .chat-message, .message, .response', { timeout: 180000 });
        
        // Take screenshot after response
        await page.screenshot({ path: 'chat-response.png' });
        console.log('📸 Screenshot saved as chat-response.png');
        
        // Check for successful response
        const successResponse = page.locator('text=help, text=assist, text=can, .response:not(:has-text("Request failed"))');
        if (await successResponse.count() > 0) {
          console.log('✅ Chat response received successfully!');
          const responseText = await successResponse.first().textContent();
          console.log(`📝 Response preview: "${responseText?.substring(0, 100)}..."`);
        } else {
          console.log('❌ Chat response failed or empty');
        }
        
      } catch (waitError) {
        console.log('⏰ Timeout waiting for response');
        await page.screenshot({ path: 'chat-timeout.png' });
      }
      
    } else {
      console.log('❌ Chat input not found');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'chat-error.png' });
  } finally {
    await browser.close();
  }
})();