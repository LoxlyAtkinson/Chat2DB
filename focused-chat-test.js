const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Starting focused chat functionality test...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate directly to chat
    console.log('📡 Navigating to chat page...');
    await page.goto('http://localhost:3000/chat');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000); // Give it time to load

    console.log('📋 Current URL:', page.url());
    
    // Take a screenshot for debugging
    await page.screenshot({ path: 'chat-page.png' });
    console.log('📸 Screenshot saved as chat-page.png');

    // Look for any form elements
    console.log('\n🔍 Looking for all input elements...');
    const inputs = await page.locator('input, textarea').all();
    console.log(`Found ${inputs.length} input elements:`);
    
    for (let i = 0; i < inputs.length; i++) {
      const input = inputs[i];
      const type = await input.getAttribute('type');
      const placeholder = await input.getAttribute('placeholder');
      const name = await input.getAttribute('name');
      const id = await input.getAttribute('id');
      const classes = await input.getAttribute('class');
      console.log(`  ${i + 1}. Type: ${type} | Placeholder: "${placeholder}" | Name: ${name} | ID: ${id} | Classes: ${classes}`);
    }

    // Look for buttons
    console.log('\n🔘 Looking for all button elements...');
    const buttons = await page.locator('button').all();
    console.log(`Found ${buttons.length} button elements:`);
    
    for (let i = 0; i < buttons.length; i++) {
      const button = buttons[i];
      const text = await button.textContent();
      const type = await button.getAttribute('type');
      const classes = await button.getAttribute('class');
      const disabled = await button.isDisabled();
      console.log(`  ${i + 1}. Text: "${text}" | Type: ${type} | Classes: ${classes} | Disabled: ${disabled}`);
    }

    // Try to find and interact with chat input
    const possibleChatInputs = [
      'input[placeholder*="Ask"]',
      'input[placeholder*="question"]', 
      'input[placeholder*="message"]',
      'textarea[placeholder*="Ask"]',
      'textarea[placeholder*="question"]',
      'textarea[placeholder*="message"]',
      'input[type="text"]',
      'textarea'
    ];

    let chatInput = null;
    let sendButton = null;

    for (const selector of possibleChatInputs) {
      const element = await page.locator(selector).first();
      if (await element.count() > 0) {
        console.log(`\n✅ Found chat input with selector: ${selector}`);
        chatInput = element;
        break;
      }
    }

    // Look for send button
    const possibleSendButtons = [
      'button:has-text("Send")',
      'button[type="submit"]',
      'button:has-text("Submit")',
      'button:has-text("Ask")'
    ];

    for (const selector of possibleSendButtons) {
      const element = await page.locator(selector).first();
      if (await element.count() > 0) {
        console.log(`✅ Found send button with selector: ${selector}`);
        sendButton = element;
        break;
      }
    }

    if (chatInput && sendButton) {
      console.log('\n🎯 Found both chat input and send button! Testing SQL query...');
      
      const testQuery = 'Show me all tables in the database';
      console.log(`📝 Entering query: "${testQuery}"`);
      
      await chatInput.fill(testQuery);
      
      // Check if send button is enabled
      const isEnabled = await sendButton.isEnabled();
      console.log(`🔘 Send button enabled: ${isEnabled}`);
      
      if (isEnabled) {
        // Monitor network requests
        const responses = [];
        page.on('response', response => {
          if (response.url().includes('/api/')) {
            responses.push({
              url: response.url(),
              status: response.status(),
              method: response.request().method()
            });
            console.log(`📡 API Call: ${response.request().method()} ${response.url()} -> ${response.status()}`);
          }
        });

        console.log('🚀 Clicking send button...');
        await sendButton.click();

        // Monitor for response for 3 minutes
        console.log('⏳ Monitoring for response (3 minutes max)...');
        const startTime = Date.now();
        let responseFound = false;

        while (Date.now() - startTime < 180000 && !responseFound) {
          // Check for new messages in chat
          const messages = await page.locator('.message, .chat-message, article, [data-testid*="message"]').all();
          
          if (messages.length > 0) {
            console.log(`📨 Found ${messages.length} messages on page`);
            
            for (let i = 0; i < messages.length; i++) {
              const messageText = await messages[i].textContent();
              if (messageText.length > 50) {
                console.log(`💬 Message ${i + 1}: ${messageText.substring(0, 100)}...`);
                if (!messageText.includes(testQuery) && messageText.trim() !== '') {
                  responseFound = true;
                  console.log('✅ AI RESPONSE DETECTED!');
                  break;
                }
              }
            }
          }

          // Check for loading/processing indicators
          const loadingElements = await page.locator('.loading, .spinner, [data-testid="loading"], .processing').all();
          if (loadingElements.length > 0) {
            console.log('🔄 Processing indicator found');
          }

          await page.waitForTimeout(5000); // Check every 5 seconds
          const elapsed = Math.floor((Date.now() - startTime) / 1000);
          console.log(`⏱️  Elapsed: ${elapsed}s`);
        }

        if (responseFound) {
          console.log('🎉 SUCCESS: Chat is working and AI is responding!');
        } else {
          console.log('❌ TIMEOUT: No AI response received within 3 minutes');
          console.log('📊 API Calls made:', responses);
        }

      } else {
        console.log('❌ Send button is disabled - cannot test');
      }

    } else {
      console.log('❌ Could not find both chat input and send button');
      if (!chatInput) console.log('   Missing: Chat input');
      if (!sendButton) console.log('   Missing: Send button');
    }

    console.log('\n🔍 Browser will remain open for manual inspection for 60 seconds...');
    await page.waitForTimeout(60000);

  } catch (error) {
    console.log('❌ Error during test:', error.message);
    console.log(error.stack);
  } finally {
    await browser.close();
  }

})();