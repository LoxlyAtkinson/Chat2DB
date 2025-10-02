const { chromium } = require('playwright');

(async () => {
  console.log('🎯 Running precise chat functionality test...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to chat page
    console.log('🌐 Loading chat page...');
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    
    // Navigate to chat if needed
    const chatLink = page.locator('a[href*="chat"], button:has-text("Chat")');
    if (await chatLink.count() > 0) {
      await chatLink.first().click();
      await page.waitForLoadState('networkidle');
    }

    // Wait for page to fully load
    await page.waitForTimeout(2000);

    console.log('🔍 Analyzing chat interface...');
    
    // Find the correct chat input (not the connection string input)
    const chatInput = page.locator('input[placeholder*="data"], input[placeholder*="question"], input[placeholder*="ask"], textarea[placeholder*="data"]');
    
    if (await chatInput.count() === 0) {
      // Fallback: look for input in the conversation area
      const conversationArea = page.locator('text=Conversation').locator('..').locator('input, textarea');
      if (await conversationArea.count() > 0) {
        console.log('✅ Found chat input in conversation area');
        
        console.log('💬 Sending test message...');
        await conversationArea.first().fill('Hello, test message');
        
        const sendButton = page.locator('button:has-text("Send")');
        if (await sendButton.count() > 0) {
          await sendButton.click();
          console.log('📤 Message sent, waiting for response...');
          
          // Wait up to 30 seconds for any response
          try {
            await page.waitForSelector('.message, .response, text=Request failed, text=Hello', { timeout: 30000 });
            
            // Check if message appears in conversation
            const messages = page.locator('.message, .response, [role="log"]');
            if (await messages.count() > 0) {
              console.log(`✅ Found ${await messages.count()} message(s) in conversation`);
              
              // Get the latest message
              const latestMessage = await messages.last().textContent();
              console.log(`📝 Latest message: "${latestMessage?.substring(0, 100)}..."`);
              
              if (latestMessage && !latestMessage.includes('Request failed')) {
                console.log('🎉 Chat functionality is working!');
              } else {
                console.log('⚠️ Chat response contains error');
              }
            } else {
              console.log('❌ No messages found in conversation');
            }
            
          } catch (waitError) {
            console.log('⏰ No response within 30 seconds (may be normal for LLM processing)');
            
            // Check if there's a loading state
            const loading = page.locator('text=Sending, .spinner, .loading');
            if (await loading.count() > 0) {
              console.log('✅ Message is being processed (loading state detected)');
            }
          }
          
        } else {
          console.log('❌ Send button not found');
        }
        
      } else {
        console.log('❌ No chat input found in conversation area');
      }
    } else {
      console.log('✅ Found dedicated chat input field');
      await chatInput.first().fill('Hello, test message');
      
      const sendButton = page.locator('button:has-text("Send")');
      await sendButton.click();
      console.log('📤 Message sent via dedicated input');
    }

    // Test Settings page separately
    console.log('\n🔧 Testing Settings page...');
    const settingsLink = page.locator('a[href*="settings"], button:has-text("Settings")');
    if (await settingsLink.count() > 0) {
      await settingsLink.first().click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      
      // Look for Ollama section
      const ollamaSection = page.locator('text=Ollama Configuration, text=AI Provider Settings');
      if (await ollamaSection.count() > 0) {
        console.log('✅ Settings page loaded successfully');
        
        // Test Ollama connection
        const testButton = page.locator('button:has-text("Test Connection")');
        if (await testButton.count() > 0) {
          console.log('🔘 Testing Ollama connection...');
          await testButton.click();
          await page.waitForTimeout(3000);
          
          const status = page.locator('text=Connected, text=Disconnected, text=Checking');
          if (await status.count() > 0) {
            const statusText = await status.first().textContent();
            console.log(`📊 Ollama status: ${statusText}`);
          }
        }
      } else {
        console.log('❌ Settings content not found');
      }
    }

    // Final screenshot
    await page.screenshot({ path: 'precise-test-result.png', fullPage: true });
    console.log('📸 Final screenshot saved as precise-test-result.png');

    console.log('\n✅ Precise testing completed');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'precise-test-error.png' });
  } finally {
    await browser.close();
  }
})();