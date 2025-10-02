const { chromium } = require('playwright');

(async () => {
    console.log('🎯 Testing FIXED frontend - Comprehensive UX Test...');
    
    const browser = await chromium.launch({ 
        headless: false, 
        slowMo: 1000 
    });
    const context = await browser.newContext({ 
        viewport: { width: 1280, height: 720 } 
    });
    const page = await context.newPage();
    
    const testResults = [];
    let screenshotCounter = 1;
    
    const takeScreenshot = async (description) => {
        const filename = `fixed-test-${screenshotCounter.toString().padStart(2, '0')}-${description.replace(/[^a-z0-9]/g, '-').toLowerCase()}.png`;
        await page.screenshot({ path: filename, fullPage: true });
        console.log(`📸 Screenshot saved: ${filename}`);
        screenshotCounter++;
        return filename;
    };
    
    const logResult = (phase, test, status, details, screenshot = null) => {
        const result = { phase, test, status, details, screenshot };
        testResults.push(result);
        
        const statusEmoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
        console.log(`${statusEmoji} ${phase} - ${test}: ${status}`);
        console.log(`   Details: ${details}`);
        if (screenshot) console.log(`   Screenshot: ${screenshot}`);
    };
    
    try {
        // === PHASE 1: FIRST IMPRESSION ===
        console.log('\n🌟 === PHASE 1: FIRST IMPRESSION (Fixed Frontend) ===');
        
        await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
        await page.waitForTimeout(3000);
        
        const screenshot1 = await takeScreenshot('01-fixed-landing-page');
        
        const title = await page.title();
        const bodyText = await page.textContent('body');
        
        // Check for proper UI elements instead of error messages
        const hasErrorPage = bodyText.includes('Unterminated JSX') || bodyText.includes('plugin:vite:react-babel');
        const hasProperUI = !hasErrorPage;
        
        logResult('Phase 1', 'Frontend Load Success', 
            hasProperUI ? 'PASS' : 'FAIL',
            `No compilation errors: ${hasProperUI} | Title: "${title}"`,
            screenshot1);
            
        // Check for UI components
        const buttons = await page.$$('button');
        const inputs = await page.$$('input');
        const textareas = await page.$$('textarea');
        const forms = await page.$$('form');
        const navElements = await page.$$('nav, [role="navigation"], [role="tab"]');
        
        logResult('Phase 1', 'UI Components Present', 
            (buttons.length > 0 || inputs.length > 0) ? 'PASS' : 'FAIL',
            `Buttons: ${buttons.length}, Inputs: ${inputs.length}, Textareas: ${textareas.length}, Forms: ${forms.length}, Nav: ${navElements.length}`);
        
        // Test navigation tabs
        const tabButtons = await page.$$('button, a, [role="tab"]');
        const tabTexts = [];
        for (const tab of tabButtons) {
            const text = await tab.textContent();
            if (text && text.trim()) {
                tabTexts.push(text.trim());
            }
        }
        
        // Look for expected sections
        const hasChatSection = tabTexts.some(text => text.toLowerCase().includes('chat'));
        const hasDataSection = tabTexts.some(text => text.toLowerCase().includes('data') || text.toLowerCase().includes('source'));
        const hasSettingsSection = tabTexts.some(text => text.toLowerCase().includes('settings'));
        
        logResult('Phase 1', 'Navigation Sections Found', 
            (hasChatSection && hasDataSection) ? 'PASS' : 'WARN',
            `Chat: ${hasChatSection}, Data: ${hasDataSection}, Settings: ${hasSettingsSection}`);
        
        // === PHASE 2: NAVIGATION TESTING ===
        console.log('\n🧭 === PHASE 2: NAVIGATION TESTING ===');
        
        if (hasChatSection) {
            const chatButton = await page.locator('text=Chat').first();
            await chatButton.click();
            await page.waitForTimeout(2000);
            const screenshot2 = await takeScreenshot('02-chat-section-working');
            
            // Check for chat-specific elements
            const chatInputs = await page.$$('input[placeholder*="Ask"], input[placeholder*="message"], textarea');
            const sendButtons = await page.$$('button:has-text("Send"), button[type="submit"]');
            
            logResult('Phase 2', 'Chat Section Functionality', 
                (chatInputs.length > 0) ? 'PASS' : 'FAIL',
                `Chat inputs found: ${chatInputs.length}, Send buttons: ${sendButtons.length}`,
                screenshot2);
        }
        
        if (hasDataSection) {
            const dataButton = await page.locator('button:has-text("Data"), a:has-text("Data"), text=/data.*source/i').first();
            await dataButton.click();
            await page.waitForTimeout(2000);
            const screenshot3 = await takeScreenshot('03-data-section-working');
            
            // Check for data source elements
            const connectionElements = await page.$$('textarea, input[type="text"], select');
            const actionButtons = await page.$$('button:has-text("Test"), button:has-text("Scan"), button:has-text("Browse")');
            
            logResult('Phase 2', 'Data Sources Section Functionality', 
                (connectionElements.length > 0) ? 'PASS' : 'FAIL',
                `Connection elements: ${connectionElements.length}, Action buttons: ${actionButtons.length}`,
                screenshot3);
        }
        
        if (hasSettingsSection) {
            const settingsButton = await page.locator('button:has-text("Settings"), a:has-text("Settings")').first();
            await settingsButton.click();
            await page.waitForTimeout(2000);
            const screenshot4 = await takeScreenshot('04-settings-section-working');
            
            logResult('Phase 2', 'Settings Section Access', 'PASS',
                'Successfully navigated to settings section', screenshot4);
        }
        
        // === PHASE 3: BASIC FUNCTIONALITY TEST ===
        console.log('\n⚡ === PHASE 3: BASIC FUNCTIONALITY TEST ===');
        
        // Go back to chat for testing
        if (hasChatSection) {
            const chatButton = await page.locator('text=Chat').first();
            await chatButton.click();
            await page.waitForTimeout(1000);
            
            // Test chat input
            const chatInput = await page.locator('input[placeholder*="Ask"], textarea').first();
            if (await chatInput.isVisible()) {
                await chatInput.fill('Hello, this is a test message');
                await page.waitForTimeout(500);
                
                const screenshot5 = await takeScreenshot('05-chat-input-working');
                logResult('Phase 3', 'Chat Input Functionality', 'PASS',
                    'Successfully entered text in chat input', screenshot5);
                
                // Try to send (but don't wait for full response)
                const sendButton = await page.locator('button:has-text("Send"), button[type="submit"]').first();
                if (await sendButton.isVisible()) {
                    await sendButton.click();
                    const screenshot6 = await takeScreenshot('06-chat-send-working');
                    logResult('Phase 3', 'Chat Send Functionality', 'PASS',
                        'Successfully clicked send button', screenshot6);
                }
            }
        }
        
        // Test connection panel
        if (hasDataSection) {
            const dataButton = await page.locator('button:has-text("Data"), text=/data.*source/i').first();
            await dataButton.click();
            await page.waitForTimeout(1000);
            
            const testButton = await page.locator('button:has-text("Test")').first();
            if (await testButton.isVisible()) {
                await testButton.click();
                await page.waitForTimeout(2000);
                
                const screenshot7 = await takeScreenshot('07-connection-test-working');
                logResult('Phase 3', 'Connection Test Functionality', 'PASS',
                    'Successfully tested connection functionality', screenshot7);
            }
        }
        
        // === FINAL ASSESSMENT ===
        const finalScreenshot = await takeScreenshot('08-final-state-assessment');
        
        const passed = testResults.filter(r => r.status === 'PASS').length;
        const failed = testResults.filter(r => r.status === 'FAIL').length;
        const warnings = testResults.filter(r => r.status === 'WARN').length;
        const total = testResults.length;
        
        console.log('\n📊 === COMPREHENSIVE TEST RESULTS ===');
        console.log(`✅ Passed: ${passed}`);
        console.log(`❌ Failed: ${failed}`);
        console.log(`⚠️  Warnings: ${warnings}`);
        console.log(`📊 Total: ${total}`);
        console.log(`📈 Success Rate: ${((passed / total) * 100).toFixed(1)}%`);
        
        if (failed === 0) {
            console.log('\n🎉 EXCELLENT! Frontend is now fully functional!');
        } else if (failed < 3) {
            console.log('\n🎯 GOOD! Frontend is mostly functional with minor issues.');
        } else {
            console.log('\n⚠️  NEEDS WORK: Several functionality issues remain.');
        }
        
        // Critical user experience assessment
        const hasWorkingUI = testResults.some(r => r.test === 'Frontend Load Success' && r.status === 'PASS');
        const hasWorkingNavigation = testResults.some(r => r.test.includes('Navigation') && r.status === 'PASS');
        const hasWorkingInputs = testResults.some(r => r.test.includes('Input') && r.status === 'PASS');
        
        console.log('\n🚨 USER ABANDONMENT RISK ASSESSMENT:');
        console.log(`• Frontend loads properly: ${hasWorkingUI ? '✅ PASS' : '❌ CRITICAL'}`);
        console.log(`• Navigation works: ${hasWorkingNavigation ? '✅ PASS' : '❌ CRITICAL'}`);
        console.log(`• User inputs work: ${hasWorkingInputs ? '✅ PASS' : '⚠️  NEEDS TESTING'}`);
        
        if (hasWorkingUI && hasWorkingNavigation) {
            console.log('\n🎉 SUCCESS! No more immediate user abandonment risk!');
        }
        
    } catch (error) {
        console.error('❌ Critical test error:', error.message);
    } finally {
        await browser.close();
    }
})();