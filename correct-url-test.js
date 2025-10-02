const { chromium } = require('playwright');

(async () => {
    console.log('🎯 Testing correct frontend URL...');
    
    const browser = await chromium.launch({ headless: false, slowMo: 1000 });
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    
    try {
        console.log('📍 Navigating to http://localhost:5173');
        await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
        await page.waitForTimeout(3000);
        
        const title = await page.title();
        console.log(`📋 Page Title: "${title}"`);
        
        const bodyText = await page.textContent('body');
        console.log(`📝 Page has content: ${bodyText.length > 0}`);
        console.log(`🔍 Contains "database": ${bodyText.toLowerCase().includes('database')}`);
        console.log(`🔍 Contains "chat": ${bodyText.toLowerCase().includes('chat')}`);
        console.log(`🔍 Contains error content: ${bodyText.includes('Unterminated JSX')}`);
        
        // Take a screenshot
        await page.screenshot({ path: 'correct-url-test.png', fullPage: true });
        console.log('📸 Screenshot saved: correct-url-test.png');
        
        // Look for actual UI elements
        const buttons = await page.$$('button');
        const inputs = await page.$$('input');
        const links = await page.$$('a');
        
        console.log(`🎛️  Found ${buttons.length} buttons`);
        console.log(`📝 Found ${inputs.length} inputs`);
        console.log(`🔗 Found ${links.length} links`);
        
        // Check for specific UI components
        const hasNavigation = await page.locator('nav, [role="navigation"]').count() > 0;
        const hasTabNavigation = await page.locator('[role="tab"], .tab').count() > 0;
        const hasForm = await page.locator('form').count() > 0;
        
        console.log(`🧭 Has navigation: ${hasNavigation}`);
        console.log(`📑 Has tab navigation: ${hasTabNavigation}`);
        console.log(`📋 Has forms: ${hasForm}`);
        
        // If we see compilation errors, log specific details
        if (bodyText.includes('Unterminated JSX') || bodyText.includes('plugin:vite:react-babel')) {
            console.log('🚨 CRITICAL: Frontend showing compilation errors instead of UI!');
            console.log('🔧 Frontend needs to be restarted or fixed');
            
            // Check the specific error details
            const errorDetails = bodyText.substring(0, 500);
            console.log(`📋 Error preview: ${errorDetails}`);
        }
        
    } catch (error) {
        console.error('❌ Error during testing:', error.message);
    } finally {
        await browser.close();
    }
})();