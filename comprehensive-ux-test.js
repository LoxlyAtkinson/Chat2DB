const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

class ComprehensiveUXTester {
    constructor() {
        this.browser = null;
        this.page = null;
        this.testResults = [];
        this.screenshotCounter = 1;
    }

    async initialize() {
        console.log('🚀 Starting Comprehensive UX Testing as a Brand New User...');
        this.browser = await chromium.launch({ 
            headless: false,
            slowMo: 1000 // Slow down actions to simulate real user
        });
        const context = await this.browser.newContext({
            viewport: { width: 1280, height: 720 }
        });
        this.page = await context.newPage();
    }

    async takeScreenshot(description) {
        const filename = `ux-test-${this.screenshotCounter.toString().padStart(2, '0')}-${description.toLowerCase().replace(/[^a-z0-9]/g, '-')}.png`;
        await this.page.screenshot({ path: filename, fullPage: true });
        console.log(`📸 Screenshot saved: ${filename}`);
        this.screenshotCounter++;
        return filename;
    }

    async logResult(phase, test, status, details, screenshot = null) {
        const result = {
            phase,
            test,
            status,
            details,
            screenshot,
            timestamp: new Date().toISOString()
        };
        this.testResults.push(result);
        
        const statusEmoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
        console.log(`${statusEmoji} ${phase} - ${test}: ${status}`);
        console.log(`   Details: ${details}`);
        if (screenshot) console.log(`   Screenshot: ${screenshot}`);
    }

    async waitForLoadingToComplete() {
        // Wait for any loading indicators to disappear
        try {
            await this.page.waitForFunction(() => {
                const loadingElements = document.querySelectorAll('[data-loading="true"], .loading, .spinner');
                return loadingElements.length === 0;
            }, { timeout: 5000 });
        } catch (e) {
            // Ignore timeout - continue anyway
        }
    }

    async phase1FirstImpressions() {
        console.log('\n🌟 === PHASE 1: FIRST IMPRESSIONS & NAVIGATION ===');
        
        try {
            // Navigate to the application
            await this.page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
            await this.waitForLoadingToComplete();
            
            const screenshot1 = await this.takeScreenshot('landing-page-first-impression');
            
            // Check what a new user sees immediately
            const title = await this.page.title();
            const heading = await this.page.textContent('h1').catch(() => 'No main heading found');
            const visibleText = await this.page.textContent('body').catch(() => '');
            
            // Analyze clarity of purpose
            const hasClearPurpose = visibleText.includes('database') || visibleText.includes('chat') || 
                                  visibleText.includes('query') || visibleText.includes('AI') ||
                                  visibleText.includes('data');
            
            this.logResult('Phase 1', 'Landing Page Clarity', 
                hasClearPurpose ? 'PASS' : 'FAIL',
                `Title: "${title}", Heading: "${heading}", Clear purpose: ${hasClearPurpose}`,
                screenshot1);

            // Test navigation elements
            const navElements = await this.page.$$('[role="tab"], nav a, .tab, [data-testid*="nav"]');
            const navTexts = [];
            for (const element of navElements) {
                const text = await element.textContent();
                if (text && text.trim()) navTexts.push(text.trim());
            }
            
            this.logResult('Phase 1', 'Navigation Discovery', 
                navTexts.length > 0 ? 'PASS' : 'FAIL',
                `Found navigation elements: [${navTexts.join(', ')}]`);

            // Test each navigation section
            for (const navText of navTexts) {
                try {
                    const navElement = await this.page.locator(`text="${navText}"`).first();
                    await navElement.click();
                    await this.waitForLoadingToComplete();
                    await this.page.waitForTimeout(1000);
                    
                    const screenshot = await this.takeScreenshot(`navigation-${navText.toLowerCase()}`);
                    const currentUrl = this.page.url();
                    
                    this.logResult('Phase 1', `Navigation to ${navText}`, 'PASS',
                        `Successfully navigated to section, URL: ${currentUrl}`, screenshot);
                } catch (error) {
                    this.logResult('Phase 1', `Navigation to ${navText}`, 'FAIL',
                        `Error clicking navigation: ${error.message}`);
                }
            }

            // Look for helpful instructions or guidance
            const helpElements = await this.page.$$('text=/help/i, text=/guide/i, text=/how to/i, text=/getting started/i, [placeholder], .help, .guidance');
            const helpTexts = [];
            for (const element of helpElements) {
                const text = await element.textContent() || await element.getAttribute('placeholder') || '';
                if (text.trim()) helpTexts.push(text.trim());
            }
            
            this.logResult('Phase 1', 'User Guidance Available', 
                helpTexts.length > 0 ? 'PASS' : 'WARN',
                `Found guidance elements: ${helpTexts.length > 0 ? helpTexts.join('; ') : 'No guidance found'}`);

        } catch (error) {
            this.logResult('Phase 1', 'Overall Phase 1', 'FAIL', `Critical error: ${error.message}`);
        }
    }

