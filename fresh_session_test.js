// Fresh Session Test - Start completely fresh
const { chromium } = require('playwright');

async function freshSessionTest() {
    console.log('🔄 FRESH SESSION TEST - Starting completely clean');
    
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        await page.goto('http://localhost:5176/chat');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(3000);
        
        console.log('✅ Fresh page loaded');
        
        // Check initial state - should be empty
        const messages = page.locator('article');
        const initialCount = await messages.count();
        console.log(`📊 Initial message count: ${initialCount}`);
        
        // Clear any existing input
        const chatInput = page.locator('input[placeholder*="Ask"]');
        await chatInput.clear();
        
        // TEST 1: Simple count query
        console.log('\n📍 TEST 1: How many users are in the database?');
        console.log('Expected: 3 (based on database truth)');
        
        await chatInput.fill('How many users are in the database?');
        await page.screenshot({ path: 'fresh-test-input.png' });
        console.log('📸 Input screenshot taken');
        
        await page.keyboard.press('Enter');
        console.log('⌨️ Enter pressed, waiting for response...');
        
        // Wait for new message to appear
        await page.waitForFunction(() => {
            const articles = document.querySelectorAll('article');
            return articles.length > 0;
        }, { timeout: 45000 });
        
        const updatedCount = await messages.count();
        console.log(`📊 Updated message count: ${updatedCount}`);
        
        if (updatedCount > initialCount) {
            const lastMessage = messages.last();
            const responseText = await lastMessage.textContent();
            console.log(`\n🤖 FRESH AI RESPONSE:\n${responseText}\n`);
            
            // Check for count of 3
            const containsThree = responseText.includes('3') || responseText.includes('three');
            const containsCount = responseText.includes('count') || responseText.includes('COUNT');
            
            console.log('🔍 VERIFICATION:');
            console.log(`✅ Contains '3'? ${containsThree}`);
            console.log(`✅ Contains 'count'? ${containsCount}`);
            console.log(`🎯 Expected: 3 users from database truth`);
            
            if (containsThree) {
                console.log('✅ SUCCESS: Fresh session returns correct count!');
            } else {
                console.log('❌ FAILURE: Fresh session does not return correct count!');
            }
        } else {
            console.log('❌ No new message appeared - chat interface not working');
        }
        
        await page.screenshot({ path: 'fresh-test-result.png', fullPage: true });
        console.log('📸 Final result screenshot saved');
        
        // Wait for inspection
        console.log('\n⏳ Waiting 15 seconds for manual inspection...');
        await page.waitForTimeout(15000);
        
    } catch (error) {
        console.error('❌ Fresh session test failed:', error);
        await page.screenshot({ path: 'fresh-test-error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

freshSessionTest();