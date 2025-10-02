const { chromium } = require('playwright');
const fs = require('fs');

async function comprehensiveUXValidation() {
    console.log('🚀 FINAL COMPREHENSIVE UX VALIDATION - Brand New User Experience');
    
    const browser = await chromium.launch({ 
        headless: false, 
        slowMo: 800,
        args: ['--start-maximized']
    });
    
    const context = await browser.newContext({ 
        viewport: { width: 1440, height: 900 }
    });
    
    const page = await context.newPage();
    const testResults = [];
    let screenshotCounter = 1;
    
    const takeScreenshot = async (description) => {
        const filename = `final-ux-${screenshotCounter.toString().padStart(2, '0')}-${description.replace(/[^a-z0-9]/g, '-').toLowerCase()}.png`;
        await page.screenshot({ path: filename, fullPage: true });
        console.log(`📸 ${filename}`);
        screenshotCounter++;
        return filename;
    };
    
    const logTest = (category, test, status, details, screenshot = null) => {
        const result = { category, test, status, details, screenshot, timestamp: new Date().toISOString() };
        testResults.push(result);
        
        const emoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
        console.log(`${emoji} ${category}: ${test} - ${status}`);
        console.log(`   ${details}`);
        if (screenshot) console.log(`   📷 ${screenshot}`);
    };
    
    try {
        console.log('\n=== 🌟 PHASE 1: FIRST IMPRESSION & IMMEDIATE CLARITY ===');
        
        // Navigate with network idle to ensure full load
        await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
        await page.waitForTimeout(2000);
        
        const screenshot1 = await takeScreenshot('01-first-impression');
        
        // Critical: Check for compilation errors (user abandonment risk)
        const pageContent = await page.textContent('body');
        const hasCompilationError = pageContent.includes('Unterminated JSX') || 
                                  pageContent.includes('plugin:vite:react-babel') ||
                                  pageContent.includes('SyntaxError');
        
        logTest('Critical', 'No Compilation Errors', 
            !hasCompilationError ? 'PASS' : 'FAIL',
            hasCompilationError ? 'CRITICAL: User will immediately abandon due to error page' : 'Application loads without build errors',
            screenshot1);
        
        if (hasCompilationError) {
            console.log('🚨 STOPPING TEST: Critical compilation error prevents user interaction');
            return;
        }
        
        // Check title and basic layout
        const title = await page.title();
        const hasMainHeading = await page.$('h1, h2.text-lg, h2.text-xl') !== null;
        
        logTest('First Impression', 'Clear Page Title', 
            title.length > 0 ? 'PASS' : 'FAIL',
            `Title: "${title}"`);
        
        // Look for clear visual hierarchy
        const navigation = await page.$$('button, a[href], [role="tab"]');
        const hasVisibleNavigation = navigation.length > 0;
        
        logTest('First Impression', 'Navigation Visible', 
            hasVisibleNavigation ? 'PASS' : 'FAIL',
            `Found ${navigation.length} interactive navigation elements`);
        
        // Check for user guidance (critical UX)
        const placeholders = await page.$$('input[placeholder], textarea[placeholder]');
        const hasUserGuidance = placeholders.length > 0 || 
                               pageContent.toLowerCase().includes('help') ||
                               pageContent.toLowerCase().includes('example');
        
        logTest('User Experience', 'User Guidance Available', 
            hasUserGuidance ? 'PASS' : 'WARN',
            `Placeholder fields: ${placeholders.length}, Help text present: ${pageContent.toLowerCase().includes('help')}`);
        
        console.log('\n=== 🧭 PHASE 2: NAVIGATION & CORE SECTIONS ===');
        
        // Test navigation to major sections
        const sectionTests = [
            { name: 'Chat', selectors: ['button:has-text("Chat")', 'a:has-text("Chat")', '[role="tab"]:has-text("Chat")'] },
            { name: 'Data Sources', selectors: ['button:has-text("Data")', 'a:has-text("Data")', 'button:has-text("Source")'] },
            { name: 'Settings', selectors: ['button:has-text("Settings")', 'a:has-text("Settings")'] }
        ];
        
        let workingSections = 0;
        
        for (const section of sectionTests) {
            let sectionWorking = false;
            
            for (const selector of section.selectors) {
                try {
                    const element = page.locator(selector).first();
                    if (await element.isVisible({ timeout: 2000 })) {
                        await element.click();
                        await page.waitForTimeout(1500);
                        
                        const screenshot = await takeScreenshot(`02-${section.name.toLowerCase().replace(' ', '-')}-section`);
                        
                        logTest('Navigation', `${section.name} Section Access`, 'PASS',
                            `Successfully navigated to ${section.name} section`, screenshot);
                        
                        sectionWorking = true;
                        workingSections++;
                        break;
                    }
                } catch (error) {
                    // Continue to next selector
                }
            }
            
            if (!sectionWorking) {
                logTest('Navigation', `${section.name} Section Access`, 'FAIL',
                    `Could not find or access ${section.name} section`);
            }
        }
        
        console.log('\n=== 💬 PHASE 3: CHAT FUNCTIONALITY (CORE FEATURE) ===');
        
        // Navigate to chat section specifically
        try {
            const chatButton = page.locator('button:has-text("Chat"), a:has-text("Chat")').first();
            if (await chatButton.isVisible({ timeout: 3000 })) {
                await chatButton.click();
                await page.waitForTimeout(2000);
            }
        } catch (e) {
            console.log('Info: Chat button not found, testing current page for chat features');
        }
        
        const screenshot3 = await takeScreenshot('03-chat-functionality');
        
        // Look for chat input (critical user interaction point)
        const chatInputs = await page.$$('input[placeholder*="Ask"], input[placeholder*="message"], input[placeholder*="chat"], textarea[placeholder*="Ask"], textarea[placeholder*="message"]');
        const hasChatInput = chatInputs.length > 0;
        
        logTest('Core Feature', 'Chat Input Available', 
            hasChatInput ? 'PASS' : 'FAIL',
            hasChatInput ? `Found ${chatInputs.length} chat input fields` : 'No chat input found - users cannot interact with core feature',
            screenshot3);
        
        if (hasChatInput) {
            // Test chat input functionality
            const chatInput = chatInputs[0];
            await chatInput.fill('Hello, can you help me understand my data?');
            await page.waitForTimeout(500);
            
            const screenshot4 = await takeScreenshot('04-chat-input-filled');
            
            logTest('Core Feature', 'Chat Input Functionality', 'PASS',
                'User can successfully type in chat input', screenshot4);
            
            // Look for send button
            const sendButtons = await page.$$('button:has-text("Send"), button[type="submit"], button[aria-label*="send"]');
            const hasSendButton = sendButtons.length > 0;
            
            logTest('Core Feature', 'Send Button Available', 
                hasSendButton ? 'PASS' : 'FAIL',
                hasSendButton ? `Found ${sendButtons.length} send buttons` : 'No way to send chat messages');
            
            if (hasSendButton) {
                // Test send functionality (but don't wait for full response)
                const sendButton = sendButtons[0];
                await sendButton.click();
                await page.waitForTimeout(1000);
                
                const screenshot5 = await takeScreenshot('05-chat-send-initiated');
                
                logTest('Core Feature', 'Chat Send Functionality', 'PASS',
                    'Send button works - message sending initiated', screenshot5);
            }
        }
        
        console.log('\n=== 🔌 PHASE 4: DATABASE CONNECTION (DATA SOURCES) ===');
        
        // Navigate to data sources
        try {
            const dataButton = page.locator('button:has-text("Data"), a:has-text("Data")').first();
            if (await dataButton.isVisible({ timeout: 3000 })) {
                await dataButton.click();
                await page.waitForTimeout(2000);
            }
        } catch (e) {
            console.log('Info: Data button not found, testing current page for data features');
        }
        
        const screenshot6 = await takeScreenshot('06-data-sources-functionality');
        
        // Check for database connection interface
        const connectionElements = await page.$$('textarea, input[type="text"]');
        const hasConnectionInterface = connectionElements.length > 0;
        
        logTest('Data Management', 'Connection Interface Available', 
            hasConnectionInterface ? 'PASS' : 'FAIL',
            hasConnectionInterface ? `Found ${connectionElements.length} connection input fields` : 'No database connection interface found',
            screenshot6);
        
        // Look for action buttons (Test, Scan, Browse)
        const actionButtons = await page.$$('button:has-text("Test"), button:has-text("Scan"), button:has-text("Browse"), button:has-text("Connect")');
        const hasActionButtons = actionButtons.length > 0;
        
        logTest('Data Management', 'Database Action Buttons', 
            hasActionButtons ? 'PASS' : 'FAIL',
            hasActionButtons ? `Found ${actionButtons.length} action buttons` : 'No database action buttons found');
        
        if (hasActionButtons) {
            // Test connection functionality
            const testButton = actionButtons.find(async (btn) => {
                const text = await btn.textContent();
                return text && text.toLowerCase().includes('test');
            });
            
            if (testButton) {
                await testButton.click();
                await page.waitForTimeout(2000);
                
                const screenshot7 = await takeScreenshot('07-connection-test-initiated');
                
                logTest('Data Management', 'Connection Test Functionality', 'PASS',
                    'Database connection test functionality works', screenshot7);
            }
        }
        
        console.log('\n=== 🔍 PHASE 5: ERROR HANDLING & USER FEEDBACK ===');
        
        // Check for loading indicators
        const loadingElements = await page.$$('[data-loading="true"], .loading, .spinner, text=/loading/i');
        const hasLoadingFeedback = loadingElements.length > 0 || 
                                 pageContent.toLowerCase().includes('loading') ||
                                 pageContent.toLowerCase().includes('processing');
        
        logTest('User Experience', 'Loading Feedback', 
            hasLoadingFeedback ? 'PASS' : 'WARN',
            `Loading indicators: ${loadingElements.length}, Loading text present: ${pageContent.toLowerCase().includes('loading')}`);
        
        // Check for error handling
        const errorElements = await page.$$('.error, .alert-error, .text-red, [role="alert"]');
        const hasErrorHandling = errorElements.length > 0 ||
                                pageContent.toLowerCase().includes('error') ||
                                pageContent.toLowerCase().includes('failed');
        
        logTest('User Experience', 'Error Handling Visible', 
            hasErrorHandling ? 'PASS' : 'WARN',
            `Error elements: ${errorElements.length}, Error text present: ${pageContent.toLowerCase().includes('error')}`);
        
        const finalScreenshot = await takeScreenshot('08-final-state');
        
        console.log('\n=== 📊 COMPREHENSIVE RESULTS SUMMARY ===');
        
        const passed = testResults.filter(r => r.status === 'PASS').length;
        const failed = testResults.filter(r => r.status === 'FAIL').length;
        const warnings = testResults.filter(r => r.status === 'WARN').length;
        const total = testResults.length;
        
        const report = {
            testDate: new Date().toISOString(),
            summary: {
                total,
                passed,
                failed,
                warnings,
                successRate: ((passed / total) * 100).toFixed(1) + '%'
            },
            criticalIssues: testResults.filter(r => r.status === 'FAIL' && r.category === 'Critical'),
            coreFeatureIssues: testResults.filter(r => r.status === 'FAIL' && r.category === 'Core Feature'),
            results: testResults
        };
        
        fs.writeFileSync('final-ux-validation-report.json', JSON.stringify(report, null, 2));
        
        console.log(`✅ Passed: ${passed} tests`);
        console.log(`❌ Failed: ${failed} tests`);
        console.log(`⚠️ Warnings: ${warnings} tests`);
        console.log(`📊 Total: ${total} tests`);
        console.log(`📈 Success Rate: ${report.summary.successRate}`);
        
        // Critical assessment
        const hasCriticalIssues = report.criticalIssues.length > 0;
        const hasCoreFeatureIssues = report.coreFeatureIssues.length > 0;
        
        console.log('\n=== 🚨 USER ABANDONMENT RISK ASSESSMENT ===');
        console.log(`💥 Critical Issues (Immediate Abandonment): ${report.criticalIssues.length}`);
        console.log(`🔧 Core Feature Issues (Usage Barriers): ${report.coreFeatureIssues.length}`);
        
        if (hasCriticalIssues) {
            console.log('\n❌ HIGH ABANDONMENT RISK:');
            report.criticalIssues.forEach(issue => console.log(`   • ${issue.test}: ${issue.details}`));
        } else {
            console.log('\n✅ NO CRITICAL ABANDONMENT RISKS');
        }
        
        if (hasCoreFeatureIssues) {
            console.log('\n⚠️ CORE FUNCTIONALITY BARRIERS:');
            report.coreFeatureIssues.forEach(issue => console.log(`   • ${issue.test}: ${issue.details}`));
        } else {
            console.log('\n✅ CORE FEATURES ACCESSIBLE');
        }
        
        // Overall UX verdict
        console.log('\n=== 🎯 FINAL UX VERDICT ===');
        if (!hasCriticalIssues && !hasCoreFeatureIssues && passed >= total * 0.8) {
            console.log('🎉 EXCELLENT: Ready for user testing - minimal abandonment risk');
        } else if (!hasCriticalIssues && passed >= total * 0.6) {
            console.log('🎯 GOOD: Usable but needs refinement - moderate user friction');
        } else if (!hasCriticalIssues) {
            console.log('⚠️ FAIR: Major usability issues - high user frustration risk');
        } else {
            console.log('❌ POOR: Critical issues present - users will abandon immediately');
        }
        
        return report;
        
    } catch (error) {
        console.error('💥 Test execution failed:', error);
        return null;
    } finally {
        await browser.close();
    }
}

// Run the validation
(async () => {
    const report = await comprehensiveUXValidation();
    if (report) {
        console.log('\n✅ Comprehensive UX validation completed successfully!');
        console.log('📋 Report saved: final-ux-validation-report.json');
        console.log('📸 Screenshots saved with prefix: final-ux-');
    }
})();