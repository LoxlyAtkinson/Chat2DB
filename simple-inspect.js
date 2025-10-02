const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Starting simple UI inspection...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to the application
    console.log('📡 Navigating to Chat2DB application...');
    await page.goto('http://localhost:3000');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    console.log('📋 Current URL:', page.url());
    console.log('📋 Page title:', await page.title());

    // Take a screenshot for debugging
    await page.screenshot({ path: 'current-page.png' });
    console.log('📸 Screenshot saved as current-page.png');

    // Check if we're on login page and try to proceed
    if (page.url().includes('/login')) {
      console.log('🔑 Detected login page - looking for ways to proceed...');
      
      // Look for any buttons or links to skip login
      const buttons = await page.locator('button').all();
      console.log(`Found ${buttons.length} buttons:`);
      
      for (let i = 0; i < buttons.length; i++) {
        const text = await buttons[i].textContent();
        console.log(`  ${i + 1}. Button: "${text}"`);
      }

      const links = await page.locator('a').all();
      console.log(`Found ${links.length} links:`);
      
      for (let i = 0; i < links.length; i++) {
        const text = await links[i].textContent();
        const href = await links[i].getAttribute('href');
        console.log(`  ${i + 1}. Link: "${text}" -> "${href}"`);
      }

      // Try clicking any "Skip" or "Continue" buttons
      const skipButton = await page.locator('button:has-text("Skip"), a:has-text("Skip"), button:has-text("Continue"), a:has-text("Continue")').first();
      if (await skipButton.count() > 0) {
        console.log('🎯 Found skip/continue option, clicking...');
        await skipButton.click();
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000);
        console.log('📋 New URL after skip:', page.url());
      }

      // Try navigating directly to chat page
      if (page.url().includes('/login')) {
        console.log('🔄 Trying direct navigation to chat page...');
        await page.goto('http://localhost:3000/chat');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000);
        console.log('📋 URL after direct navigation:', page.url());
      }

      // Try navigating to home page
      if (page.url().includes('/login')) {
        console.log('🏠 Trying direct navigation to home page...');
        await page.goto('http://localhost:3000/');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000);
        console.log('📋 URL after home navigation:', page.url());
      }
    }

    // Now check what's available on the current page
    console.log('\n🔍 Inspecting current page elements...');
    
    // Look for navigation
    const navLinks = await page.locator('nav a, [role="navigation"] a, header a').all();
    console.log(`Found ${navLinks.length} navigation links:`);
    for (let i = 0; i < navLinks.length; i++) {
      const text = await navLinks[i].textContent();
      const href = await navLinks[i].getAttribute('href');
      console.log(`  ${i + 1}. "${text}" -> "${href}"`);
    }

    // Look for chat elements
    const chatInput = await page.locator('input[type="text"], textarea').first();
    if (await chatInput.count() > 0) {
      console.log('💬 Found chat input element!');
      const placeholder = await chatInput.getAttribute('placeholder');
      console.log(`   Placeholder: "${placeholder}"`);
    } else {
      console.log('❌ No chat input found');
    }

    const sendButton = await page.locator('button:has-text("Send"), button[type="submit"]').first();
    if (await sendButton.count() > 0) {
      console.log('🚀 Found send button!');
      const text = await sendButton.textContent();
      console.log(`   Button text: "${text}"`);
    } else {
      console.log('❌ No send button found');
    }

    console.log('\n✅ Inspection complete! Browser will remain open for 30 seconds...');
    await page.waitForTimeout(30000);

  } catch (error) {
    console.log('❌ Error during inspection:', error.message);
  } finally {
    await browser.close();
  }

})();