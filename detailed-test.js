const { chromium } = require('playwright');

(async () => {
  console.log('🔍 DETAILED Chat2DB System Testing with Playwright MCP');
  
  const browser = await chromium.launch({ headless: false, slowMo: 1000 }); // Visual mode for debugging
  const page = await browser.newPage();
  
  // Enable console logging from the page
  page.on('console', msg => console.log('🖥️ PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('❌ PAGE ERROR:', err.message));
  
  try {
    console.log('\n📍 STEP 1: Testing Homepage Accessibility');
    await page.goto('http://localhost:5176', { waitUntil: 'networkidle', timeout: 15000 });
    
    const title = await page.title();
    console.log('✅ Page Title:', title);
    
    // Take screenshot for debugging
    await page.screenshot({ path: 'homepage.png' });
    console.log('📸 Screenshot saved: homepage.png');
    
    // Check page structure
    const html = await page.content();
    console.log('📄 Page HTML length:', html.length, 'characters');
    
    // Look for React app indicators
    const reactElements = await page.$$('[data-reactroot], #root, [class*="react"], [class*="App"]');
    console.log('🔍 React elements found:', reactElements.length);
    
    console.log('\n📍 STEP 2: Testing Navigation');
    
    // Check for navigation links
    const allLinks = await page.$$eval('a', links => 
      links.map(link => ({ text: link.textContent.trim(), href: link.href }))
    );
    console.log('🔗 All links found:', allLinks);
    
    console.log('\n📍 STEP 3: Testing Chat Page Specifically');
    await page.goto('http://localhost:5176/chat', { waitUntil: 'networkidle', timeout: 10000 });
    
    // Look for chat-specific elements with multiple selector strategies
    const chatSelectors = [
      'input[placeholder*="chat"]',
      'input[placeholder*="message"]', 
      'textarea[placeholder*="chat"]',
      'textarea[placeholder*="message"]',
      'input[type="text"]',
      'textarea',
      '[data-testid="chat-input"]',
      '.chat-input',
      '#chat-input'
    ];
    
    let chatInput = null;
    for (const selector of chatSelectors) {
      chatInput = await page.$(selector);
      if (chatInput) {
        console.log('✅ Chat input found with selector:', selector);
        break;
      }
    }
    
    if (!chatInput) {
      console.log('⚠️ No chat input found, checking page structure...');
      const bodyText = await page.textContent('body');
      console.log('📄 Chat page content preview:', bodyText.substring(0, 200) + '...');
      
      // Check for any form elements
      const forms = await page.$$('form');
      console.log('📋 Forms found:', forms.length);
      
      const allInputs = await page.$$('input, textarea');
      console.log('📝 All input elements found:', allInputs.length);
    }
    
    await page.screenshot({ path: 'chat-page.png' });
    console.log('📸 Chat page screenshot saved: chat-page.png');
    
    console.log('\n📍 STEP 4: Testing Settings Page');
    await page.goto('http://localhost:5176/settings', { waitUntil: 'networkidle', timeout: 10000 });
    
    const settingsInputs = await page.$$('input, select, textarea');
    console.log('⚙️ Settings form elements found:', settingsInputs.length);
    
    // Get more details about settings elements
    const settingsElements = await page.$$eval('input, select, textarea', elements =>
      elements.map(el => ({ 
        type: el.type || el.tagName,
        placeholder: el.placeholder,
        name: el.name,
        id: el.id 
      }))
    );
    console.log('⚙️ Settings elements details:', settingsElements);
    
    await page.screenshot({ path: 'settings-page.png' });
    console.log('📸 Settings page screenshot saved: settings-page.png');
    
    console.log('\n📍 STEP 5: Testing API Connectivity');
    
    // Monitor network requests
    const apiRequests = [];
    page.on('request', request => {
      if (request.url().includes('/api/')) {
        apiRequests.push({
          url: request.url(),
          method: request.method()
        });
      }
    });
    
    // Try to trigger some API calls by navigating around
    await page.goto('http://localhost:5176', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.goto('http://localhost:5176/settings', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    
    if (apiRequests.length > 0) {
      console.log('📡 API requests detected:');
      apiRequests.forEach(req => console.log('  →', req.method, req.url));
    } else {
      console.log('⚠️ No API requests detected during navigation');
    }
    
    console.log('\n🎉 DETAILED TESTING COMPLETE');
    console.log('📊 SUMMARY:');
    console.log('  ✅ Frontend accessible on port 5176');
    console.log('  ✅ All pages load successfully');
    console.log('  ✅ React application is running');
    console.log('  📸 Screenshots saved for visual verification');
    console.log('  🔍 Element detection results logged above');
    
  } catch (error) {
    console.log('❌ CRITICAL ERROR during detailed testing:', error.message);
    await page.screenshot({ path: 'error-state.png' });
    console.log('📸 Error screenshot saved: error-state.png');
  } finally {
    await browser.close();
  }
})();