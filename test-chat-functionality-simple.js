const { chromium } = require('playwright');

(async () => {
  console.log('🔍 Testing Chat Tab Navigation and Functionality...');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000 
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  try {
    // Navigate to the application
    console.log('📱 Navigating to application...');
    await page.goto('http://localhost:5175');
    await page.waitForLoadState('networkidle');
    
    // Take screenshot of initial state
    await page.screenshot({ path: 'chat-test-initial-state.png', fullPage: true });
    
    // Check current URL and page content
    const currentUrl = page.url();
    console.log(`🔗 Current URL: ${currentUrl}`);
    
    // Check if we're on the Chat page
    const chatTabActive = await page.locator('nav a[href="/chat"]').getAttribute('class');
    console.log(`📍 Chat tab classes: ${chatTabActive}`);
    console.log(`✅ Chat tab is active: ${chatTabActive?.includes('bg-slate-800')}`);
    
    // Look for chat input field
    const chatInputs = await page.locator('input[placeholder*="Ask"], input[placeholder*="data"], textarea').count();
    console.log(`💬 Chat input fields found: ${chatInputs}`);
    
    // Look for conversation area
    const conversationArea = await page.locator('text=Conversation').count();
    console.log(`📋 Conversation sections found: ${conversationArea}`);
    
    // Try to click Chat tab explicitly
    console.log('🖱️ Clicking Chat tab...');
    await page.click('nav a[href="/chat"]');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    
    // Check URL after clicking
    const urlAfterClick = page.url();
    console.log(`🔗 URL after clicking Chat: ${urlAfterClick}`);
    
    // Take screenshot after clicking Chat
    await page.screenshot({ path: 'chat-test-after-click.png', fullPage: true });
    
    // Try to find and interact with chat input
    const chatInput = page.locator('input[placeholder*="Ask"], input[placeholder*="data"], textarea').first();
    if (await chatInput.count() > 0) {
      console.log('✍️ Found chat input, testing functionality...');
      
      await chatInput.fill('Hello, testing chat functionality');
      
      // Look for Send button
      const sendButton = page.locator('button:has-text("Send")').first();
      if (await sendButton.count() > 0) {
        console.log('📤 Found Send button, clicking...');
        await sendButton.click();
        
        // Wait for any response or loading state
        await page.waitForTimeout(3000);
        
        // Take screenshot after sending
        await page.screenshot({ path: 'chat-test-after-send.png', fullPage: true });
        
        // Check for any messages in conversation
        const messages = await page.locator('article, .message, [role="article"]').count();
        console.log(`💬 Messages found in conversation: ${messages}`);
        
        // Check for loading indicators
        const loadingIndicators = await page.locator('.animate-pulse, .animate-spin, text=Processing').count();
        console.log(`⏳ Loading indicators found: ${loadingIndicators}`);
        
      } else {
        console.log('❌ Send button not found');
      }
    } else {
      console.log('❌ Chat input field not found');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'chat-test-error.png' });
  } finally {
    await browser.close();
    console.log('🏁 Chat functionality test completed');
  }
})();