const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Starting UI inspection...');
  
  // Launch browser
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

    // Inspect navigation structure
    console.log('\n🧭 Inspecting navigation elements...');
    const navElements = await page.locator('nav a, .nav a, [role="navigation"] a, header a').all();
    console.log(`Found ${navElements.length} navigation links:`);
    
    for (let i = 0; i < navElements.length; i++) {
      const element = navElements[i];
      try {
        const text = await element.textContent();
        const href = await element.getAttribute('href');
        console.log(`  ${i + 1}. Text: "${text}" | Href: "${href}"`);
      } catch (e) {
        console.log(`  ${i + 1}. Error reading element: ${e.message}`);
      }
    }

    // Look for tabs or navigation with different selectors
    console.log('\n📑 Looking for tab-like elements...');
    const tabElements = await page.locator('[role="tab"], .tab, .nav-tab, button:has-text("Settings"), a:has-text("Settings"), *[class*="tab"]').all();
    console.log(`Found ${tabElements.length} tab-like elements:`);
    
    for (let i = 0; i < tabElements.length; i++) {
      const element = tabElements[i];
      try {
        const text = await element.textContent();
        const classes = await element.getAttribute('class');
        console.log(`  ${i + 1}. Text: "${text}" | Classes: "${classes}"`);
      } catch (e) {
        console.log(`  ${i + 1}. Error reading tab element: ${e.message}`);
      }
    }

    // Check for settings-related elements
    console.log('\n⚙️  Looking for Settings elements...');
    const settingsElements = await page.locator('text=/settings/i, *[class*="setting"], *[id*="setting"], button:has-text("Settings")').all();
    console.log(`Found ${settingsElements.length} settings-related elements:`);
    
    for (let i = 0; i < settingsElements.length; i++) {
      const element = settingsElements[i];
      try {
        const text = await element.textContent();
        const tag = await element.evaluate(el => el.tagName);
        const classes = await element.getAttribute('class');
        console.log(`  ${i + 1}. Tag: ${tag} | Text: "${text}" | Classes: "${classes}"`);
      } catch (e) {
        console.log(`  ${i + 1}. Error reading settings element: ${e.message}`);
      }
    }

    // Check current page structure
    console.log('\n🏗️  Page structure analysis...');
    const pageTitle = await page.title();
    console.log(`Page title: "${pageTitle}"`);

    // Look for chat-related elements to understand current page
    console.log('\n💬 Looking for chat elements...');
    const chatElements = await page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"], button:has-text("Send"), *[class*="chat"]').all();
    console.log(`Found ${chatElements.length} chat-related elements:`);
    
    for (let i = 0; i < chatElements.length; i++) {
      const element = chatElements[i];
      try {
        const tag = await element.evaluate(el => el.tagName);
        const placeholder = await element.getAttribute('placeholder');
        const text = await element.textContent();
        const classes = await element.getAttribute('class');
        console.log(`  ${i + 1}. Tag: ${tag} | Text: "${text}" | Placeholder: "${placeholder}" | Classes: "${classes}"`);
      } catch (e) {
        console.log(`  ${i + 1}. Error reading chat element: ${e.message}`);
      }
    }

    // Look for model-related inputs
    console.log('\n🤖 Looking for model configuration elements...');
    const modelElements = await page.locator('input[value*="llama"], input[placeholder*="model"], select[name*="model"], *[class*="model"]').all();
    console.log(`Found ${modelElements.length} model-related elements:`);
    
    for (let i = 0; i < modelElements.length; i++) {
      const element = modelElements[i];
      try {
        const tag = await element.evaluate(el => el.tagName);
        const value = await element.inputValue().catch(async () => await element.textContent());
        const placeholder = await element.getAttribute('placeholder');
        const classes = await element.getAttribute('class');
        console.log(`  ${i + 1}. Tag: ${tag} | Value: "${value}" | Placeholder: "${placeholder}" | Classes: "${classes}"`);
      } catch (e) {
        console.log(`  ${i + 1}. Error reading model element: ${e.message}`);
      }
    }

    console.log('\n✅ UI inspection complete!');
    console.log('🔍 Browser will remain open for manual inspection...');
    console.log('Press Ctrl+C to close when done.');
    
    // Keep browser open for manual inspection
    await new Promise(() => {});

  } catch (error) {
    console.log('❌ Error during inspection:', error.message);
  }

})();