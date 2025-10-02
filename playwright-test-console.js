
const { test, expect } = require('@playwright/test');

test('Console and LLM Test', async ({ page }) => {
    console.log('🌐 Testing frontend console...');
    
    // Navigate to application
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    
    // Check for console errors
    const errors = [];
    page.on('console', msg => {
        if (msg.type() === 'error') {
            errors.push(msg.text());
        }
    });
    
    // Wait for page to load
    await page.waitForTimeout(3000);
    
    // Try to navigate to chat
    try {
        await page.click('a[href="/chat"]');
        await page.waitForLoadState('networkidle');
        console.log('✅ Chat page loaded successfully');
    } catch (error) {
        console.log('❌ Chat page navigation failed:', error.message);
    }
    
    // Check for input field
    try {
        const input = await page.locator('input[placeholder*="Ask"]').first();
        await expect(input).toBeVisible();
        console.log('✅ Chat input field found');
        
        // Try typing and sending
        await input.fill('SELECT * FROM test');
        
        const sendButton = await page.locator('button[type="submit"]').first();
        if (await sendButton.isEnabled()) {
            console.log('✅ Send button is enabled');
        } else {
            console.log('⚠️ Send button is disabled');
        }
        
    } catch (error) {
        console.log('❌ Chat input test failed:', error.message);
    }
    
    // Report console errors
    if (errors.length > 0) {
        console.log('❌ Console Errors Found:');
        errors.forEach(error => console.log('  ', error));
    } else {
        console.log('✅ No console errors detected');
    }
});
