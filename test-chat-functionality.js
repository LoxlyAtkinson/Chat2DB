const { chromium } = require('playwright');

(async () => {
  console.log('Starting comprehensive chat functionality test...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Listen for console errors and network requests
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('❌ Console Error:', msg.text());
      } else if (msg.type() === 'log') {
        console.log('📝 Console Log:', msg.text());
      }
    });
    
    page.on('requestfailed', request => {
      console.log('🚫 Request Failed:', request.url(), request.failure().errorText);
    });

    page.on('response', response => {
      if (response.status() >= 400) {
        console.log(`⚠️ HTTP ${response.status()}: ${response.url()}`);
      }
    });

    // Navigate to the React app
    console.log('🌐 Navigating to http://localhost:5174...');
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Check if we're on chat page or need to navigate
    console.log('🔍 Looking for chat interface...');
    let chatInput = page.locator('input[placeholder*="message"], textarea[placeholder*="message"], input[placeholder*="chat"], textarea[placeholder*="chat"]');
    
    if (await chatInput.count() === 0) {
      // Try to navigate to chat page
      console.log('🔍 Looking for Chat navigation...');
      const chatLink = page.locator('a[href*="chat"], button:has-text("Chat"), nav a:has-text("Chat")');
      
      if (await chatLink.count() > 0) {
        console.log('📍 Found Chat link, clicking...');
        await chatLink.first().click();
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1000);
      }
    }

    // Look for chat input again
    chatInput = page.locator('input[placeholder*="message"], textarea[placeholder*="message"], input[placeholder*="chat"], textarea[placeholder*="chat"], input[type="text"]');
    
    if (await chatInput.count() === 0) {
      console.log('🔍 Trying to find any text input...');
      chatInput = page.locator('input, textarea').first();
    }

    if (await chatInput.count() > 0) {
      console.log('✅ Found chat input field');
      
      // Test 1: Simple greeting
      console.log('💬 Test 1: Sending simple greeting...');
      await chatInput.fill('Hello, can you help me?');
      
      // Look for send button
      const sendButton = page.locator('button:has-text("Send"), button[type="submit"], button:has(svg)');
      if (await sendButton.count() > 0) {
        console.log('📤 Found send button, clicking...');
        await sendButton.first().click();
      } else {
        console.log('⌨️ No send button found, trying Enter key...');
        await chatInput.press('Enter');
      }
      
      await page.waitForTimeout(3000);
      
      // Check for response
      console.log('🔍 Looking for chat response...');
      const chatMessages = page.locator('.message, .chat-message, [role="log"], .response, .reply');
      if (await chatMessages.count() > 0) {
        const messageCount = await chatMessages.count();
        console.log(`✅ Found ${messageCount} chat message(s)`);
        
        // Get the latest message text
        const latestMessage = await chatMessages.last().textContent();
        console.log(`📝 Latest message: "${latestMessage?.substring(0, 100)}..."`);
      } else {
        console.log('❌ No chat responses found');
      }

      // Test 2: Database-related query
      console.log('💬 Test 2: Sending database query...');
      await page.waitForTimeout(1000);
      await chatInput.fill('Show me all tables in the database');
      
      if (await sendButton.count() > 0) {
        await sendButton.first().click();
      } else {
        await chatInput.press('Enter');
      }
      
      await page.waitForTimeout(5000); // Give more time for database operations
      
      // Check for SQL or database response
      console.log('🔍 Looking for database response...');
      const dbResponse = page.locator('text=SELECT, text=TABLE, text=SQL, text=database, text=error, text=connection');
      if (await dbResponse.count() > 0) {
        const dbText = await dbResponse.first().textContent();
        console.log(`🗃️ Database response found: "${dbText?.substring(0, 100)}..."`);
      } else {
        console.log('❌ No database-specific response found');
      }

      // Test 3: Check for connection string requirement
      console.log('💬 Test 3: Testing without database connection...');
      await page.waitForTimeout(1000);
      await chatInput.fill('What tables are available?');
      
      if (await sendButton.count() > 0) {
        await sendButton.first().click();
      } else {
        await chatInput.press('Enter');
      }
      
      await page.waitForTimeout(3000);
      
      // Look for error about connection string
      const connectionError = page.locator('text=connection, text=database, text=connect, text=error');
      if (await connectionError.count() > 0) {
        const errorText = await connectionError.first().textContent();
        console.log(`⚠️ Connection-related message: "${errorText?.substring(0, 100)}..."`);
      }

    } else {
      console.log('❌ No chat input found on the page');
      console.log('📍 Current URL:', page.url());
      console.log('📍 Page title:', await page.title());
      
      // Take screenshot for debugging
      await page.screenshot({ path: 'chat-page-debug.png' });
      console.log('📸 Debug screenshot saved as chat-page-debug.png');
    }

    // Take final screenshot
    await page.screenshot({ path: 'chat-test-final.png' });
    console.log('📸 Final screenshot saved as chat-test-final.png');

    // Check for any error states
    const errorElements = page.locator('.error, .text-red-400, .text-red-500, [class*="error"]');
    if (await errorElements.count() > 0) {
      console.log('⚠️ Found error elements on page:');
      for (let i = 0; i < await errorElements.count(); i++) {
        const errorText = await errorElements.nth(i).textContent();
        console.log(`   - ${errorText}`);
      }
    }

    console.log('✅ Chat functionality test completed');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'chat-test-error.png' });
  } finally {
    await browser.close();
  }
})();