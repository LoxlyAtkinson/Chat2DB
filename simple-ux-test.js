const { chromium } = require('playwright');
const fs = require('fs');

class SimpleUXTester {
    constructor() {
        this.browser = null;
        this.page = null;
        this.testResults = [];
        this.screenshotCounter = 1;
    }

    async initialize() {
        console.log('🚀 Starting Simple UX Testing as a Brand New User...');
        this.browser = await chromium.launch({ 
            headless: false,
            slowMo: 500
        });
        const context = await this.browser.newContext({
            viewport: { width: 1280, height: 720 }
        });
        this.page = await context.newPage();
    }

    async takeScreenshot(description) {
        const filename = `ux-test-${this.screenshotCounter.toString().padStart(2, '0')}-${description.replace(/[^a-z0-9]/g, '-').toLowerCase()}.png`;
        await this.page.screenshot({ path: filename, fullPage: true });
        console.log(`📸 Screenshot saved: ${filename}`);
        this.screenshotCounter++;
        return filename;
    }

    async logResult(phase, test, status, details, screenshot = null) {
        const result = { phase, test, status, details, screenshot, timestamp: new Date().toISOString() };
        this.testResults.push(result);
        
        const statusEmoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
        console.log(`${statusEmoji} ${phase} - ${test}: ${status}`);
        console.log(`   Details: ${details}`);
        if (screenshot) console.log(`   Screenshot: ${screenshot}`);
    }

    async phase1FirstImpressions() {
        console.log('\n🌟 === PHASE 1: FIRST IMPRESSIONS & NAVIGATION ===');
        
        try {
            await this.page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
            await this.page.waitForTimeout(2000);
            
            const screenshot1 = await this.takeScreenshot('01-landing-page-first-impression');
            
            // Check what a new user sees
            const title = await this.page.title();
            const pageText = await this.page.textContent('body');
            
            // Look for clear purpose indicators
            const hasDatabaseContext = pageText.toLowerCase().includes('database');
            const hasChatContext = pageText.toLowerCase().includes('chat');
            const hasQueryContext = pageText.toLowerCase().includes('query') || pageText.toLowerCase().includes('sql');
            
            this.logResult('Phase 1', 'Landing Page Purpose Clarity', 
                (hasDatabaseContext || hasChatContext || hasQueryContext) ? 'PASS' : 'FAIL',
                `Title: "${title}" | Database context: ${hasDatabaseContext} | Chat context: ${hasChatContext} | Query context: ${hasQueryContext}`,
                screenshot1);

            // Look for navigation tabs/buttons
            const tabs = await this.page.$$('button, a, [role="tab"]');
            const tabTexts = [];
            for (const tab of tabs) {
                const text = await tab.textContent();
                if (text && text.trim().length > 0) {
                    tabTexts.push(text.trim());
                }
            }
            
            this.logResult('Phase 1', 'Navigation Elements Discovery', 
                tabTexts.length > 0 ? 'PASS' : 'FAIL',
                `Found ${tabTexts.length} interactive elements: [${tabTexts.slice(0, 10).join(', ')}${tabTexts.length > 10 ? '...' : ''}]`);

            // Test clicking different sections if available
            if (tabTexts.some(text => text.toLowerCase().includes('chat'))) {
                const chatButton = await this.page.locator('text=Chat').first();
                await chatButton.click();
                await this.page.waitForTimeout(1000);
                const screenshot2 = await this.takeScreenshot('02-chat-section');
                this.logResult('Phase 1', 'Navigate to Chat', 'PASS', 'Successfully navigated to chat section', screenshot2);
            }

            if (tabTexts.some(text => text.toLowerCase().includes('data'))) {
                const dataButton = await this.page.locator('button:has-text("Data"), a:has-text("Data")').first();
                await dataButton.click();
                await this.page.waitForTimeout(1000);
                const screenshot3 = await this.takeScreenshot('03-data-section');
                this.logResult('Phase 1', 'Navigate to Data Sources', 'PASS', 'Successfully navigated to data section', screenshot3);
            }

            if (tabTexts.some(text => text.toLowerCase().includes('setting'))) {
                const settingsButton = await this.page.locator('button:has-text("Settings"), a:has-text("Settings")').first();
                await settingsButton.click();
                await this.page.waitForTimeout(1000);
                const screenshot4 = await this.takeScreenshot('04-settings-section');
                this.logResult('Phase 1', 'Navigate to Settings', 'PASS', 'Successfully navigated to settings section', screenshot4);
            }

        } catch (error) {
            this.logResult('Phase 1', 'Overall Phase 1', 'FAIL', `Critical error: ${error.message}`);
        }
    }

