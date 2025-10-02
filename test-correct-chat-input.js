const { chromium } = require('playwright');

(async () => {
  console.log('🎯 Testing CORRECT Chat Input Field Selection...');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000 
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:5175/chat');
    await page.waitForLoadState('networkidle');
    
    console.log('🔍 Identifying all input fields on the page...');
    
    // Find all input fields and analyze them
    const allInputs = await page.locator('input, textarea').all();
    console.log(`📝 Total input fields found: ${allInputs.length}`);
    
    for (let i = 0; i < allInputs.length; i++) {
      const input = allInputs[i];
      const placeholder = await input.getAttribute('placeholder') || 'No placeholder';
      const id = await input.getAttribute('id') || 'No ID';
      const className = await input.getAttribute('class') || 'No class';
      const type = await input.getAttribute('type') || 'text';
      
      console.log(`  Input ${i}: type="${type}", placeholder="${placeholder}", id="${id}"`);
      console.log(`    Classes: ${className}`);
    }
    
    // Specifically target the chat input in the conversation section
    console.log('\n🎯 Looking for the correct chat input field...');
    
    // Try multiple selectors to find the chat input
    const chatInputSelectors = [
      'form input[placeholder*="Ask"]',           // Input in a form with "Ask" in placeholder
      'section:has-text("Conversation") input',   // Input inside Conversation section
      'input[placeholder="Ask about your data..."]', // Exact placeholder match
      'form input[type="text"]:not([placeholder*="CONNECTION"])', // Text input not for connection
    ];
    
    let correctChatInput = null;
    
    for (const selector of chatInputSelectors) {
      try {
        const input = page.locator(selector).first();
        if (await input.count() > 0) {
          const placeholder = await input.getAttribute('placeholder');
          console.log(`  ✅ Found potential chat input: "${selector}" with placeholder: "${placeholder}"`);
          
          if (placeholder && placeholder.toLowerCase().includes('ask')) {
            correctChatInput = input;
            console.log(`  🎯 Selected as correct chat input!`);
            break;
          }
        }
      } catch (e) {
        console.log(`  ❌ Selector "${selector}" failed: ${e.message}`);
      }
    }
    
    if (correctChatInput) {
      console.log('\n✅ Found correct chat input! Testing functionality...');
      
      // Clear any existing text and enter test message
      await correctChatInput.fill('');
      await correctChatInput.fill('Hello! This is a test message for the chat.');
      
      // Take screenshot before sending
      await page.screenshot({ path: 'correct-chat-before-send.png', fullPage: true });
      
      // Find and click the Send button
      const sendButton = page.locator('form button:has-text("Send"), button[type="submit"]:has-text("Send")').first();
      
      if (await sendButton.count() > 0) {
        console.log('📤 Clicking Send button...');
        await sendButton.click();
        
        // Wait for message to appear or loading state
        await page.waitForTimeout(2000);
        
        // Take screenshot after sending
        await page.screenshot({ path: 'correct-chat-after-send.png', fullPage: true });
        
        // Check for messages in the conversation area
        const messageArticles = await page.locator('article').count();
        const messageElements = await page.locator('[class*="message"], .chat-message').count();
        
        console.log(`💬 Message articles found: ${messageArticles}`);
        console.log(`💬 Message elements found: ${messageElements}`);
        
        // Check if the input was cleared (indicates message was sent)
        const inputValue = await correctChatInput.inputValue();
        console.log(`📝 Input value after send: "${inputValue}"`);
        
        if (inputValue === '') {
          console.log('✅ Input was cleared - message likely sent successfully!');
        } else {
          console.log('⚠️ Input still has content - message may not have been sent');
        }
        
        // Check for any error messages or loading states
        const errorElements = await page.locator('[role="alert"], .error, .alert').count();
        const loadingElements = await page.locator('.loading, .spinner, [aria-label*="loading"], text=Processing').count();
        
        console.log(`❌ Error elements: ${errorElements}`);
        console.log(`⏳ Loading elements: ${loadingElements}`);
        
      } else {
        console.log('❌ Send button not found near chat input');
      }
      
    } else {
      console.log('❌ Could not identify the correct chat input field');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'correct-chat-error.png' });
  } finally {
    await browser.close();
    console.log('🏁 Correct chat input test completed');
  }
})();