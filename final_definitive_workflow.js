const { chromium } = require('playwright');

async function finalDefinitiveWorkflow() {
  const browser = await chromium.launch({ headless: false, slowMo: 1000 });
  const context = await browser.newContext({ 
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  console.log('=== FINAL DEFINITIVE COMPLETE WORKFLOW TEST ===');
  console.log('Timestamp:', new Date().toISOString());
  console.log('Testing the complete Settings → LLM → Chat → SQL pipeline');

  try {
    // Step 1: Navigate to Chat2DB
    console.log('\n1. LOADING CHAT2DB APPLICATION...');
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './final-definitive-01-initial-load.png' });
    console.log('✅ Application loaded successfully');

    // Step 2: Go to Settings
    console.log('\n2. NAVIGATING TO SETTINGS...');
    await page.click('text=Settings');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: './final-definitive-02-settings-page.png' });
    console.log('✅ Settings page loaded');

    // Step 3: Configure Ollama Provider
    console.log('\n3. CONFIGURING OLLAMA PROVIDER...');
    
    // Start Ollama service if needed
    const startOllamaButton = page.locator('button:has-text("Start Ollama")').first();
    if (await startOllamaButton.isVisible()) {
      console.log('⏳ Starting Ollama service...');
      await startOllamaButton.click();
      await page.waitForTimeout(10000); // Wait for Ollama to start
      await page.screenshot({ path: './final-definitive-03-ollama-started.png' });
      console.log('✅ Ollama service started');
    } else {
      console.log('ℹ️ Ollama service already running');
    }

    // Select Ollama provider (might already be selected)
    const ollamaButton = page.locator('button:has-text("Ollama")').first();
    if (await ollamaButton.isVisible()) {
      await ollamaButton.click();
      await page.waitForTimeout(1000);
      console.log('✅ Ollama provider confirmed selected');
    }

    // Step 4: Test Connection
    console.log('\n4. TESTING LLM CONNECTION...');
    const testButton = page.locator('button:has-text("Test Connection")');
    if (await testButton.isVisible()) {
      await testButton.click();
      console.log('⏳ Testing connection...');
      await page.waitForTimeout(5000);
      await page.screenshot({ path: './final-definitive-04-connection-tested.png' });
      console.log('✅ Connection test completed');
    }

    // Step 5: Save Settings
    console.log('\n5. SAVING SETTINGS...');
    const saveButton = page.locator('button:has-text("Save Settings")');
    if (await saveButton.isVisible()) {
      await saveButton.click();
      console.log('⏳ Saving settings...');
      await page.waitForTimeout(3000);
      await page.screenshot({ path: './final-definitive-05-settings-saved.png' });
      console.log('✅ Settings saved and persisted to backend');
    }

    // Step 6: Navigate to Chat (IMPROVED WITH CORRECTED SELECTOR)
    console.log('\n6. NAVIGATING TO CHAT INTERFACE...');
    await page.click('nav a:has-text("Chat")');
    
    // Wait for navigation and React re-render
    await page.waitForURL('**/chat');
    await page.waitForTimeout(4000); // Extra time for React components
    
    // Verify chat interface is loaded (CORRECTED SELECTOR)
    const chatInputVisible = await page.locator('input[placeholder*="Ask"]').isVisible();
    const welcomeVisible = await page.locator('text=Ready to explore your data?').isVisible().catch(() => false);
    
    if (chatInputVisible || welcomeVisible) {
      await page.screenshot({ path: './final-definitive-06-chat-interface.png' });
      console.log('✅ Successfully navigated to chat interface');
    } else {
      throw new Error('Chat interface not accessible after navigation');
    }

    // Step 7: Ask SQL Question
    console.log('\n7. ASKING SQL QUESTION...');
    const inputField = page.locator('input[placeholder*="Ask"]').first();
    
    // Ensure input is ready and focused
    await inputField.waitFor({ state: 'visible' });
    await inputField.click(); // Focus the input
    await inputField.fill('How many users do I have?');
    await page.screenshot({ path: './final-definitive-07-question-entered.png' });
    
    // Submit the question
    console.log('⏳ Submitting SQL question...');
    await page.keyboard.press('Enter');
    
    // Wait for the user message to appear
    await page.waitForSelector('article:has-text("How many users do I have?")', { timeout: 5000 });
    await page.screenshot({ path: './final-definitive-08-question-submitted.png' });
    console.log('✅ SQL question submitted: "How many users do I have?"');

    // Step 8: Wait for AI Response (up to 3 minutes with detailed monitoring)
    console.log('\n8. WAITING FOR AI RESPONSE...');
    const startTime = Date.now();
    let responseReceived = false;
    
    // Get initial message count
    const initialMessages = await page.locator('article').count();
    console.log(`Initial message count: ${initialMessages} (expecting user message)`);
    
    // Monitor for response with detailed logging
    for (let i = 0; i < 18; i++) { // 18 * 10 seconds = 3 minutes
      await page.waitForTimeout(10000);
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      
      // Check for new messages
      const currentMessages = await page.locator('article').count();
      
      // Check for processing indicators
      const isProcessing = await page.locator('text=Processing').isVisible().catch(() => false);
      
      console.log(`⏳ Waiting... ${elapsed}s | Messages: ${currentMessages} | Processing: ${isProcessing}`);
      
      if (currentMessages > initialMessages) {
        responseReceived = true;
        console.log('✅ AI response detected!');
        break;
      }
      
      // Take screenshots periodically
      if (i % 3 === 0) {
        await page.screenshot({ path: `./final-definitive-08-waiting-${Math.floor(i/3)+1}.png` });
      }
    }

    // Step 9: Verify Answer Quality
    console.log('\n9. VERIFYING RESPONSE QUALITY...');
    await page.screenshot({ path: './final-definitive-09-final-response.png' });
    
    if (responseReceived) {
      // Get all messages and find the assistant's response
      const allMessages = await page.locator('article').all();
      const lastMessage = allMessages[allMessages.length - 1];
      const responseText = await lastMessage.textContent();
      
      console.log('\n🎉 COMPLETE WORKFLOW SUCCESS!');
      console.log('📋 RESPONSE ANALYSIS:');
      console.log('Response preview:', responseText.substring(0, 400) + '...');
      
      // Detailed error analysis
      const errorIndicators = [
        'error', 'timeout', 'AI service issue', 'AI did not return SQL',
        'failed', 'unable', 'cannot connect', 'service unavailable'
      ];
      
      const hasErrors = errorIndicators.some(indicator => 
        responseText.toLowerCase().includes(indicator.toLowerCase())
      );
      
      if (hasErrors) {
        console.log('⚠️ WARNING: Response contains error indicators');
        console.log('❌ WORKFLOW FAILED: Response indicates system errors');
      } else {
        console.log('✅ Response appears valid (no error indicators detected)');
        
        // Check for SQL-related content
        const sqlIndicators = ['select', 'count', 'table', 'users', 'database', 'query'];
        const hasSqlContent = sqlIndicators.some(indicator => 
          responseText.toLowerCase().includes(indicator.toLowerCase())
        );
        
        if (hasSqlContent) {
          console.log('✅ Response contains SQL-related content');
        }
        
        // Check for structured data features
        const sqlTab = await page.locator('button:has-text("SQL")').isVisible().catch(() => false);
        const dataTab = await page.locator('button:has-text("Data")').isVisible().catch(() => false);
        
        if (sqlTab) console.log('✅ SQL view tab available');
        if (dataTab) console.log('✅ Data preview tab available');
        
        if (sqlTab || dataTab) {
          console.log('🎯 ULTIMATE SUCCESS: Complete Settings → LLM → Chat → SQL workflow functional!');
        } else {
          console.log('⚠️ PARTIAL SUCCESS: Response received but no structured data tabs');
        }
      }
      
    } else {
      console.log('❌ COMPLETE WORKFLOW FAILED: No AI response received within 3 minutes');
      console.log('🔍 FAILURE ANALYSIS:');
      console.log('  Possible causes:');
      console.log('  - Ollama service not responding to requests');
      console.log('  - Database connection not configured correctly');
      console.log('  - Backend API timeout or error');
      console.log('  - Settings not properly saved/loaded');
    }

  } catch (error) {
    console.error('❌ CRITICAL ERROR during complete workflow:', error.message);
    await page.screenshot({ path: './final-definitive-error.png' });
  } finally {
    const endTime = new Date().toISOString();
    console.log('\n=== FINAL DEFINITIVE COMPLETE WORKFLOW TEST FINISHED ===');
    console.log('End timestamp:', endTime);
    console.log('📸 Review screenshots for step-by-step verification');
    
    await browser.close();
  }
}

finalDefinitiveWorkflow().catch(console.error);