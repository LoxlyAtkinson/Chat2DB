const { chromium } = require('playwright');

async function debugWorkflowIssues() {
  const browser = await chromium.launch({ headless: false, slowMo: 2000 });
  const context = await browser.newContext({ 
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  console.log('=== DEBUGGING WORKFLOW ISSUES ===');
  console.log('Timestamp:', new Date().toISOString());

  try {
    // Step 1: Navigate to Chat2DB
    console.log('\n1. LOADING CHAT2DB...');
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: './debug-01-initial.png' });
    
    // Step 2: Check initial state
    console.log('\n2. CHECKING INITIAL STATE...');
    const currentURL = page.url();
    console.log('Current URL:', currentURL);
    
    const activeNavItem = await page.locator('.bg-blue-600, .bg-blue-500, [aria-current="page"]').textContent().catch(() => 'Not found');
    console.log('Active navigation item:', activeNavItem);
    
    // Step 3: Go to Settings (current behavior)
    console.log('\n3. GOING TO SETTINGS...');
    await page.click('text=Settings');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './debug-02-settings.png' });
    
    // Step 4: Check Ollama status first
    console.log('\n4. CHECKING OLLAMA STATUS...');
    const connectionStatus = await page.locator('[data-testid="connection-status"], .connection-status, text=Disconnected').textContent().catch(() => 'Status not found');
    console.log('Connection status:', connectionStatus);
    
    // Step 5: Start Ollama if needed
    const startOllamaButton = page.locator('text=Start Ollama');
    if (await startOllamaButton.isVisible()) {
      console.log('\n5. STARTING OLLAMA SERVICE...');
      await startOllamaButton.click();
      await page.waitForTimeout(5000); // Wait for Ollama to start
      await page.screenshot({ path: './debug-03-ollama-starting.png' });
    } else {
      console.log('\n5. START OLLAMA BUTTON NOT FOUND');
    }
    
    // Step 6: Test connection after starting Ollama
    console.log('\n6. TESTING CONNECTION...');
    const testButton = page.locator('text=Test Connection');
    if (await testButton.isVisible()) {
      await testButton.click();
      await page.waitForTimeout(3000);
      await page.screenshot({ path: './debug-04-connection-test.png' });
    }
    
    // Step 7: Save settings
    console.log('\n7. SAVING SETTINGS...');
    const saveButton = page.locator('text=Save Settings');
    if (await saveButton.isVisible()) {
      await saveButton.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: './debug-05-settings-saved.png' });
    }
    
    // Step 8: Navigate to Chat (FIXED APPROACH)
    console.log('\n8. NAVIGATING TO CHAT (IMPROVED)...');
    
    // Try multiple navigation approaches
    const chatNavigation = page.locator('text=Chat').first();
    await chatNavigation.click();
    await page.waitForTimeout(3000);
    
    // Check if navigation worked
    const chatPageVisible = await page.locator('form input[placeholder*="Ask"], textarea[placeholder*="Ask"]').isVisible().catch(() => false);
    
    if (!chatPageVisible) {
      console.log('⚠️ Chat navigation failed, trying alternative approach...');
      // Try direct URL navigation
      await page.goto('http://localhost:5176/chat');
      await page.waitForTimeout(2000);
    }
    
    await page.screenshot({ path: './debug-06-chat-navigation.png' });
    
    // Step 9: Verify chat interface
    console.log('\n9. VERIFYING CHAT INTERFACE...');
    const chatInput = page.locator('form input[placeholder*="Ask"], textarea[placeholder*="Ask"], input[placeholder*="question"], input[placeholder*="chat"]');
    const inputVisible = await chatInput.isVisible();
    
    console.log('Chat input visible:', inputVisible);
    
    if (inputVisible) {
      console.log('✅ SUCCESS: Chat interface is accessible');
      
      // Test sending a message
      await chatInput.fill('Show me all tables');
      await page.screenshot({ path: './debug-07-message-entered.png' });
      
      await page.keyboard.press('Enter');
      await page.waitForTimeout(10000); // Wait for response
      
      await page.screenshot({ path: './debug-08-message-sent.png' });
      
    } else {
      console.log('❌ FAILURE: Chat interface not accessible');
      
      // Debug: Check what elements are visible
      const visibleElements = await page.locator('input, textarea, button').all();
      console.log('Visible input elements count:', visibleElements.length);
      
      for (let i = 0; i < Math.min(visibleElements.length, 5); i++) {
        const element = visibleElements[i];
        const placeholder = await element.getAttribute('placeholder').catch(() => 'No placeholder');
        const type = await element.getAttribute('type').catch(() => 'No type');
        console.log(`Element ${i + 1}: type=${type}, placeholder=${placeholder}`);
      }
    }
    
    await page.screenshot({ path: './debug-09-final-state.png' });
    
  } catch (error) {
    console.error('❌ ERROR during debugging:', error.message);
    await page.screenshot({ path: './debug-error.png' });
  } finally {
    await browser.close();
  }
}

debugWorkflowIssues().catch(console.error);