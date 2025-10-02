const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Testing on the correct React dev server port...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Try the new Vite dev server port
    console.log('📡 Navigating to React app on port 5177...');
    await page.goto('http://localhost:5177');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    console.log('📋 Current URL:', page.url());
    console.log('📋 Page title:', await page.title());

    // Take a screenshot
    await page.screenshot({ path: 'correct-port.png' });
    console.log('📸 Screenshot saved as correct-port.png');

    // Check if we can access the chat page
    if (page.url().includes('/login')) {
      console.log('🔄 Trying direct navigation to chat...');
      await page.goto('http://localhost:5177/chat');
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);
    }

    // Look for chat elements on current page
    console.log('\n🔍 Looking for chat interface elements...');
    
    // Look for navigation first
    const navElements = await page.locator('nav a, header a, [role="navigation"] a').all();
    console.log(`Found ${navElements.length} navigation elements:`);
    for (let i = 0; i < navElements.length; i++) {
      const text = await navElements[i].textContent();
      const href = await navElements[i].getAttribute('href');
      console.log(`  ${i + 1}. "${text}" -> "${href}"`);
    }

    // Look for input fields
    const inputElements = await page.locator('input, textarea').all();
    console.log(`\nFound ${inputElements.length} input elements:`);
    for (let i = 0; i < inputElements.length; i++) {
      const input = inputElements[i];
      const type = await input.getAttribute('type');
      const placeholder = await input.getAttribute('placeholder');
      const name = await input.getAttribute('name');
      console.log(`  ${i + 1}. Type: ${type} | Placeholder: "${placeholder}" | Name: ${name}`);
    }

    // Look for buttons
    const buttonElements = await page.locator('button').all();
    console.log(`\nFound ${buttonElements.length} button elements:`);
    for (let i = 0; i < buttonElements.length; i++) {
      const button = buttonElements[i];
      const text = await button.textContent();
      const type = await button.getAttribute('type');
      const disabled = await button.isDisabled();
      console.log(`  ${i + 1}. Text: "${text}" | Type: ${type} | Disabled: ${disabled}`);
    }

    // If we find chat input, test it
    const chatInput = await page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"], input[placeholder*="query"], textarea[placeholder*="query"]').first();
    const sendButton = await page.locator('button:has-text("Send"), button[type="submit"]').first();

    if (await chatInput.count() > 0 && await sendButton.count() > 0) {
      console.log('\n🎯 FOUND CHAT INTERFACE! Testing SQL query functionality...');
      
      const testQuery = 'SHOW TABLES;';
      console.log(`📝 Entering SQL query: "${testQuery}"`);
      
      await chatInput.fill(testQuery);
      
      const isEnabled = await sendButton.isEnabled();
      console.log(`🔘 Send button enabled: ${isEnabled}`);
      
      if (isEnabled) {
        // Monitor API calls
        const apiCalls = [];
        page.on('response', response => {
          if (response.url().includes('/api/')) {
            apiCalls.push({
              url: response.url(),
              status: response.status(),
              method: response.request().method(),
              timestamp: new Date().toISOString()
            });
            console.log(`📡 API: ${response.request().method()} ${response.url()} -> ${response.status()}`);
          }
        });

        console.log('🚀 Sending query...');
        await sendButton.click();
        
        // Monitor for 3 minutes
        console.log('⏳ Monitoring for AI response (3 minutes max)...');
        const startTime = Date.now();
        let responseFound = false;
        
        while (Date.now() - startTime < 180000 && !responseFound) {
          // Look for message elements
          const messages = await page.locator('article, .message, .chat-message, [data-testid*="message"], div[role="article"]').all();
          
          if (messages.length > 0) {
            console.log(`📨 Found ${messages.length} message elements`);
            
            // Check if any message contains a response (not just the user query)
            for (let i = 0; i < Math.min(messages.length, 5); i++) { // Check first 5 messages
              const messageText = await messages[i].textContent();
              if (messageText.length > 20 && !messageText.includes(testQuery)) {
                console.log(`💬 Potential AI response found: ${messageText.substring(0, 200)}...`);
                
                // Check if it looks like a SQL result or error
                if (messageText.includes('table') || messageText.includes('database') || 
                    messageText.includes('SELECT') || messageText.includes('Error') ||
                    messageText.includes('column') || messageText.includes('query')) {
                  responseFound = true;
                  console.log('✅ AI RESPONSE DETECTED!');
                  break;
                }
              }
            }
          }

          // Check for loading indicators
          const loadingElements = await page.locator('.loading, .spinner, [data-testid="loading"], .processing').count();
          if (loadingElements > 0) {
            console.log('🔄 Processing indicator active');
          }

          await page.waitForTimeout(5000); // Check every 5 seconds
          const elapsed = Math.floor((Date.now() - startTime) / 1000);
          console.log(`⏱️  Elapsed: ${elapsed}s - Still monitoring...`);
        }

        console.log('\n📊 Final Results:');
        console.log(`   Response received: ${responseFound ? 'YES' : 'NO'}`);
        console.log(`   API calls made: ${apiCalls.length}`);
        console.log(`   Monitoring duration: ${Math.floor((Date.now() - startTime) / 1000)}s`);
        
        if (apiCalls.length > 0) {
          console.log('   API call details:');
          apiCalls.forEach((call, index) => {
            console.log(`     ${index + 1}. ${call.method} ${call.url} -> ${call.status}`);
          });
        }

      } else {
        console.log('❌ Send button is disabled');
      }

    } else {
      console.log('❌ Could not find chat input or send button');
    }

    console.log('\n🔍 Browser will remain open for 60 seconds for manual inspection...');
    await page.waitForTimeout(60000);

  } catch (error) {
    console.log('❌ Error:', error.message);
  } finally {
    await browser.close();
  }

})();