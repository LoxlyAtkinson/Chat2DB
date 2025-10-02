const { chromium } = require('playwright');

async function testSQLCoder() {
    console.log('🚀 Starting SQLCoder Model Testing...');
    
    const browser = await chromium.launch({ 
        headless: false,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const context = await browser.newContext({
        viewport: { width: 1280, height: 720 }
    });
    
    const page = await context.newPage();
    
    try {
        console.log('📋 Step 1: Navigating to Chat2DB...');
        await page.goto('http://localhost:5176');
        await page.waitForLoadState('networkidle');
        
        console.log('⚙️ Step 2: Checking current model configuration...');
        // First check the settings to see current model
        await page.click('text=Settings');
        await page.waitForTimeout(2000);
        
        // Check if SQLCoder is configured
        const modelDropdown = page.locator('select');
        if (await modelDropdown.count() > 0) {
            const currentModel = await modelDropdown.inputValue();
            console.log(`Current model: ${currentModel}`);
            
            // If not SQLCoder, try to switch to it
            if (!currentModel.includes('sqlcoder')) {
                console.log('🔄 Attempting to switch to sqlcoder model...');
                // Try to find sqlcoder option
                const options = await modelDropdown.locator('option').all();
                let sqlcoderFound = false;
                
                for (const option of options) {
                    const text = await option.textContent();
                    if (text && text.toLowerCase().includes('sqlcoder')) {
                        await modelDropdown.selectOption(text);
                        sqlcoderFound = true;
                        console.log(`✅ Switched to model: ${text}`);
                        break;
                    }
                }
                
                if (!sqlcoderFound) {
                    console.log('⚠️ SQLCoder model not found in dropdown, proceeding with current model');
                    console.log('Available models:', await Promise.all(options.map(o => o.textContent())));
                }
                
                await page.waitForTimeout(1000);
                
                // Test connection with new model
                const testButton = page.locator('button:has-text("Test Connection")');
                if (await testButton.count() > 0) {
                    console.log('🔌 Testing connection with SQLCoder...');
                    await testButton.click();
                    await page.waitForTimeout(8000);
                }
            }
        }
        
        // Check if Ollama is disconnected and try to start it
        const connectionStatus = page.locator('text=Disconnected');
        if (await connectionStatus.count() > 0) {
            console.log('⚠️ Ollama is disconnected. Attempting to start...');
            const startButton = page.locator('button:has-text("Start Ollama")');
            if (await startButton.count() > 0) {
                await startButton.click();
                console.log('🚀 Starting Ollama service...');
                await page.waitForTimeout(10000);
                
                // Test connection again after starting
                const testButton = page.locator('button:has-text("Test Connection")');
                if (await testButton.count() > 0) {
                    console.log('🔌 Re-testing connection after starting Ollama...');
                    await testButton.click();
                    await page.waitForTimeout(8000);
                }
            } else {
                console.log('❌ Start Ollama button not found. Service may need manual start.');
                console.log('💡 Please run: ollama serve');
            }
        }
        
        // Save settings before navigating to chat
        const saveButton = page.locator('button:has-text("Save Settings")');
        if (await saveButton.count() > 0) {
            console.log('💾 Saving settings...');
            await saveButton.click();
            await page.waitForTimeout(2000);
        }
        
        console.log('💬 Step 3: Navigating to Chat interface...');
        // Try direct navigation to chat page
        await page.goto('http://localhost:5176/chat');
        await page.waitForTimeout(3000);
        
        // Take a screenshot for debugging
        await page.screenshot({ path: 'debug-chat-page.png' });
        console.log('📸 Screenshot saved as debug-chat-page.png');
        
        console.log('🎯 Step 4: Testing SQL generation with critical query...');
        
        // Check if we're actually on the chat page
        const currentUrl = page.url();
        console.log('Current URL:', currentUrl);
        
        if (currentUrl.includes('Settings') || await page.locator('text=AI Provider Settings').count() > 0) {
            console.log('⚠️ Still on Settings page, clicking Chat again...');
            await page.click('text=Chat');
            await page.waitForTimeout(3000);
        }
        
        // Wait for the form to load
        try {
            await page.waitForSelector('form', { timeout: 10000 });
        } catch (e) {
            console.log('⚠️ Form not found, checking page content...');
            await page.screenshot({ path: 'debug-chat-page-2.png' });
            console.log('Page title:', await page.title());
            console.log('Current URL:', page.url());
        }
        
        // Try multiple selectors to find the input
        let chatInput = null;
        const selectors = [
            'form input[type="text"]',
            'form input',
            'input[type="text"]',
            'textarea',
            '[data-testid="chat-input"]'
        ];
        
        for (const selector of selectors) {
            try {
                chatInput = page.locator(selector);
                if (await chatInput.count() > 0) {
                    console.log(`✅ Found input with selector: ${selector}`);
                    break;
                }
            } catch (e) {
                continue;
            }
        }
        
        if (!chatInput || await chatInput.count() === 0) {
            console.log('❌ Could not find chat input element');
            const pageContent = await page.content();
            console.log('Page title:', await page.title());
            console.log('Forms found:', await page.locator('form').count());
            console.log('Inputs found:', await page.locator('input').count());
            return;
        }
        
        await chatInput.fill('How many users do I have?');
        
        console.log('📤 Step 5: Sending query and waiting for SQLCoder response...');
        await page.keyboard.press('Enter');
        
        // Wait for response with extended timeout for SQLCoder processing
        console.log('⏰ Waiting up to 3 minutes for SQLCoder response...');
        const startTime = Date.now();
        let responseReceived = false;
        
        while (!responseReceived && (Date.now() - startTime) < 180000) { // 3 minutes
            try {
                // Check for any response message
                const messages = page.locator('article');
                const messageCount = await messages.count();
                
                if (messageCount > 1) { // Original message + response
                    const lastMessage = messages.last();
                    const messageText = await lastMessage.textContent();
                    
                    console.log('📝 Response received, analyzing content...');
                    console.log('Response preview:', messageText.substring(0, 200) + '...');
                    
                    // Detailed analysis
                    const containsSQL = /SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP/i.test(messageText);
                    const containsGenericResponse = /don't have access|cannot access|I'm unable to/i.test(messageText);
                    const containsUserCount = /COUNT|users|table/i.test(messageText);
                    
                    console.log('\n🔍 SQLCODER VALIDATION RESULTS:');
                    console.log('================================');
                    console.log(`✅ Contains SQL statements: ${containsSQL}`);
                    console.log(`❌ Contains generic "no access" response: ${containsGenericResponse}`);
                    console.log(`🎯 References users/count: ${containsUserCount}`);
                    
                    if (containsSQL && !containsGenericResponse) {
                        console.log('\n🎉 SUCCESS: SQLCoder generated actual SQL instead of generic explanation!');
                        console.log('✅ Model understands it should query the database');
                        console.log('✅ SQL statement was generated');
                        
                        // Check if execution results are included
                        if (messageText.includes('result') || messageText.includes('rows') || /\d+/.test(messageText)) {
                            console.log('✅ Database query appears to have been executed');
                        }
                        
                    } else if (containsGenericResponse) {
                        console.log('\n❌ FAILURE: SQLCoder still giving generic explanations');
                        console.log('⚠️ Model does not understand it should generate SQL');
                        
                    } else if (!containsSQL) {
                        console.log('\n⚠️ PARTIAL: Response received but no clear SQL detected');
                        console.log('💡 May need further model configuration');
                    }
                    
                    console.log('\n📄 Full Response:');
                    console.log('================');
                    console.log(messageText);
                    
                    responseReceived = true;
                }
                
                await page.waitForTimeout(2000);
                
            } catch (error) {
                console.log('⏰ Waiting for response...');
                await page.waitForTimeout(5000);
            }
        }
        
        if (!responseReceived) {
            console.log('\n⏰ TIMEOUT: No response received within 3 minutes');
            console.log('🔧 Possible issues:');
            console.log('   - SQLCoder model not properly loaded');
            console.log('   - Network connectivity issues');
            console.log('   - Model configuration problems');
        }
        
    } catch (error) {
        console.error('❌ Test failed with error:', error.message);
    } finally {
        console.log('\n🏁 Test completed. Closing browser...');
        await browser.close();
    }
}

testSQLCoder().catch(console.error);