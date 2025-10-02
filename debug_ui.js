// Debug UI Structure for Chat2DB
const { chromium } = require('playwright');

async function debugUI() {
    console.log('🔍 DEBUGGING UI STRUCTURE');
    
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        await page.goto('http://localhost:5176/chat');
        await page.waitForLoadState('networkidle');
        
        console.log('📍 Page loaded, investigating selectors...');
        
        // Take screenshot of current state
        await page.screenshot({ path: 'debug-ui-state.png', fullPage: true });
        console.log('📸 Full page screenshot saved: debug-ui-state.png');
        
        // Check for various input selectors
        const inputSelectors = [
            'input[placeholder*="Ask"]',
            'form input',
            'textarea',
            'input[type="text"]',
            'input',
            '.chat-input',
            '#chat-input',
            '[data-testid="chat-input"]'
        ];
        
        for (const selector of inputSelectors) {
            try {
                const element = await page.locator(selector).first();
                const count = await page.locator(selector).count();
                console.log(`✅ Found ${count} elements for selector: ${selector}`);
                
                if (count > 0) {
                    const placeholder = await element.getAttribute('placeholder');
                    const type = await element.getAttribute('type');
                    console.log(`   Placeholder: ${placeholder}, Type: ${type}`);
                }
            } catch (error) {
                console.log(`❌ No elements found for selector: ${selector}`);
            }
        }
        
        // Get page HTML to understand structure
        const html = await page.content();
        const inputMatches = html.match(/<input[^>]*>/g);
        const textareaMatches = html.match(/<textarea[^>]*>/g);
        
        console.log('\n📋 Found input elements in HTML:');
        if (inputMatches) {
            inputMatches.forEach((match, index) => {
                console.log(`${index + 1}: ${match}`);
            });
        }
        
        console.log('\n📋 Found textarea elements in HTML:');
        if (textareaMatches) {
            textareaMatches.forEach((match, index) => {
                console.log(`${index + 1}: ${match}`);
            });
        }
        
        // Wait for user to see the page
        console.log('\n⏳ Waiting 10 seconds for manual inspection...');
        await page.waitForTimeout(10000);
        
    } catch (error) {
        console.error('❌ Debug failed:', error);
    } finally {
        await browser.close();
    }
}

debugUI();