const { chromium } = require('playwright');

(async () => {
  console.log('🔍 Testing Settings Navigation Issue...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('🌐 Navigating to main page...');
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    
    console.log('📸 Taking initial screenshot...');
    await page.screenshot({ path: 'debug-initial-state.png' });
    
    console.log('🔍 Looking for navigation elements...');
    
    // Check all possible navigation patterns
    const navElements = [
      'a[href*="settings"]',
      'button:has-text("Settings")',  
      '[data-testid="settings"]',
      'nav a:has-text("Settings")',
      '.nav-link:has-text("Settings")',
      '*:has-text("Settings")'
    ];
    
    for (const selector of navElements) {
      const count = await page.locator(selector).count();
      console.log(`${selector}: ${count} elements found`);
      
      if (count > 0) {
        const element = page.locator(selector).first();
        const text = await element.textContent();
        const href = await element.getAttribute('href');
        console.log(`  Text: "${text}", Href: "${href}"`);
      }
    }
    
    console.log('🔍 Checking entire page content for "Settings"...');
    const settingsText = await page.locator('text=Settings').count();
    console.log(`Text "Settings" found: ${settingsText} times`);
    
    if (settingsText > 0) {
      console.log('📍 Found Settings text, clicking...');
      await page.locator('text=Settings').first().click();
      await page.waitForTimeout(2000);
      
      console.log('📍 Current URL after click:', page.url());
      
      console.log('🔍 Looking for Settings page content...');
      const aiProviderText = await page.locator('text=AI Provider Settings').count();
      const ollamaConfigText = await page.locator('text=Ollama Configuration').count();
      
      console.log(`"AI Provider Settings": ${aiProviderText}`);
      console.log(`"Ollama Configuration": ${ollamaConfigText}`);
      
      await page.screenshot({ path: 'debug-settings-page.png' });
    } else {
      console.log('❌ No Settings navigation found');
    }
    
    console.log('📸 Taking final screenshot...');
    await page.screenshot({ path: 'debug-navigation-final.png' });
    
  } catch (error) {
    console.error('❌ Error during navigation test:', error);
    await page.screenshot({ path: 'debug-navigation-error.png' });
  } finally {
    await browser.close();
  }
})();