    async phase2DatabaseConnection() {
        console.log('\n🔌 === PHASE 2: DATABASE CONNECTION/SCANNING WORKFLOW ===');
        
        try {
            // Look for database/data source features
            await this.page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
            
            // Try to find data sources section
            const dataSourcesTab = await this.page.locator('text=/data.source/i, text=/database/i, text=/connection/i').first();
            if (await dataSourcesTab.isVisible()) {
                await dataSourcesTab.click();
                await this.waitForLoadingToComplete();
                
                const screenshot1 = await this.takeScreenshot('data-sources-page');
                
                // Look for scanning/connection features
                const scanButton = await this.page.locator('text=/scan/i, text=/add/i, text=/connect/i, [data-testid*="scan"], button:has-text("Browse")').first();
                if (await scanButton.isVisible()) {
                    await scanButton.click();
                    await this.waitForLoadingToComplete();
                    
                    const screenshot2 = await this.takeScreenshot('scan-initiated');
                    
                    this.logResult('Phase 2', 'Database Scanning Feature', 'PASS',
                        'Found and tested database scanning functionality', screenshot2);
                } else {
                    this.logResult('Phase 2', 'Database Scanning Feature', 'FAIL',
                        'Could not find scanning or connection buttons', screenshot1);
                }

                // Look for test databases
                await this.page.waitForTimeout(2000);
                const databaseList = await this.page.$$('text=/sqlite/i, text=/ecommerce/i, text=/database/i, .database-item, .connection-item');
                
                if (databaseList.length > 0) {
                    const screenshot3 = await this.takeScreenshot('databases-found');
                    this.logResult('Phase 2', 'Test Database Discovery', 'PASS',
                        `Found ${databaseList.length} database entries`, screenshot3);
                        
                    // Try to connect to the first database
                    try {
                        const firstDb = databaseList[0];
                        await firstDb.click();
                        await this.waitForLoadingToComplete();
                        
                        const screenshot4 = await this.takeScreenshot('database-connection-attempt');
                        this.logResult('Phase 2', 'Database Connection Test', 'PASS',
                            'Successfully attempted database connection', screenshot4);
                    } catch (error) {
                        this.logResult('Phase 2', 'Database Connection Test', 'FAIL',
                            `Error connecting to database: ${error.message}`);
                    }
                } else {
                    this.logResult('Phase 2', 'Test Database Discovery', 'FAIL',
                        'No databases or data sources found');
                }
            } else {
                this.logResult('Phase 2', 'Data Sources Page', 'FAIL',
                    'Could not find data sources or database section');
            }

        } catch (error) {
            this.logResult('Phase 2', 'Overall Phase 2', 'FAIL', `Critical error: ${error.message}`);
        }
    }

