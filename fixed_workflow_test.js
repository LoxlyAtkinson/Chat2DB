const { chromium } = require('playwright');

async function fixedWorkflowTest() {
  const browser = await chromium.launch({ headless: false, slowMo: 1500 });
  const context = await browser.newContext({ 
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  console.log('=== FIXED COMPLETE WORKFLOW TEST ===');
  console.log('Timestamp:', new Date().toISOString());

  try {
    // Step 1: Navigate to Chat2DB
    console.log('\n1. LOADING CHAT2DB...');
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: './fixed-01-initial.png' });
    
    // Step 2: Go to Settings
    console.log('\n2. NAVIGATING TO SETTINGS...');
    await page.click('text=Settings');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './fixed-02-settings.png' });
    
    // Step 3: Start Ollama service (if needed)
    console.log('\n3. STARTING OLLAMA SERVICE...');
    const startOllamaButton = page.locator('button:has-text("Start Ollama")').first();
    if (await startOllamaButton.isVisible()) {
      await startOllamaButton.click();
      console.log('⏳ Starting Ollama service...');
      await page.waitForTimeout(10000); // Wait for Ollama to start
      await page.screenshot({ path: './fixed-03-ollama-started.png' });
    } else {
      console.log('ℹ️ Ollama service already running or button not found');
    }
    
    // Step 4: Select Ollama provider (if not already selected)
    console.log('\n4. SELECTING OLLAMA PROVIDER...');
    const ollamaButton = page.locator('button:has-text("Ollama")').first();
    if (await ollamaButton.isVisible()) {
      await ollamaButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Step 5: Test Connection
    console.log('\n5. TESTING CONNECTION...');
    const testButton = page.locator('button:has-text("Test Connection")');
    if (await testButton.isVisible()) {
      await testButton.click();
      console.log('⏳ Testing connection...');
      await page.waitForTimeout(5000);
      await page.screenshot({ path: './fixed-04-connection-tested.png' });
    }
    
    // Step 6: Save Settings
    console.log('\n6. SAVING SETTINGS...');
    const saveButton = page.locator('button:has-text("Save Settings")');
    if (await saveButton.isVisible()) {
      await saveButton.click();
      console.log('⏳ Saving settings...');
      await page.waitForTimeout(3000);
      await page.screenshot({ path: './fixed-05-settings-saved.png' });
    }
    
    // Step 7: Navigate to Chat
    console.log('\n7. NAVIGATING TO CHAT...');
    await page.click('text=Chat');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: './fixed-06-chat-page.png' });
    
    // Step 8: Verify chat interface and send message
    console.log('\n8. TESTING CHAT FUNCTIONALITY...');
    
    // Look for the chat input with multiple possible selectors
    const chatInput = page.locator('form input, textarea, input[placeholder*="Ask"], input[placeholder*="question"]').first();
    const inputExists = await chatInput.isVisible();
    
    console.log('Chat input found:', inputExists);
    
    if (inputExists) {
      await chatInput.fill('Show me all tables');
      await page.screenshot({ path: './fixed-07-message-entered.png' });
      
      // Submit the message (try Enter key first, then look for submit button)
      await page.keyboard.press('Enter');
      console.log('✅ Message submitted: "Show me all tables"');
      
      // Wait for response with periodic screenshots
      console.log('\n9. WAITING FOR RESPONSE...');
      const startTime = Date.now();
      let responseReceived = false;
      
      for (let i = 0; i < 12; i++) { // 2 minutes total
        await page.waitForTimeout(10000); // 10 seconds
        const elapsed = Math.round((Date.now() - startTime) / 1000);
        console.log(`⏳ Waiting for response... (${elapsed}s elapsed)`);
        
        // Check for response messages
        const messages = page.locator('article, .message, [data-testid="message"], div[class*="message"]');
        const messageCount = await messages.count();
        
        if (messageCount > 1) {
          responseReceived = true;
          console.log(`✅ Response detected! (${messageCount} messages total)`);
          break;
        }
        
        await page.screenshot({ path: `./fixed-08-waiting-${i+1}.png` });
      }
      
      // Final verification
      await page.screenshot({ path: './fixed-09-final-result.png' });
      
      if (responseReceived) {
        const allMessages = page.locator('article, .message, [data-testid="message"], div[class*="message"]');
        const lastMessage = allMessages.last();
        const responseText = await lastMessage.textContent().catch(() => 'Unable to read response');
        
        console.log('\n✅ WORKFLOW SUCCESS!');
        console.log('Response preview:', responseText.substring(0, 200) + '...');
        
        // Check for error indicators
        if (responseText.includes('error') || responseText.includes('timeout') || responseText.includes('AI service issue')) {
          console.log('⚠️ Warning: Response contains error indicators');
        } else {
          console.log('✅ Response appears valid (no error indicators)');
        }
        
      } else {
        console.log('❌ WORKFLOW FAILED: No response received within 2 minutes');
      }
      
    } else {
      console.log('❌ WORKFLOW FAILED: Chat input not found');
      
      // Debug information
      console.log('\nDEBUG: Looking for alternative input elements...');
      const allInputs = await page.locator('input, textarea').all();
      console.log(`Found ${allInputs.length} input elements`);
      
      for (let i = 0; i < Math.min(allInputs.length, 5); i++) {
        const input = allInputs[i];
        const placeholder = await input.getAttribute('placeholder').catch(() => 'none');
        const type = await input.getAttribute('type').catch(() => 'none');
        console.log(`Input ${i+1}: type="${type}", placeholder="${placeholder}"`);
      }
    }
    
  } catch (error) {
    console.error('❌ ERROR during workflow:', error.message);
    await page.screenshot({ path: './fixed-error.png' });
  } finally {
    console.log('\n=== WORKFLOW COMPLETED ===');
    console.log('End timestamp:', new Date().toISOString());
    await browser.close();
  }
}

fixedWorkflowTest().catch(console.error);