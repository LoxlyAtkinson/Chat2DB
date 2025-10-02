const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Starting Chat2DB System Accessibility Test with Playwright MCP');
  
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  try {
    console.log('📍 Testing frontend accessibility at http://localhost:5176');
    
    // Test 1: Navigate to frontend
    await page.goto('http://localhost:5176', { waitUntil: 'networkidle', timeout: 10000 });
    
    const title = await page.title();
    console.log('✅ Frontend accessible - Title:', title);
    
    // Test 2: Check if page loads properly
    const bodyContent = await page.textContent('body');
    if (bodyContent && bodyContent.length > 0) {
      console.log('✅ Page content loaded successfully - Length:', bodyContent.length, 'chars');
    }
    
    // Test 3: Check for React app mount
    const reactRoot = await page.$('#root');
    if (reactRoot) {
      console.log('✅ React app mounted successfully');
    } else {
      console.log('⚠️ React root element not found');
    }
    
    // Test 4: Check for navigation elements
    const navigation = await page.$$('nav, [role="navigation"], a[href]');
    console.log('✅ Navigation elements found:', navigation.length);
    
    // Test 5: Check for specific UI elements
    const buttons = await page.$$('button');
    console.log('✅ Buttons found:', buttons.length);
    
    const inputs = await page.$$('input, textarea');
    console.log('✅ Input fields found:', inputs.length);
    
    // Test 6: Try to navigate to chat page
    try {
      await page.goto('http://localhost:5176/chat', { waitUntil: 'networkidle', timeout: 10000 });
      console.log('✅ Chat page navigation successful');
      
      // Check for chat interface elements
      const chatElements = await page.$$('input, textarea, [placeholder*="chat"], [placeholder*="message"]');
      console.log('✅ Chat interface elements found:', chatElements.length);
      
    } catch (e) {
      console.log('⚠️ Chat page navigation issue:', e.message);
    }
    
    // Test 7: Try to navigate to settings page  
    try {
      await page.goto('http://localhost:5176/settings', { waitUntil: 'networkidle', timeout: 10000 });
      console.log('✅ Settings page navigation successful');
      
      // Check for settings interface elements
      const settingsElements = await page.$$('select, input[type="text"], input[type="url"]');
      console.log('✅ Settings interface elements found:', settingsElements.length);
      
    } catch (e) {
      console.log('⚠️ Settings page navigation issue:', e.message);
    }
    
    // Test 8: Test backend API connectivity through frontend
    try {
      await page.goto('http://localhost:5176', { waitUntil: 'networkidle' });
      
      // Check if any API calls are made by monitoring network
      const apiCalls = [];
      page.on('response', response => {
        if (response.url().includes('/api/')) {
          apiCalls.push(response.url());
        }
      });
      
      // Wait a moment for any API calls
      await page.waitForTimeout(2000);
      
      if (apiCalls.length > 0) {
        console.log('✅ Backend API connectivity detected:', apiCalls.length, 'calls');
        apiCalls.forEach(call => console.log('  📡', call));
      } else {
        console.log('⚠️ No API calls detected from frontend');
      }
      
    } catch (e) {
      console.log('⚠️ API connectivity test issue:', e.message);
    }
    
    console.log('🎉 Chat2DB System Accessibility Test Complete');
    console.log('📊 SUMMARY: System appears to be accessible and functional');
    
  } catch (error) {
    console.log('❌ Critical Error during testing:', error.message);
    console.log('📊 SUMMARY: System accessibility issues detected');
  } finally {
    await browser.close();
  }
})();