    async phase3BasicChatTesting() {
        console.log('\n💬 === PHASE 3: BASIC CHAT TESTING ===');
        
        try {
            // Navigate to chat section
            const chatTab = await this.page.locator('text=/chat/i, [data-testid*="chat"]').first();
            if (await chatTab.isVisible()) {
                await chatTab.click();
                await this.waitForLoadingToComplete();
            }
            
            const screenshot1 = await this.takeScreenshot('chat-page-initial');
            
            // Find the chat input
            const chatInput = await this.page.locator('input[placeholder*="message"], input[placeholder*="Ask"], textarea, [data-testid*="chat-input"]').first();
            
            if (await chatInput.isVisible()) {
                // Test simple conversational queries
                const testQueries = [
                    "Hello, what can you do?",
                    "What databases do I have?",
                    "Help me understand my data"
                ];
                
                for (let i = 0; i < testQueries.length; i++) {
                    const query = testQueries[i];
                    console.log(`Testing query ${i+1}: "${query}"`);
                    
                    await chatInput.fill(query);
                    await this.page.waitForTimeout(500);
                    
                    const screenshot2 = await this.takeScreenshot(`chat-query-${i+1}-entered`);
                    
                    // Send the message
                    const sendButton = await this.page.locator('button[type="submit"], button:has-text("Send"), [data-testid*="send"]').first();
                    if (await sendButton.isVisible()) {
                        await sendButton.click();
                        
                        // Wait for response (with timeout tracking)
                        const startTime = Date.now();
                        let responseReceived = false;
                        
                        try {
                            // Wait for response to appear
                            await this.page.waitForSelector('text=/processing/i, .message, .response, [data-testid*="message"]', { timeout: 30000 });
                            responseReceived = true;
                            
                            const elapsedTime = (Date.now() - startTime) / 1000;
                            const screenshot3 = await this.takeScreenshot(`chat-query-${i+1}-response`);
                            
                            this.logResult('Phase 3', `Chat Query ${i+1}`, 'PASS',
                                `Query: "${query}" - Response received in ${elapsedTime.toFixed(1)}s`, screenshot3);
                        } catch (timeoutError) {
                            const elapsedTime = (Date.now() - startTime) / 1000;
                            const screenshot4 = await this.takeScreenshot(`chat-query-${i+1}-timeout`);
                            
                            this.logResult('Phase 3', `Chat Query ${i+1}`, 'FAIL',
                                `Query: "${query}" - Timeout after ${elapsedTime.toFixed(1)}s`, screenshot4);
                        }
                    } else {
                        this.logResult('Phase 3', `Chat Query ${i+1}`, 'FAIL',
                            `Could not find send button for query: "${query}"`);
                    }
                    
                    await this.page.waitForTimeout(2000); // Brief pause between queries
                }
                
            } else {
                this.logResult('Phase 3', 'Chat Input Discovery', 'FAIL',
                    'Could not find chat input field', screenshot1);
            }
            
        } catch (error) {
            this.logResult('Phase 3', 'Overall Phase 3', 'FAIL', `Critical error: ${error.message}`);
        }
    }

    async phase4DatabaseQuerying() {
        console.log('\n🔍 === PHASE 4: DATABASE QUERYING (VARIOUS STYLES) ===');
        
        try {
            // Make sure we're on the chat page
            const chatTab = await this.page.locator('text=/chat/i').first();
            if (await chatTab.isVisible()) {
                await chatTab.click();
                await this.waitForLoadingToComplete();
            }
            
            const chatInput = await this.page.locator('input[placeholder*="Ask"], textarea, [data-testid*="chat-input"]').first();
            
            if (await chatInput.isVisible()) {
                const databaseQueries = [
                    { type: 'Simple', query: 'Show me all users', timeout: 15000 },
                    { type: 'Simple', query: 'List products', timeout: 15000 },
                    { type: 'Analytical', query: 'What are my top selling products?', timeout: 30000 },
                    { type: 'Analytical', query: 'How many orders did we have?', timeout: 20000 },
                    { type: 'Complex', query: 'Show me users who have made more than 2 orders', timeout: 45000 },
                    { type: 'Conversational', query: 'I want to see customer information', timeout: 25000 },
                    { type: 'Business', query: "What's our revenue by category?", timeout: 35000 }
                ];
                
                for (let i = 0; i < databaseQueries.length; i++) {
                    const { type, query, timeout } = databaseQueries[i];
                    console.log(`Testing ${type} query: "${query}"`);
                    
                    await chatInput.fill(query);
                    await this.page.waitForTimeout(500);
                    
                    const startTime = Date.now();
                    
                    // Send the message
                    const sendButton = await this.page.locator('button[type="submit"], button:has-text("Send")').first();
                    if (await sendButton.isVisible()) {
                        await sendButton.click();
                        
                        try {
                            // Look for various types of responses
                            await Promise.race([
                                this.page.waitForSelector('pre, code, table, .sql, .query-result', { timeout }),
                                this.page.waitForSelector('.error, .warning, text=/error/i', { timeout: 10000 }),
                                this.page.waitForSelector('text=/no data/i, text=/not found/i', { timeout: 10000 })
                            ]);
                            
                            const elapsedTime = (Date.now() - startTime) / 1000;
                            const screenshot = await this.takeScreenshot(`database-query-${i+1}-${type.toLowerCase()}`);
                            
                            // Check if SQL was generated and visible
                            const sqlVisible = await this.page.locator('pre, code, .sql').count() > 0;
                            const tableVisible = await this.page.locator('table, .table, .query-result').count() > 0;
                            const errorVisible = await this.page.locator('.error, text=/error/i').count() > 0;
                            
                            let status = 'PASS';
                            let details = `${type} query completed in ${elapsedTime.toFixed(1)}s`;
                            
                            if (errorVisible) {
                                status = 'WARN';
                                details += ' - Error message displayed';
                            } else if (sqlVisible || tableVisible) {
                                details += ' - Results/SQL displayed properly';
                            } else {
                                status = 'WARN';
                                details += ' - Response format unclear';
                            }
                            
                            this.logResult('Phase 4', `${type} Database Query`, status, details, screenshot);
                            
                        } catch (timeoutError) {
                            const elapsedTime = (Date.now() - startTime) / 1000;
                            const screenshot = await this.takeScreenshot(`database-query-${i+1}-timeout`);
                            
                            this.logResult('Phase 4', `${type} Database Query`, 'FAIL',
                                `Query timeout after ${elapsedTime.toFixed(1)}s: "${query}"`, screenshot);
                        }
                    }
                    
                    await this.page.waitForTimeout(1000); // Brief pause between queries
                }
            }
        } catch (error) {
            this.logResult('Phase 4', 'Overall Phase 4', 'FAIL', `Critical error: ${error.message}`);
        }
    }

