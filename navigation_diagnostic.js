const { chromium } = require('playwright');

async function navigationDiagnostic() {
  const browser = await chromium.launch({ headless: false, slowMo: 2000 });
  const context = await browser.newContext({ 
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  console.log('=== NAVIGATION DIAGNOSTIC TEST ===');

  try {
    // Start fresh
    console.log('\n1. LOADING APPLICATION...');
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: './diag-01-initial.png' });
    
    const initialURL = page.url();
    console.log('Initial URL:', initialURL);
    
    // Check current active navigation
    const activeNavBefore = await page.locator('[class*="bg-cyan"], [class*="ring-cyan"]').textContent().catch(() => 'None');
    console.log('Active navigation before:', activeNavBefore);
    
    // Navigate to settings
    console.log('\n2. GOING TO SETTINGS...');
    await page.click('text=Settings');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: './diag-02-settings.png' });
    
    const settingsURL = page.url();
    console.log('Settings URL:', settingsURL);
    
    const activeNavSettings = await page.locator('[class*="bg-cyan"], [class*="ring-cyan"]').textContent().catch(() => 'None');
    console.log('Active navigation in settings:', activeNavSettings);
    
    // Now try to go to chat
    console.log('\n3. TRYING TO GO TO CHAT...');
    
    // First, let's see all available nav links
    const navLinks = await page.locator('nav a').all();
    console.log(`Found ${navLinks.length} navigation links:`);
    
    for (let i = 0; i < navLinks.length; i++) {
      const link = navLinks[i];
      const text = await link.textContent();
      const href = await link.getAttribute('href');
      const classes = await link.getAttribute('class');
      console.log(`  Link ${i+1}: "${text}" -> "${href}" (classes: ${classes})`);
    }
    
    // Try clicking the Chat link specifically
    const chatLink = page.locator('nav a:has-text("Chat")');
    const chatLinkExists = await chatLink.isVisible();
    console.log(`Chat link visible: ${chatLinkExists}`);
    
    if (chatLinkExists) {
      await chatLink.click();
      await page.waitForTimeout(3000);
      await page.screenshot({ path: './diag-03-after-chat-click.png' });
      
      const chatURL = page.url();
      console.log('URL after chat click:', chatURL);
      
      const activeNavChat = await page.locator('[class*="bg-cyan"], [class*="ring-cyan"]').textContent().catch(() => 'None');
      console.log('Active navigation after chat click:', activeNavChat);
      
      // Check if chat input is present
      const chatInput = await page.locator('input[placeholder*="Ask"]').isVisible().catch(() => false);
      const welcomeText = await page.locator('text=Ready to explore').isVisible().catch(() => false);
      console.log(`Chat input visible: ${chatInput}`);
      console.log(`Welcome text visible: ${welcomeText}`);
      
      // Check what content is actually displayed
      const pageContent = await page.locator('main').textContent();
      const hasSettings = pageContent.includes('AI Provider Settings');
      const hasChat = pageContent.includes('Ready to explore your data');
      console.log(`Page contains settings content: ${hasSettings}`);
      console.log(`Page contains chat content: ${hasChat}`);
      
    } else {
      console.log('❌ Chat link not found');
    }
    
    // Try direct URL navigation as backup
    console.log('\n4. TRYING DIRECT URL NAVIGATION...');
    await page.goto('http://localhost:5176/chat');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: './diag-04-direct-url.png' });
    
    const directURL = page.url();
    console.log('URL after direct navigation:', directURL);
    
    const chatInputDirect = await page.locator('input[placeholder*="Ask"]').isVisible().catch(() => false);
    const welcomeTextDirect = await page.locator('text=Ready to explore').isVisible().catch(() => false);
    console.log(`Chat input after direct nav: ${chatInputDirect}`);
    console.log(`Welcome text after direct nav: ${welcomeTextDirect}`);
    
    if (chatInputDirect || welcomeTextDirect) {
      console.log('✅ Direct URL navigation works!');
      
      // Try to send a message
      if (chatInputDirect) {
        const input = page.locator('input[placeholder*="Ask"]').first();
        await input.fill('Show me all tables');
        await page.keyboard.press('Enter');
        console.log('✅ Message sent via direct navigation');
        await page.waitForTimeout(3000);
        await page.screenshot({ path: './diag-05-message-sent.png' });
      }
    } else {
      console.log('❌ Direct URL navigation also failed');
    }
    
  } catch (error) {
    console.error('❌ ERROR during diagnostic:', error.message);
    await page.screenshot({ path: './diag-error.png' });
  } finally {
    console.log('\n=== DIAGNOSTIC COMPLETED ===');
    await browser.close();
  }
}

navigationDiagnostic().catch(console.error);