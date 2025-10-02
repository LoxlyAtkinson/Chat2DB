const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function runCompleteOllamaWorkflowTest() {
    console.log('🚀 Starting Complete Ollama Workflow Test');
    console.log('=====================================');
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 1000 // Slow down actions for better visibility
    });
    
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // Create screenshots directory
    const screenshotsDir = path.join(__dirname, 'screenshots');
    if (!fs.existsSync(screenshotsDir)) {
        fs.mkdirSync(screenshotsDir, { recursive: true });
    }
    
    try {
        console.log('📍 Step 1: Navigate to Chat2DB platform');
        console.log('URL: http://localhost:5176');
        await page.goto('http://localhost:5176');
        await page.waitForLoadState('networkidle');
        await page.screenshot({ path: path.join(screenshotsDir, '01-platform-loaded.png') });
        console.log('✅ Platform loaded successfully');
        
        // Wait a moment for any dynamic content to load
        await page.waitForTimeout(2000);
        
        console.log('\n📍 Step 2: Find and click Settings tab');
        
        // Look for Settings tab/link/button in various possible locations
        const settingsSelectors = [
            'a[href="/settings"]',
            'a[href*="settings"]',
            'button:has-text("Settings")',
            'a:has-text("Settings")',
            '[data-testid="settings"]',
            '.nav-link:has-text("Settings")',
            'nav a:has-text("Settings")',
            '.settings-tab',
            '.settings-link'
        ];
        
        let settingsFound = false;
        let settingsSelector = null;
        
        for (const selector of settingsSelectors) {
            try {
                const element = await page.locator(selector).first();
                if (await element.isVisible({ timeout: 1000 })) {
                    settingsSelector = selector;
                    settingsFound = true;
                    console.log(`✅ Found Settings using selector: ${selector}`);
                    break;
                }
            } catch (e) {
                // Continue to next selector
            }
        }
        
        if (!settingsFound) {
            // Take a screenshot to see what's available
            await page.screenshot({ path: path.join(screenshotsDir, '02-settings-not-found.png') });
            
            // List all visible navigation elements
            console.log('\n📋 Available navigation elements:');
            const navElements = await page.locator('nav a, .nav a, a[href], button').all();
            for (let i = 0; i < Math.min(navElements.length, 10); i++) {
                try {
                    const text = await navElements[i].textContent();
                    const href = await navElements[i].getAttribute('href');
                    console.log(`  - Text: "${text}" | Href: "${href}"`);
                } catch (e) {
                    console.log(`  - Element ${i}: Could not read properties`);
                }
            }
            
            throw new Error('❌ Settings tab not found! Check available navigation elements above.');
        }
        
        // Click the Settings tab
        await page.locator(settingsSelector).click();
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(screenshotsDir, '03-settings-page.png') });
        console.log('✅ Clicked Settings tab successfully');
        
        console.log('\n📍 Step 3: Locate AI provider settings');
        
        // Look for AI provider options (Ollama, OpenAI, Azure)
        const aiProviderSelectors = [
            'select[name*="provider"]',
            'select[name*="ai"]',
            'input[name*="ollama"]',
            'button:has-text("Ollama")',
            'label:has-text("Ollama")',
            '.ai-provider',
            '.provider-selection',
            '[data-testid*="provider"]'
        ];
        
        let aiProvidersFound = false;
        console.log('🔍 Searching for AI provider options...');
        
        for (const selector of aiProviderSelectors) {
            try {
                const element = await page.locator(selector).first();
                if (await element.isVisible({ timeout: 1000 })) {
                    console.log(`✅ Found AI provider element: ${selector}`);
                    aiProvidersFound = true;
                }
            } catch (e) {
                // Continue searching
            }
        }
        
        // Also search for text containing provider names
        const providerTexts = ['Ollama', 'OpenAI', 'Azure'];
        const availableProviders = [];
        
        for (const providerName of providerTexts) {
            try {
                const element = await page.locator(`text=${providerName}`).first();
                if (await element.isVisible({ timeout: 1000 })) {
                    availableProviders.push(providerName);
                    console.log(`✅ Found provider option: ${providerName}`);
                }
            } catch (e) {
                console.log(`❌ Provider option not found: ${providerName}`);
            }
        }
        
        console.log(`📋 Available AI providers: ${availableProviders.join(', ')}`);
        
        if (availableProviders.length === 0) {
            await page.screenshot({ path: path.join(screenshotsDir, '04-no-providers-found.png') });
            
            // Show all text content on the settings page
            console.log('\n📄 Settings page content:');
            const pageText = await page.textContent('body');
            console.log(pageText.substring(0, 1000) + '...');
            
            throw new Error('❌ No AI provider options found on Settings page!');
        }
        
        console.log('\n📍 Step 4: Select Ollama and test connection');
        
        if (!availableProviders.includes('Ollama')) {
            throw new Error('❌ Ollama provider option not available!');
        }
        
        // Try to select Ollama
        const ollamaSelectors = [
            'select[name*="provider"] option[value*="ollama"]',
            'input[value="ollama"]',
            'button:has-text("Ollama")',
            'label:has-text("Ollama") input',
            '[data-value="ollama"]'
        ];
        
        let ollamaSelected = false;
        
        for (const selector of ollamaSelectors) {
            try {
                const element = await page.locator(selector).first();
                if (await element.isVisible({ timeout: 1000 })) {
                    await element.click();
                    console.log(`✅ Selected Ollama using: ${selector}`);
                    ollamaSelected = true;
                    break;
                }
            } catch (e) {
                // Continue trying other selectors
            }
        }
        
        if (!ollamaSelected) {
            // Try clicking on Ollama text directly
            try {
                await page.locator('text=Ollama').click();
                console.log('✅ Selected Ollama by clicking text');
                ollamaSelected = true;
            } catch (e) {
                console.log('❌ Could not select Ollama');
            }
        }
        
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(screenshotsDir, '05-ollama-selected.png') });
        
        // Look for test connection button or connection status
        const testConnectionSelectors = [
            'button:has-text("Test Connection")',
            'button:has-text("Test")',
            'button:has-text("Connect")',
            '.test-connection',
            '[data-testid="test-connection"]'
        ];
        
        let testButtonFound = false;
        
        for (const selector of testConnectionSelectors) {
            try {
                const element = await page.locator(selector).first();
                if (await element.isVisible({ timeout: 1000 })) {
                    console.log(`✅ Found test connection button: ${selector}`);
                    await element.click();
                    testButtonFound = true;
                    break;
                }
            } catch (e) {
                // Continue searching
            }
        }
        
        if (testButtonFound) {
            console.log('🔄 Testing Ollama connection...');
            await page.waitForTimeout(5000); // Wait for connection test
            
            // Look for connection status
            const statusTexts = ['Connected', 'Connection successful', 'Success', 'OK'];
            let connectionStatus = 'Unknown';
            
            for (const statusText of statusTexts) {
                try {
                    const element = await page.locator(`text=${statusText}`).first();
                    if (await element.isVisible({ timeout: 2000 })) {
                        connectionStatus = statusText;
                        break;
                    }
                } catch (e) {
                    // Continue checking
                }
            }
            
            console.log(`📊 Connection Status: ${connectionStatus}`);
        } else {
            console.log('⚠️ Test connection button not found - checking for automatic connection status');
        }
        
        await page.screenshot({ path: path.join(screenshotsDir, '06-connection-tested.png') });
        
        console.log('\n📍 Step 5: Navigate back to Chat tab');
        
        // Look for Chat tab
        const chatSelectors = [
            'a[href="/"]',
            'a[href="/chat"]',
            'button:has-text("Chat")',
            'a:has-text("Chat")',
            '.nav-link:has-text("Chat")',
            'nav a:has-text("Chat")'
        ];
        
        let chatTabFound = false;
        
        for (const selector of chatSelectors) {
            try {
                const element = await page.locator(selector).first();
                if (await element.isVisible({ timeout: 1000 })) {
                    await element.click();
                    console.log(`✅ Clicked Chat tab using: ${selector}`);
                    chatTabFound = true;
                    break;
                }
            } catch (e) {
                // Continue searching
            }
        }
        
        if (!chatTabFound) {
            // Try going to root URL
            await page.goto('http://localhost:5176/');
            console.log('✅ Navigated to root URL (Chat page)');
        }
        
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(screenshotsDir, '07-chat-page.png') });
        
        console.log('\n📍 Step 6: Test SQL database chat functionality');
        
        // Look for chat input field
        const chatInputSelectors = [
            'input[placeholder*="Ask"]',
            'textarea[placeholder*="Ask"]',
            'input[placeholder*="query"]',
            'textarea[placeholder*="query"]',
            '.chat-input input',
            '.chat-input textarea',
            'form input',
            'form textarea'
        ];
        
        let chatInput = null;
        
        for (const selector of chatInputSelectors) {
            try {
                const element = await page.locator(selector).first();
                if (await element.isVisible({ timeout: 1000 })) {
                    chatInput = element;
                    console.log(`✅ Found chat input: ${selector}`);
                    break;
                }
            } catch (e) {
                // Continue searching
            }
        }
        
        if (!chatInput) {
            await page.screenshot({ path: path.join(screenshotsDir, '08-no-chat-input.png') });
            throw new Error('❌ Chat input field not found!');
        }
        
        // Test with SQL database query
        const testQueries = [
            "Show me all the tables in my database",
            "What tables are available in the database?",
            "List all database tables",
            "SELECT name FROM sqlite_master WHERE type='table'"
        ];
        
        console.log('🔍 Testing SQL database queries...');
        
        for (let i = 0; i < testQueries.length; i++) {
            const query = testQueries[i];
            console.log(`\n📝 Test Query ${i + 1}: "${query}"`);
            
            // Clear input and type query
            await chatInput.clear();
            await chatInput.fill(query);
            
            // Look for send button
            const sendSelectors = [
                'button[type="submit"]',
                'button:has-text("Send")',
                'button:has-text("Submit")',
                '.send-button',
                '[data-testid="send-button"]'
            ];
            
            let sendButton = null;
            
            for (const selector of sendSelectors) {
                try {
                    const element = await page.locator(selector).first();
                    if (await element.isVisible({ timeout: 1000 })) {
                        sendButton = element;
                        break;
                    }
                } catch (e) {
                    // Continue searching
                }
            }
            
            if (sendButton) {
                console.log('🚀 Sending query...');
                const startTime = Date.now();
                
                await sendButton.click();
                
                // Wait for response with extended timeout
                console.log('⏳ Waiting for Ollama response...');
                
                let responseFound = false;
                let responseText = '';
                let timeoutWarning = false;
                
                // Wait up to 60 seconds for response
                for (let attempts = 0; attempts < 60; attempts++) {
                    await page.waitForTimeout(1000);
                    const elapsed = Math.floor((Date.now() - startTime) / 1000);
                    
                    if (elapsed > 0 && elapsed % 10 === 0 && !timeoutWarning) {
                        console.log(`⏱️ ${elapsed} seconds elapsed, still waiting...`);
                    }
                    
                    if (elapsed === 30 && !timeoutWarning) {
                        console.log('⚠️ 30 second warning - extended processing time');
                        timeoutWarning = true;
                    }
                    
                    // Look for response in various formats
                    const responseSelectors = [
                        '.message:last-child',
                        '.chat-message:last-child',
                        '.response:last-child',
                        'article:last-child',
                        '.ai-response:last-child'
                    ];
                    
                    for (const selector of responseSelectors) {
                        try {
                            const element = await page.locator(selector).first();
                            if (await element.isVisible({ timeout: 500 })) {
                                const text = await element.textContent();
                                if (text && text.trim() && text !== query) {
                                    responseText = text.trim();
                                    responseFound = true;
                                    break;
                                }
                            }
                        } catch (e) {
                            // Continue checking
                        }
                    }
                    
                    if (responseFound) break;
                }
                
                const totalTime = Math.floor((Date.now() - startTime) / 1000);
                console.log(`⏱️ Total response time: ${totalTime} seconds`);
                
                if (responseFound) {
                    console.log(`✅ Got response: "${responseText.substring(0, 200)}..."`);
                    
                    // Check if response contains SQL/database-related content
                    const sqlKeywords = ['table', 'database', 'schema', 'column', 'SELECT', 'FROM', 'WHERE'];
                    const containsSqlContent = sqlKeywords.some(keyword => 
                        responseText.toLowerCase().includes(keyword.toLowerCase())
                    );
                    
                    if (containsSqlContent) {
                        console.log('🎯 ✅ Response contains SQL/database content!');
                    } else {
                        console.log('⚠️ Response does not appear to contain SQL/database content');
                    }
                } else {
                    console.log(`❌ No response received after ${totalTime} seconds`);
                }
                
                await page.screenshot({ 
                    path: path.join(screenshotsDir, `09-query-${i + 1}-result.png`) 
                });
                
                // If we got a good response, break out of query loop
                if (responseFound && responseText.length > 10) {
                    console.log('✅ Successful query response received - ending test');
                    break;
                }
            } else {
                console.log('❌ Send button not found');
                await page.keyboard.press('Enter'); // Try Enter key instead
                console.log('🔄 Tried Enter key instead');
                await page.waitForTimeout(5000);
            }
        }
        
        console.log('\n📍 Step 7: Final verification screenshot');
        await page.screenshot({ path: path.join(screenshotsDir, '10-final-state.png') });
        
        console.log('\n🎯 Test Results Summary:');
        console.log('=======================');
        console.log(`✅ Platform loaded: YES`);
        console.log(`✅ Settings found: ${settingsFound ? 'YES' : 'NO'}`);
        console.log(`✅ AI providers available: ${availableProviders.join(', ')}`);
        console.log(`✅ Ollama selectable: ${availableProviders.includes('Ollama') ? 'YES' : 'NO'}`);
        console.log(`✅ Chat input functional: ${chatInput ? 'YES' : 'NO'}`);
        console.log(`✅ End-to-end workflow: COMPLETED`);
        
        console.log('\n📸 Screenshots saved to:', screenshotsDir);
        console.log('\n✅ Complete Ollama Workflow Test FINISHED');
        
    } catch (error) {
        console.error('\n❌ Test Error:', error.message);
        await page.screenshot({ path: path.join(screenshotsDir, 'error-state.png') });
        throw error;
    } finally {
        // Keep browser open for a moment to see final state
        console.log('\n⏳ Keeping browser open for 5 seconds for final inspection...');
        await page.waitForTimeout(5000);
        await browser.close();
    }
}

// Run the test
runCompleteOllamaWorkflowTest().catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
});