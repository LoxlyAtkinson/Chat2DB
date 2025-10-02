const { chromium } = require('playwright');

async function testDirectNavigation() {
  const browser = await chromium.launch({ headless: false, slowMo: 1500 });
  const context = await browser.newContext({ 
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  console.log('=== TESTING DIRECT NAVIGATION ===');
  console.log('Timestamp:', new Date().toISOString());

  try {
    // Test 1: Direct navigation to chat page
    console.log('\n1. TESTING DIRECT CHAT URL...');
    await page.goto('http://localhost:5176/chat');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: './nav-test-01-direct-chat.png' });
    
    // Check if we're on the chat page
    const chatInput = await page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"]').isVisible();
    const welcomeMessage = await page.locator('text=Ready to explore your data?').isVisible().catch(() => false);
    
    console.log('Chat input visible:', chatInput);
    console.log('Welcome message visible:', welcomeMessage);
    
    if (chatInput || welcomeMessage) {
      console.log('✅ SUCCESS: Direct navigation to chat works');
      
      // Test sending a message
      if (chatInput) {
        const inputField = page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"]').first();
        await inputField.fill('Show me all tables');
        await page.screenshot({ path: './nav-test-02-message-entered.png' });
        
        await page.keyboard.press('Enter');
        console.log('✅ Message sent successfully');
        
        // Wait for a moment to see if processing starts
        await page.waitForTimeout(5000);
        await page.screenshot({ path: './nav-test-03-message-processing.png' });
        
      }
    } else {
      console.log('❌ FAILURE: Chat page not loaded correctly');
    }
    
    // Test 2: Navigate via settings first (real user flow)
    console.log('\n2. TESTING SETTINGS → CHAT NAVIGATION...');
    await page.goto('http://localhost:5176/settings');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './nav-test-04-settings-page.png' });
    
    // Start Ollama if needed
    const startOllamaBtn = page.locator('button:has-text("Start Ollama")').first();
    if (await startOllamaBtn.isVisible()) {
      console.log('Starting Ollama service...');
      await startOllamaBtn.click();
      await page.waitForTimeout(8000);
    }
    
    // Save settings
    const saveBtn = page.locator('button:has-text("Save Settings")');
    if (await saveBtn.isVisible()) {
      await saveBtn.click();
      await page.waitForTimeout(2000);
    }
    
    // Now navigate to chat using the sidebar link
    console.log('Clicking Chat navigation link...');
    const chatNavLink = page.locator('nav a[href="/chat"], nav a:has-text("Chat")').first();
    await chatNavLink.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: './nav-test-05-chat-after-nav.png' });
    
    // Verify navigation worked
    const currentURL = page.url();
    console.log('Current URL after navigation:', currentURL);
    
    const chatInputAfterNav = await page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"]').isVisible();
    console.log('Chat input visible after navigation:', chatInputAfterNav);
    
    if (chatInputAfterNav) {
      console.log('✅ SUCCESS: Settings → Chat navigation works');
    } else {
      console.log('❌ FAILURE: Settings → Chat navigation failed');
      
      // Debug: Check what content is actually displayed
      const pageTitle = await page.title();
      const bodyText = await page.locator('body').textContent();
      console.log('Page title:', pageTitle);
      console.log('Page contains "Settings":', bodyText.includes('AI Provider Settings'));
      console.log('Page contains "Ready to explore":', bodyText.includes('Ready to explore your data'));
    }
    
    await page.screenshot({ path: './nav-test-06-final-state.png' });
    
  } catch (error) {
    console.error('❌ ERROR during navigation test:', error.message);
    await page.screenshot({ path: './nav-test-error.png' });
  } finally {
    console.log('\n=== NAVIGATION TEST COMPLETED ===');
    await browser.close();
  }
}

testDirectNavigation().catch(console.error);