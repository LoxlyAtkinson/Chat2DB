const { chromium } = require('playwright');

async function debugNavigation() {
    console.log('🔍 Debugging Chat2DB Navigation');
    
    const browser = await chromium.launch({ headless: false, slowMo: 1000 });
    const page = await browser.newPage();
    
    try {
        // Navigate to platform
        console.log('📍 Navigating to Chat2DB platform...');
        await page.goto('http://localhost:5176');
        await page.waitForLoadState('networkidle');
        
        // Take initial screenshot
        await page.screenshot({ path: 'debug-initial.png', fullPage: true });
        
        // Look for any navigation elements
        console.log('🔍 Looking for navigation elements...');
        
        // Check for tabs
        const tabs = await page.locator('button[role="tab"], nav button, [data-tab], .tab').all();
        if (tabs.length > 0) {
            console.log(`📋 Found ${tabs.length} tab elements:`);
            for (let i = 0; i < tabs.length; i++) {
                const text = await tabs[i].textContent();
                const role = await tabs[i].getAttribute('role');
                console.log(`  ${i + 1}. "${text}" (role: ${role})`);
            }
        } else {
            console.log('❌ No tab elements found');
        }
        
        // Check for any button with "Settings" text
        const settingsButtons = await page.locator('button:has-text("Settings"), a:has-text("Settings")').all();
        if (settingsButtons.length > 0) {
            console.log(`⚙️ Found ${settingsButtons.length} Settings elements:`);
            for (let i = 0; i < settingsButtons.length; i++) {
                const text = await settingsButtons[i].textContent();
                console.log(`  ${i + 1}. "${text}"`);
            }
        } else {
            console.log('❌ No Settings buttons found');
        }
        
        // Look for any navigation that might be settings-related
        const navElements = await page.locator('nav, .nav, [class*="nav"]').all();
        console.log(`🧭 Found ${navElements.length} navigation elements`);
        
        // Get all visible buttons
        const allButtons = await page.locator('button:visible').all();
        console.log(`🔘 Found ${allButtons.length} visible buttons:`);
        for (let i = 0; i < Math.min(allButtons.length, 10); i++) {
            const text = await allButtons[i].textContent();
            console.log(`  ${i + 1}. "${text}"`);
        }
        
        // Look for any form elements that might be connection-related
        const connectionElements = await page.locator('input[placeholder*="connection"], textarea[placeholder*="connection"], select').all();
        console.log(`🔗 Found ${connectionElements.length} connection-related elements`);
        
        // Check page title and main headings
        const title = await page.title();
        console.log(`📄 Page title: "${title}"`);
        
        const headings = await page.locator('h1, h2, h3').all();
        console.log(`📑 Found ${headings.length} headings:`);
        for (let i = 0; i < headings.length; i++) {
            const text = await headings[i].textContent();
            console.log(`  ${i + 1}. "${text}"`);
        }
        
        await page.screenshot({ path: 'debug-final.png', fullPage: true });
        console.log('📸 Screenshots saved as debug-initial.png and debug-final.png');
        
        await page.waitForTimeout(5000); // Keep browser open for 5 seconds to see
        
    } catch (error) {
        console.error('❌ Debug failed:', error.message);
    } finally {
        await browser.close();
    }
}

debugNavigation().then(() => {
    console.log('🏁 Debug completed');
}).catch(console.error);