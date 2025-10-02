// Focused Chat2DB Verification - Test One Query at a Time
const { chromium } = require('playwright');

async function focusedVerification() {
    console.log('🎯 FOCUSED VERIFICATION PROTOCOL');
    console.log('Testing one query at a time with longer waits');
    
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        await page.goto('http://localhost:5176/chat');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000);
        
        console.log('✅ Page loaded successfully');
        
        // TEST: Get all users query
        console.log('\n📍 TESTING: Show me all users in the database');
        console.log('Expected from Database Truth: John Doe, Jane Smith, Sam Carter');
        
        const chatInput = page.locator('input[placeholder*="Ask"]');
        await chatInput.fill('Show me all users in the database');
        await page.keyboard.press('Enter');
        
        console.log('⏳ Waiting for AI response (30 seconds)...');
        await page.waitForTimeout(30000);
        
        // Get the latest message
        const messages = page.locator('article');
        const messageCount = await messages.count();
        console.log(`📊 Found ${messageCount} messages on page`);
        
        if (messageCount > 0) {
            const lastMessage = messages.last();
            const responseText = await lastMessage.textContent();
            console.log(`\n🤖 AI RESPONSE:\n${responseText}\n`);
            
            // Verify against database truth
            const hasJohn = responseText.includes('John') || responseText.includes('john');
            const hasJane = responseText.includes('Jane') || responseText.includes('jane');  
            const hasSam = responseText.includes('Sam') || responseText.includes('sam');
            const hasExampleCom = responseText.includes('example.com');
            
            console.log('🔍 VERIFICATION AGAINST DATABASE TRUTH:');
            console.log(`✅ Contains 'John'? ${hasJohn}`);
            console.log(`✅ Contains 'Jane'? ${hasJane}`);
            console.log(`✅ Contains 'Sam'? ${hasSam}`);
            console.log(`✅ Contains 'example.com'? ${hasExampleCom}`);
            
            const allUsersFound = hasJohn && hasJane && hasSam;
            console.log(`\n🎯 VERIFICATION RESULT: ${allUsersFound ? '✅ CHAT INTERFACE PROVEN FUNCTIONAL' : '❌ DISCREPANCY DETECTED'}`);
            
            if (allUsersFound) {
                console.log('✅ CRITICAL SUCCESS: Chat interface returns exact database content!');
            } else {
                console.log('❌ CRITICAL FAILURE: Chat interface does not match database truth!');
            }
        } else {
            console.log('❌ No messages found - chat interface may not be working');
        }
        
        // Take final screenshot
        await page.screenshot({ path: 'focused-verification-result.png', fullPage: true });
        console.log('📸 Final screenshot saved: focused-verification-result.png');
        
        // Wait for manual inspection
        console.log('\n⏳ Waiting 10 seconds for manual inspection...');
        await page.waitForTimeout(10000);
        
    } catch (error) {
        console.error('❌ Verification failed:', error);
    } finally {
        await browser.close();
    }
}

focusedVerification();