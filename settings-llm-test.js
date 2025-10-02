const { chromium } = require('playwright');

async function testSettingsLLMWorkflow() {
    console.log('🧪 Starting Settings → L-Language Model → Chat Test');
    
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();
    
    try {
        // Step 1: Navigate to platform
        console.log('📍 Step 1: Navigating to Chat2DB platform...');
        const startTime = Date.now();
        await page.goto('http://localhost:5176');
        const loadTime = Date.now() - startTime;
        console.log(`✅ Page loaded in ${loadTime}ms`);
        
        // Step 2: Go to Settings tab
        console.log('📍 Step 2: Navigating to Settings tab...');
        await page.click('button[role="tab"]:has-text("Settings")');
        await page.waitForSelector('h2:has-text("Active connection")', { timeout: 10000 });
        console.log('✅ Settings page loaded');
        
        // Step 3: Look for L-Language models (Local Language models)
        console.log('📍 Step 3: Looking for L-Language model options...');
        
        // Check if there's a provider dropdown
        const providerSelect = await page.locator('select#provider-select');
        if (await providerSelect.count() > 0) {
            // Get all available options
            const options = await providerSelect.locator('option').allTextContents();
            console.log('🔍 Available providers:', options);
            
            // Look for local/Ollama options (L-Language models)
            const localOptions = options.filter(opt => 
                opt.toLowerCase().includes('ollama') || 
                opt.toLowerCase().includes('local') ||
                opt.toLowerCase().includes('llama') ||
                opt.toLowerCase().includes('sql')
            );
            
            if (localOptions.length === 0) {
                // Try selecting any available option for testing
                console.log('⚠️ No obvious L-Language model found, selecting first available option');
                await providerSelect.selectOption({ index: 0 });
            } else {
                console.log('🔍 Found potential L-Language models:', localOptions);
                // Select the first local model option
                const selectedOption = options.find(opt => 
                    localOptions.some(local => opt.includes(local))
                );
                if (selectedOption) {
                    await providerSelect.selectOption({ label: selectedOption });
                    console.log(`✅ Selected provider: ${selectedOption}`);
                }
            }
        }
        
        // Step 4: Connect to the model (look for connection test)
        console.log('📍 Step 4: Testing connection...');
        const testButton = await page.locator('button:has-text("Test connection")');
        if (await testButton.count() > 0) {
            const connectionTestStart = Date.now();
            await testButton.click();
            
            // Wait for connection result
            await page.waitForSelector('span[aria-live="polite"]', { timeout: 30000 });
            const connectionTime = Date.now() - connectionTestStart;
            const connectionStatus = await page.locator('span[aria-live="polite"]').textContent();
            console.log(`🔗 Connection test completed in ${connectionTime}ms: ${connectionStatus}`);
        } else {
            console.log('⚠️ No "Test connection" button found');
        }
        
        // Step 5: Go back to Chat tab
        console.log('📍 Step 5: Navigating back to Chat tab...');
        await page.click('button[role="tab"]:has-text("Chat")');
        await page.waitForSelector('h2:has-text("Conversation")', { timeout: 10000 });
        console.log('✅ Chat page loaded');
        
        // Step 6: Select a pre-made question
        console.log('📍 Step 6: Looking for pre-made questions...');
        
        // Look for example questions
        const exampleButtons = await page.locator('button:has-text("Show me"), button:has-text("Count"), button:has-text("How many")').all();
        
        if (exampleButtons.length > 0) {
            const questionText = await exampleButtons[0].textContent();
            console.log(`🎯 Found pre-made question: ${questionText}`);
            
            // Click the example question
            await exampleButtons[0].click();
            console.log('✅ Pre-made question selected');
            
            // Verify it populated the input
            const inputField = await page.locator('input[type="text"]');
            const inputValue = await inputField.inputValue();
            console.log(`📝 Input populated with: "${inputValue}"`);
        } else {
            // Fallback: manually type a test question
            console.log('⚠️ No pre-made questions found, typing manual question');
            await page.fill('input[type="text"]', 'Hello, what can you do?');
        }
        
        // Step 7: Press Send button
        console.log('📍 Step 7: Pressing Send button...');
        const sendStart = Date.now();
        await page.click('button[type="submit"]');
        
        // Monitor the response
        console.log('⏳ Waiting for response...');
        
        // Check for immediate loading feedback
        const loadingVisible = await page.locator('text=Processing').isVisible();
        if (loadingVisible) {
            console.log('✅ Loading feedback displayed immediately');
        }
        
        // Wait for response with timeout
        try {
            await page.waitForSelector('article:has-text("Assistant")', { timeout: 60000 });
            const responseTime = Date.now() - sendStart;
            
            // Get the response content
            const responseElement = await page.locator('article:has-text("Assistant")').last();
            const responseText = await responseElement.locator('p').first().textContent();
            
            console.log(`✅ Response received in ${responseTime}ms`);
            console.log(`📄 Response content: "${responseText?.substring(0, 100)}..."`);
            
            // Check if it's a cached response (should be very fast)
            if (responseTime < 2000) {
                console.log('🚀 EXCELLENT: Fast response indicates caching is working');
            } else if (responseTime < 10000) {
                console.log('✅ GOOD: Response within acceptable timeframe');
            } else {
                console.log('⚠️ SLOW: Response took longer than expected');
            }
            
        } catch (error) {
            console.log('❌ FAILED: No response received within timeout');
            
            // Check for error messages
            const errorElements = await page.locator('text=error, text=failed, text=timeout').all();
            if (errorElements.length > 0) {
                for (const element of errorElements) {
                    const errorText = await element.textContent();
                    console.log(`❌ Error found: ${errorText}`);
                }
            }
        }
        
        // Take final screenshot
        await page.screenshot({ path: 'settings-llm-test-result.png', fullPage: true });
        console.log('📸 Final screenshot saved as settings-llm-test-result.png');
        
    } catch (error) {
        console.error('❌ Test failed with error:', error.message);
        await page.screenshot({ path: 'settings-llm-test-error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

testSettingsLLMWorkflow().then(() => {
    console.log('🏁 Test completed');
}).catch(console.error);