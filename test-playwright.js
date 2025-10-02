const { chromium } = require('playwright');

(async () => {
  console.log('Starting Playwright browser automation test...');
  
  // Launch browser
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  });
  
  const page = await context.newPage();
  
  try {
    // Test navigation
    console.log('Testing navigation...');
    await page.goto('https://example.com');
    
    // Test page title
    const title = await page.title();
    console.log('Page title:', title);
    
    // Test element interaction
    console.log('Testing element interaction...');
    const heading = await page.textContent('h1');
    console.log('Main heading:', heading);
    
    // Test screenshot capability
    console.log('Testing screenshot...');
    await page.screenshot({ path: 'test-screenshot.png', fullPage: true });
    console.log('Screenshot saved as test-screenshot.png');
    
    // Test PDF generation
    console.log('Testing PDF generation...');
    await page.pdf({ path: 'test-page.pdf', format: 'A4' });
    console.log('PDF saved as test-page.pdf');
    
    // Test form interaction
    console.log('Testing form interaction...');
    await page.goto('https://httpbin.org/forms/post');
    await page.fill('input[name="custname"]', 'Test User');
    await page.fill('input[name="custtel"]', '555-1234');
    await page.fill('input[name="custemail"]', 'test@example.com');
    await page.selectOption('select[name="size"]', 'large');
    
    // Test JavaScript execution
    console.log('Testing JavaScript execution...');
    const result = await page.evaluate(() => {
      return {
        url: window.location.href,
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString()
      };
    });
    console.log('JavaScript execution result:', result);
    
    console.log('All Playwright tests completed successfully!');
    
  } catch (error) {
    console.error('Test failed:', error.message);
  } finally {
    await browser.close();
  }
})();