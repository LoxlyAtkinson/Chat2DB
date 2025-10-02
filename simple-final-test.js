const { chromium } = require('playwright');

async function test() {
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();
    
    try {
        console.log('Starting final test...');
        await page.goto('http://localhost:5169/chat');
        await page.waitForLoadState('networkidle');
        
        const input = page.locator('form input[type="text"]').first();
        await input.fill('SHOW TABLES');
        
        const submitButton = page.locator('button[type="submit"]').first();
        await submitButton.click();
        
        await page.waitForTimeout(45000);
        
        const messages = await page.locator('article, .message').all();
        let responseText = '';
        
        for (const msg of messages) {
            const text = await msg.textContent();
            if (text && !text.includes('You:') && !text.includes('SHOW TABLES')) {
                responseText = text;
                break;
            }
        }
        
        await page.screenshot({ path: 'final-verification.png' });
        
        console.log('Response:', responseText.substring(0, 100));
        console.log('Fixed:', !responseText.includes('Error: HTTP 502'));
        
    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await browser.close();
    }
}

test();