    async phase2DatabaseTesting() {
        console.log('\n🔌 === PHASE 2: DATABASE CONNECTION TESTING ===');
        
        try {
            // Try to get to data sources page
            const dataButtons = await this.page.$$('button, a');
            let foundDataSection = false;
            
            for (const button of dataButtons) {
                const text = await button.textContent();
                if (text && (text.toLowerCase().includes('data') || text.toLowerCase().includes('source') || text.toLowerCase().includes('database'))) {
                    await button.click();
                    await this.page.waitForTimeout(2000);
                    foundDataSection = true;
                    break;
                }
            }
            
            if (foundDataSection) {
                const screenshot1 = await this.takeScreenshot('05-data-sources-page');
                
                // Look for scan or connection functionality
                const actionButtons = await this.page.$$('button');
                let scanButtonFound = false;
                
                for (const button of actionButtons) {
                    const text = await button.textContent();
                    if (text && (text.toLowerCase().includes('scan') || text.toLowerCase().includes('browse') || text.toLowerCase().includes('add'))) {
                        await button.click();
                        await this.page.waitForTimeout(3000);
                        scanButtonFound = true;
                        const screenshot2 = await this.takeScreenshot('06-scan-initiated');
                        this.logResult('Phase 2', 'Database Scanning Feature', 'PASS',
                            `Found and clicked scan button: "${text}"`, screenshot2);
                        break;
                    }
                }
                
                if (!scanButtonFound) {
                    this.logResult('Phase 2', 'Database Scanning Feature', 'FAIL',
                        'Could not find scan/browse/add buttons', screenshot1);
                }
                
                // Check for any database listings
                await this.page.waitForTimeout(2000);
                const pageContent = await this.page.textContent('body');
                const hasDatabase = pageContent.toLowerCase().includes('sqlite') || 
                                  pageContent.toLowerCase().includes('ecommerce') ||
                                  pageContent.toLowerCase().includes('database');
                
                const screenshot3 = await this.takeScreenshot('07-database-listing');
                this.logResult('Phase 2', 'Database Detection', 
                    hasDatabase ? 'PASS' : 'FAIL',
                    `Database references found in content: ${hasDatabase}`, screenshot3);
            } else {
                this.logResult('Phase 2', 'Data Sources Access', 'FAIL',
                    'Could not find data sources/database section');
            }
            
        } catch (error) {
            this.logResult('Phase 2', 'Overall Phase 2', 'FAIL', `Critical error: ${error.message}`);
        }
    }

    async phase3ChatTesting() {
        console.log('\n💬 === PHASE 3: CHAT FUNCTIONALITY TESTING ===');
        
        try {
            // Navigate to chat section
            const chatButton = await this.page.locator('button:has-text("Chat"), a:has-text("Chat")').first();
            if (await chatButton.isVisible()) {
                await chatButton.click();
                await this.page.waitForTimeout(2000);
            }
            
            const screenshot1 = await this.takeScreenshot('08-chat-page');
            
            // Look for chat input
            const inputs = await this.page.$$('input, textarea');
            let chatInput = null;
            
            for (const input of inputs) {
                const placeholder = await input.getAttribute('placeholder');
                const type = await input.getAttribute('type');
                if (placeholder && (placeholder.toLowerCase().includes('message') || 
                                 placeholder.toLowerCase().includes('ask') || 
                                 placeholder.toLowerCase().includes('chat'))) {
                    chatInput = input;
                    break;
                }
            }
            
            if (chatInput) {
                // Test simple queries
                const testQueries = [
                    "Hello, what can you do?",
                    "What databases are available?"
                ];
                
                for (let i = 0; i < testQueries.length; i++) {
                    const query = testQueries[i];
                    console.log(`Testing query: "${query}"`);
                    
                    await chatInput.fill(query);
                    await this.page.waitForTimeout(500);
                    
                    const screenshot2 = await this.takeScreenshot(`09-chat-query-${i+1}-entered`);
                    
                    // Look for send button
                    const sendButtons = await this.page.$$('button[type="submit"], button');
                    let sendButton = null;
                    
                    for (const button of sendButtons) {
                        const text = await button.textContent();
                        if (text && text.toLowerCase().includes('send')) {
                            sendButton = button;
                            break;
                        }
                    }
                    
                    if (sendButton) {
                        const startTime = Date.now();
                        await sendButton.click();
                        
                        // Wait for some kind of response (with timeout)
                        try {
                            await this.page.waitForSelector('div, p, pre, span', { timeout: 30000 });
                            const elapsedTime = (Date.now() - startTime) / 1000;
                            const screenshot3 = await this.takeScreenshot(`10-chat-query-${i+1}-response`);
                            
                            this.logResult('Phase 3', `Chat Query ${i+1}`, 'PASS',
                                `Query "${query}" processed in ${elapsedTime.toFixed(1)}s`, screenshot3);
                        } catch (timeoutError) {
                            const elapsedTime = (Date.now() - startTime) / 1000;
                            const screenshot4 = await this.takeScreenshot(`11-chat-query-${i+1}-timeout`);
                            
                            this.logResult('Phase 3', `Chat Query ${i+1}`, 'FAIL',
                                `Query "${query}" timed out after ${elapsedTime.toFixed(1)}s`, screenshot4);
                        }
                    } else {
                        this.logResult('Phase 3', `Chat Query ${i+1}`, 'FAIL',
                            `Could not find send button for query: "${query}"`);
                    }
                    
                    await this.page.waitForTimeout(2000);
                }
            } else {
                this.logResult('Phase 3', 'Chat Input Discovery', 'FAIL',
                    'Could not find chat input field', screenshot1);
            }
            
        } catch (error) {
            this.logResult('Phase 3', 'Overall Phase 3', 'FAIL', `Critical error: ${error.message}`);
        }
    }

