const { chromium } = require('playwright');

async function quickTest() {
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();
    
    try {
        console.log('🚀 Quick navigation test...');
        await page.goto('http://localhost:5176/chat');
        await page.waitForTimeout(3000);
        
        await page.screenshot({ path: 'quick-chat-test.png' });
        console.log('📸 Screenshot: quick-chat-test.png');
        
        console.log('URL:', page.url());
        console.log('Title:', await page.title());
        
        const forms = await page.locator('form').count();
        const inputs = await page.locator('input').count();
        console.log('Forms found:', forms);
        console.log('Inputs found:', inputs);
        
        if (forms > 0) {
            console.log('✅ Form found on chat page');
            const input = page.locator('input').first();
            if (await input.count() > 0) {
                console.log('✅ Input found, testing...');
                await input.fill('Test message');
                console.log('✅ Input works!');
            }
        }
        
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await browser.close();
    }
}

quickTest();