    async analyzeUsabilityPainPoints() {
        console.log('\n🚨 === USABILITY PAIN POINTS ANALYSIS ===');
        
        const screenshot = await this.takeScreenshot('final-state-analysis');
        
        // Check for loading indicators
        const loadingIndicators = await this.page.$$('.loading, .spinner, [data-loading="true"]');
        this.logResult('Analysis', 'Loading Indicators Present', 
            loadingIndicators.length > 0 ? 'PASS' : 'WARN',
            `Found ${loadingIndicators.length} loading indicators`);
        
        // Check for error handling
        const errorElements = await this.page.$$('.error, .alert, .warning');
        this.logResult('Analysis', 'Error Handling UI', 
            errorElements.length > 0 ? 'PASS' : 'WARN',
            `Found ${errorElements.length} error handling elements`);
        
        // Check for help/guidance
        const helpElements = await this.page.$$('[placeholder], .help, .tooltip, text=/help/i');
        this.logResult('Analysis', 'User Guidance Elements', 
            helpElements.length > 0 ? 'PASS' : 'FAIL',
            `Found ${helpElements.length} guidance elements`);
        
        // Overall navigation clarity
        const navElements = await this.page.$$('nav, [role="navigation"], .tab, [data-testid*="nav"]');
        this.logResult('Analysis', 'Navigation Clarity', 
            navElements.length > 0 ? 'PASS' : 'FAIL',
            `Found ${navElements.length} navigation elements`, screenshot);
    }

    async generateReport() {
        console.log('\n📊 === COMPREHENSIVE UX TEST REPORT ===');
        
        const report = {
            testDate: new Date().toISOString(),
            totalTests: this.testResults.length,
            passed: this.testResults.filter(r => r.status === 'PASS').length,
            failed: this.testResults.filter(r => r.status === 'FAIL').length,
            warnings: this.testResults.filter(r => r.status === 'WARN').length,
            results: this.testResults
        };
        
        // Write detailed report
        fs.writeFileSync('comprehensive-ux-test-report.json', JSON.stringify(report, null, 2));
        
        console.log(`✅ Passed: ${report.passed}`);
        console.log(`❌ Failed: ${report.failed}`);
        console.log(`⚠️  Warnings: ${report.warnings}`);
        console.log(`📊 Total Tests: ${report.totalTests}`);
        console.log(`📈 Success Rate: ${((report.passed / report.totalTests) * 100).toFixed(1)}%`);
        
        // Identify critical pain points
        const criticalIssues = this.testResults.filter(r => 
            r.status === 'FAIL' && 
            (r.test.includes('Chat') || r.test.includes('Database') || r.test.includes('Navigation'))
        );
        
        console.log('\n🚨 CRITICAL USER EXPERIENCE ISSUES:');
        criticalIssues.forEach((issue, index) => {
            console.log(`${index + 1}. ${issue.phase} - ${issue.test}: ${issue.details}`);
        });
        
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
            await this.phase2DatabaseConnection();
            await this.phase3BasicChatTesting();
            await this.phase4DatabaseQuerying();
            await this.analyzeUsabilityPainPoints();
            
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

// Run the comprehensive test
(async () => {
    const tester = new ComprehensiveUXTester();
    const report = await tester.runFullTest();
    
    if (report) {
        console.log('\n🎯 Test completed successfully! Check the generated screenshots and report file.');
    } else {
        console.log('\n💥 Test failed to complete properly.');
    }
})();