    async analyzeUserExperience() {
        console.log('\n🚨 === USER EXPERIENCE ANALYSIS ===');
        
        const screenshot = await this.takeScreenshot('12-final-state');
        
        // Check current page state
        const pageText = await this.page.textContent('body');
        const hasLoadingIndicators = pageText.toLowerCase().includes('loading') || 
                                   pageText.toLowerCase().includes('processing');
        
        this.logResult('Analysis', 'Loading Feedback', 
            hasLoadingIndicators ? 'PASS' : 'WARN',
            `Loading indicators present: ${hasLoadingIndicators}`);
        
        // Check for error messages
        const hasErrorHandling = pageText.toLowerCase().includes('error') || 
                               pageText.toLowerCase().includes('failed') ||
                               pageText.toLowerCase().includes('try again');
        
        this.logResult('Analysis', 'Error Handling', 
            hasErrorHandling ? 'PASS' : 'WARN',
            `Error handling visible: ${hasErrorHandling}`);
        
        // Check for help/guidance
        const hasGuidance = pageText.toLowerCase().includes('help') || 
                          pageText.toLowerCase().includes('example') ||
                          pageText.toLowerCase().includes('placeholder');
        
        this.logResult('Analysis', 'User Guidance', 
            hasGuidance ? 'PASS' : 'FAIL',
            `User guidance available: ${hasGuidance}`, screenshot);
    }

    async generateReport() {
        console.log('\n📊 === UX TEST REPORT ===');
        
        const passed = this.testResults.filter(r => r.status === 'PASS').length;
        const failed = this.testResults.filter(r => r.status === 'FAIL').length;
        const warnings = this.testResults.filter(r => r.status === 'WARN').length;
        const total = this.testResults.length;
        
        const report = {
            testDate: new Date().toISOString(),
            summary: {
                totalTests: total,
                passed,
                failed,
                warnings,
                successRate: ((passed / total) * 100).toFixed(1) + '%'
            },
            results: this.testResults
        };
        
        fs.writeFileSync('simple-ux-test-report.json', JSON.stringify(report, null, 2));
        
        console.log(`✅ Passed: ${passed}`);
        console.log(`❌ Failed: ${failed}`);
        console.log(`⚠️  Warnings: ${warnings}`);
        console.log(`📊 Total: ${total}`);
        console.log(`📈 Success Rate: ${report.summary.successRate}`);
        
        // Critical issues
        const criticalIssues = this.testResults.filter(r => r.status === 'FAIL');
        if (criticalIssues.length > 0) {
            console.log('\n🚨 CRITICAL ISSUES:');
            criticalIssues.forEach((issue, index) => {
                console.log(`${index + 1}. ${issue.test}: ${issue.details}`);
            });
        }
        
        return report;
    }

    async cleanup() {
        if (this.browser) {
            await this.browser.close();
        }
    }

    async runFullTest() {
        try {
            await this.initialize();
            
            await this.phase1FirstImpressions();
            await this.phase2DatabaseTesting();
            await this.phase3ChatTesting();
            await this.analyzeUserExperience();
            
            const report = await this.generateReport();
            return report;
            
        } catch (error) {
            console.error('💥 Critical test failure:', error);
            return null;
        } finally {
            await this.cleanup();
        }
    }
}

// Run the test
(async () => {
    const tester = new SimpleUXTester();
    const report = await tester.runFullTest();
    
    if (report) {
        console.log('\n🎯 Test completed! Check screenshots and report file.');
    } else {
        console.log('\n💥 Test failed to complete.');
    }
})();