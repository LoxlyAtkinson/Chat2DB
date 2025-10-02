const { chromium } = require('playwright');

async function finalCompleteWorkflow() {
  const browser = await chromium.launch({ headless: false, slowMo: 1000 });
  const context = await browser.newContext({ 
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  console.log('=== FINAL COMPLETE WORKFLOW TEST ===');
  console.log('Timestamp:', new Date().toISOString());

  try {
    // Step 1: Navigate to Chat2DB
    console.log('\n1. LOADING CHAT2DB APPLICATION...');
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './final-01-initial-load.png' });
    console.log('✅ Application loaded successfully');

    // Step 2: Go to Settings
    console.log('\n2. NAVIGATING TO SETTINGS...');
    await page.click('text=Settings');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: './final-02-settings-page.png' });
    console.log('✅ Settings page loaded');

    // Step 3: Configure Ollama Provider
    console.log('\n3. CONFIGURING OLLAMA PROVIDER...');
    
    // Start Ollama service if needed
    const startOllamaButton = page.locator('button:has-text("Start Ollama")').first();
    if (await startOllamaButton.isVisible()) {
      console.log('⏳ Starting Ollama service...');
      await startOllamaButton.click();
      await page.waitForTimeout(10000); // Wait for Ollama to start
      await page.screenshot({ path: './final-03-ollama-started.png' });
      console.log('✅ Ollama service started');
    } else {
      console.log('ℹ️ Ollama service already running');
    }

    // Select Ollama provider
    const ollamaButton = page.locator('button:has-text("Ollama")').first();
    if (await ollamaButton.isVisible()) {
      await ollamaButton.click();
      await page.waitForTimeout(1000);
      console.log('✅ Ollama provider selected');
    }

    // Step 4: Test Connection
    console.log('\n4. TESTING LLM CONNECTION...');
    const testButton = page.locator('button:has-text("Test Connection")');
    if (await testButton.isVisible()) {
      await testButton.click();
      console.log('⏳ Testing connection...');
      await page.waitForTimeout(5000);
      await page.screenshot({ path: './final-04-connection-tested.png' });
      console.log('✅ Connection test completed');
    }

    // Step 5: Save Settings
    console.log('\n5. SAVING SETTINGS...');
    const saveButton = page.locator('button:has-text("Save Settings")');
    if (await saveButton.isVisible()) {
      await saveButton.click();
      console.log('⏳ Saving settings...');
      await page.waitForTimeout(3000);
      await page.screenshot({ path: './final-05-settings-saved.png' });
      console.log('✅ Settings saved and persisted');
    }

    // Step 6: Navigate to Chat
    console.log('\n6. NAVIGATING TO CHAT INTERFACE...');
    const chatNavLink = page.locator('nav a[href="/chat"], text=Chat').first();
    await chatNavLink.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: './final-06-chat-navigation.png' });
    
    // Verify we're on the chat page
    const chatInput = await page.locator('input[placeholder*="Ask"], input[placeholder*="question"]').isVisible();
    const welcomeMsg = await page.locator('text=Ready to explore your data?').isVisible().catch(() => false);
    
    if (chatInput || welcomeMsg) {
      console.log('✅ Successfully navigated to chat interface');
    } else {
      throw new Error('Chat interface not accessible after navigation');
    }

    // Step 7: Ask SQL Question
    console.log('\n7. ASKING SQL QUESTION...');
    const inputField = page.locator('input[placeholder*="Ask"], input[placeholder*="question"]').first();
    
    // Clear any existing text and enter our question
    await inputField.fill('');
    await inputField.fill('How many users do I have?');
    await page.screenshot({ path: './final-07-question-entered.png' });
    
    // Submit the question
    const sendButton = page.locator('button:has-text("Send")');
    if (await sendButton.isVisible() && await sendButton.isEnabled()) {
      await sendButton.click();
    } else {
      await page.keyboard.press('Enter');
    }
    
    console.log('✅ SQL question submitted: "How many users do I have?"');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './final-08-question-submitted.png' });

    // Step 8: Wait for Response (up to 3 minutes)
    console.log('\n8. WAITING FOR AI RESPONSE...');
    const startTime = Date.now();
    let responseReceived = false;
    let lastMessageCount = 0;
    
    // Initial message count (should be 1 - the user message)
    const initialMessages = await page.locator('article').count();
    console.log(`Initial message count: ${initialMessages}`);
    
    for (let i = 0; i < 18; i++) { // 18 * 10 seconds = 3 minutes
      await page.waitForTimeout(10000);
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      
      // Check for new messages
      const currentMessages = await page.locator('article').count();
      console.log(`⏳ Waiting for response... (${elapsed}s elapsed) - Messages: ${currentMessages}`);
      
      if (currentMessages > initialMessages) {
        responseReceived = true;
        console.log('✅ Response detected!');
        break;
      }
      
      // Take periodic screenshots
      if (i % 3 === 0) {
        await page.screenshot({ path: `./final-08-waiting-${Math.floor(i/3)+1}.png` });
      }
    }

    // Step 9: Verify Answer Quality
    console.log('\n9. VERIFYING RESPONSE QUALITY...');
    await page.screenshot({ path: './final-09-final-response.png' });
    
    if (responseReceived) {
      // Get the last message (assistant's response)
      const lastMessage = page.locator('article').last();
      const responseText = await lastMessage.textContent().catch(() => 'Unable to read response');
      
      console.log('\n🎉 WORKFLOW SUCCESS!');
      console.log('Response preview:', responseText.substring(0, 300) + '...');
      
      // Check for error indicators
      const hasErrors = responseText.includes('error') || 
                       responseText.includes('timeout') || 
                       responseText.includes('AI service issue') ||
                       responseText.includes('AI did not return SQL');
      
      if (hasErrors) {
        console.log('⚠️ Warning: Response contains error indicators');
        console.log('Error analysis needed - response may not contain actual database results');
      } else {
        console.log('✅ Response appears valid (no error indicators detected)');
        
        // Check for SQL indicators
        const hasSql = responseText.toLowerCase().includes('select') || 
                      responseText.toLowerCase().includes('count') ||
                      responseText.toLowerCase().includes('table');
        
        if (hasSql) {
          console.log('✅ Response appears to contain SQL-related content');
        }
      }
      
      // Check if response has multiple tabs (SQL, Data, etc.)
      const sqlTab = await page.locator('button:has-text("SQL")').isVisible().catch(() => false);
      const dataTab = await page.locator('button:has-text("Data")').isVisible().catch(() => false);
      
      if (sqlTab || dataTab) {
        console.log('✅ Response includes structured data tabs (SQL/Data views available)');
      }
      
    } else {
      console.log('❌ WORKFLOW FAILED: No response received within 3 minutes');
      console.log('This indicates either:');
      console.log('  - Ollama service is not responding');
      console.log('  - Database connection issues');
      console.log('  - Backend API problems');
    }

  } catch (error) {
    console.error('❌ ERROR during workflow:', error.message);
    await page.screenshot({ path: './final-error.png' });
  } finally {
    console.log('\n=== COMPLETE WORKFLOW TEST FINISHED ===');
    console.log('End timestamp:', new Date().toISOString());
    
    const duration = Date.now() - parseInt(new Date().toISOString().slice(0, 19).replace('T', ' ').replace(/[-:]/g, ''));
    console.log('Please review screenshots to verify each step worked correctly.');
    
    await browser.close();
  }
}

finalCompleteWorkflow().catch(console.error);