const { chromium } = require('playwright');

async function runCompleteWorkflow() {
  const browser = await chromium.launch({ headless: false, slowMo: 1000 });
  const context = await browser.newContext({ 
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  console.log('=== STARTING COMPLETE WORKFLOW TEST ===');
  console.log('Timestamp:', new Date().toISOString());

  try {
    // Step 1: Navigate to Chat2DB
    console.log('\n1. NAVIGATING TO CHAT2DB...');
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: './01-initial-load.png' });
    console.log('✅ Successfully loaded Chat2DB application');

    // Step 2: Go to Settings tab
    console.log('\n2. NAVIGATING TO SETTINGS TAB...');
    await page.click('text=Settings');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './02-settings-page.png' });
    console.log('✅ Successfully navigated to Settings');

    // Step 3: Connect an LLM - Select Ollama provider
    console.log('\n3. CONFIGURING OLLAMA PROVIDER...');
    
    // Look for Ollama option and select it
    const ollamaOption = page.locator('text=Ollama').first();
    if (await ollamaOption.isVisible()) {
      await ollamaOption.click();
      console.log('✅ Selected Ollama provider');
    } else {
      console.log('⚠️ Ollama option not found, checking for dropdown or other selectors');
      await page.screenshot({ path: './03a-ollama-search.png' });
    }
    
    await page.waitForTimeout(1000);
    await page.screenshot({ path: './03-ollama-selected.png' });

    // Step 4: Test Connection
    console.log('\n4. TESTING OLLAMA CONNECTION...');
    const testButton = page.locator('text=Test Connection').or(page.locator('button:has-text("Test")'));
    if (await testButton.isVisible()) {
      await testButton.click();
      console.log('⏳ Clicked Test Connection, waiting for response...');
      await page.waitForTimeout(5000); // Wait for connection test
      await page.screenshot({ path: './04-connection-test.png' });
      console.log('✅ Connection test executed');
    } else {
      console.log('⚠️ Test Connection button not found');
      await page.screenshot({ path: './04a-no-test-button.png' });
    }

    // Step 5: Save Settings
    console.log('\n5. SAVING SETTINGS...');
    const saveButton = page.locator('text=Save Settings').or(page.locator('button:has-text("Save")'));
    if (await saveButton.isVisible()) {
      await saveButton.click();
      console.log('⏳ Clicked Save Settings, waiting for persistence...');
      await page.waitForTimeout(3000);
      await page.screenshot({ path: './05-settings-saved.png' });
      console.log('✅ Settings saved');
    } else {
      console.log('⚠️ Save Settings button not found');
      await page.screenshot({ path: './05a-no-save-button.png' });
    }

    // Step 6: Go to Chat tab
    console.log('\n6. NAVIGATING TO CHAT TAB...');
    await page.click('text=Chat');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './06-chat-page.png' });
    console.log('✅ Successfully navigated to Chat');

    // Step 7: Ask SQL Question
    console.log('\n7. ASKING SQL QUESTION...');
    const chatInput = page.locator('input[placeholder*="Ask"]').or(page.locator('textarea[placeholder*="Ask"]'));
    if (await chatInput.isVisible()) {
      await chatInput.fill('How many users do I have?');
      await page.screenshot({ path: './07-question-entered.png' });
      
      // Submit the question
      await page.keyboard.press('Enter');
      console.log('✅ SQL question submitted: "How many users do I have?"');
    } else {
      console.log('⚠️ Chat input not found');
      await page.screenshot({ path: './07a-no-chat-input.png' });
    }

    // Step 8: Wait for Answer (up to 3 minutes)
    console.log('\n8. WAITING FOR SQL RESPONSE...');
    const startTime = Date.now();
    let responseReceived = false;
    
    for (let i = 0; i < 18; i++) { // 18 * 10 seconds = 3 minutes
      await page.waitForTimeout(10000); // Wait 10 seconds
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      console.log(`⏳ Waiting for response... (${elapsed}s elapsed)`);
      
      // Check for new messages
      const messages = page.locator('article, .message, [data-testid="message"]');
      const messageCount = await messages.count();
      if (messageCount > 1) { // More than just the user message
        responseReceived = true;
        break;
      }
      
      await page.screenshot({ path: `./08-waiting-${i+1}.png` });
    }

    // Step 9: Verify Answer Quality
    console.log('\n9. VERIFYING ANSWER QUALITY...');
    await page.screenshot({ path: './09-final-response.png' });
    
    if (responseReceived) {
      const lastMessage = page.locator('article, .message, [data-testid="message"]').last();
      const messageText = await lastMessage.textContent();
      console.log('✅ Response received:', messageText?.substring(0, 200) + '...');
      
      // Check for error indicators
      if (messageText?.includes('AI service issue') || 
          messageText?.includes('AI did not return SQL') ||
          messageText?.includes('error') ||
          messageText?.includes('timeout')) {
        console.log('❌ ERROR: Response contains error indicators');
      } else {
        console.log('✅ Response appears to be valid (no error indicators detected)');
      }
    } else {
      console.log('❌ ERROR: No response received within 3 minutes');
    }

    console.log('\n=== WORKFLOW COMPLETED ===');
    console.log('End timestamp:', new Date().toISOString());

  } catch (error) {
    console.error('❌ ERROR during workflow:', error.message);
    await page.screenshot({ path: './error-screenshot.png' });
  } finally {
    await browser.close();
  }
}

runCompleteWorkflow().catch(console.error);