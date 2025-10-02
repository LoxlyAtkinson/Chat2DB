const { chromium } = require('playwright');

(async () => {
  console.log('🔍 Testing localhost:5175 with Playwright MCP');
  
  const browser = await chromium.launch({ headless: false, slowMo: 500 });
  const page = await browser.newPage();
  
  try {
    console.log('📍 Testing localhost:5175 (Backend API)');
    await page.goto('http://localhost:5175', { waitUntil: 'networkidle', timeout: 10000 });
    
    const content = await page.textContent('body');
    console.log('✅ Port 5175 Response:', content.substring(0, 200));
    
    // Test health endpoint
    await page.goto('http://localhost:5175/api/health', { waitUntil: 'networkidle' });
    const healthContent = await page.textContent('body');
    console.log('✅ Health Endpoint Response:', healthContent);
    
    await page.screenshot({ path: 'backend-5175.png' });
    console.log('📸 Backend screenshot saved');
    
  } catch (error) {
    console.log('❌ Error testing localhost:5175:', error.message);
  } finally {
    await browser.close();
  }
})();