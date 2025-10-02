const { chromium } = require('playwright');

async function testSettingsLLMWorkflow() {
    console.log('🧪 Starting Settings → L-Language Model → Chat Test');
    console.log('📝 Test Workflow: Settings Connection → Pre-made Question → Send');
    
    const browser = await chromium.launch({ headless: false, slowMo: 500 });
    const page = await browser.newPage();
    
    try {
        // Step 1: Navigate to platform
        console.log('\n📍 STEP 1: Navigating to Chat2DB platform...');
        const startTime = Date.now();
        await page.goto('http://localhost:5176');
        await page.waitForLoadState('networkidle');
        const loadTime = Date.now() - startTime;
        console.log(`✅ Page loaded in ${loadTime}ms`);
        
        // Step 2: Find the Settings/Connection section (it's on the same page)
        console.log('\n📍 STEP 2: Locating connection settings...');
        await page.waitForSelector('h2:has-text("Active connection")');
        console.log('✅ Found Active connection section');
        
        // Step 3: Look for L-Language models in the provider dropdown
        console.log('\n📍 STEP 3: Looking for L-Language model options...');
        
        const providerSelect = await page.locator('select#provider-select');
        await providerSelect.scrollIntoViewIfNeeded();
        
        // Get all available options
        const options = await providerSelect.locator('option').allTextContents();
        console.log('🔍 Available providers:', options);
        
        // Look for local/LLM options
        const currentSelection = await providerSelect.inputValue();
        console.log(`🔄 Current provider: ${currentSelection}`);
        
        // Step 4: Connect/test the connection
        console.log('\n📍 STEP 4: Testing connection...');
        const testButton = await page.locator('button:has-text("Test connection")');
        if (await testButton.isVisible()) {
            const connectionTestStart = Date.now();
            console.log('🔗 Clicking Test connection...');
            await testButton.click();
            
            // Wait for connection result with status message
            await page.waitForTimeout(2000); // Give time for status to appear
            const statusElement = await page.locator('span[aria-live="polite"]');
            let connectionStatus = '';
            if (await statusElement.isVisible()) {
                connectionStatus = await statusElement.textContent();
            }
            const connectionTime = Date.now() - connectionTestStart;
            console.log(`📊 Connection test completed in ${connectionTime}ms`);
            console.log(`📄 Status: ${connectionStatus || 'No status message'}`);
        } else {
            console.log('⚠️ Test connection button not found or not visible');
        }
        
        // Step 5: Go to the chat section (scroll down to conversation)
        console.log('\n📍 STEP 5: Locating chat interface...');
        const conversationSection = await page.locator('h2:has-text("Conversation")');
        await conversationSection.scrollIntoViewIfNeeded();
        console.log('✅ Chat interface located');
        
        // Step 6: Find and click a pre-made question
        console.log('\n📍 STEP 6: Selecting pre-made question...');
        
        // Look for the example question buttons
        const exampleButtons = await page.locator('button:has-text("Show me all"), button:has-text("What are the most"), button:has-text("How many")').all();
        
        if (exampleButtons.length > 0) {
            // Take the first example
            const selectedExample = exampleButtons[0];
            const questionText = await selectedExample.textContent();
            console.log(`🎯 Found pre-made question: ${questionText}`);
            
            await selectedExample.scrollIntoViewIfNeeded();
            await selectedExample.click();
            console.log('✅ Pre-made question clicked');
            
            // Verify it populated the input
            await page.waitForTimeout(500);
            const inputField = await page.locator('input[type="text"]');
            const inputValue = await inputField.inputValue();
            console.log(`📝 Input field now contains: "${inputValue}"`);
        } else {
            // Fallback: manually enter a test question
            console.log('⚠️ No pre-made questions found, entering manual question');
            const inputField = await page.locator('input[type="text"]');
            await inputField.fill('Hello, what can you do?');
            console.log('📝 Manual question entered');
        }
        
        // Step 7: Press Send button
        console.log('\n📍 STEP 7: Sending the question...');
        const sendStart = Date.now();
        const sendButton = await page.locator('button:has-text("Send"), button[type="submit"]');
        await sendButton.click();
        console.log('📤 Send button clicked');
        
        // Monitor the response process
        console.log('\n⏳ MONITORING RESPONSE...');
        
        // Check for immediate loading feedback
        try {
            await page.waitForSelector('text=Processing', { timeout: 5000 });
            console.log('✅ Loading feedback displayed');
        } catch {
            console.log('⚠️ No loading feedback detected');
        }
        
        // Check for elapsed time counter
        try {
            await page.waitForSelector('[class*="animate-spin"], text=Processing', { timeout: 2000 });
            console.log('🔄 Animation/spinner detected');
        } catch {
            console.log('⚠️ No loading animation detected');
        }
        
        // Wait for response
        let responseReceived = false;
        let responseTime = 0;
        let responseContent = '';
        
        try {
            console.log('⏳ Waiting for assistant response...');
            
            // Wait for bot response with generous timeout
            await page.waitForSelector('article:has-text("Assistant")', { timeout: 90000 });
            responseTime = Date.now() - sendStart;
            responseReceived = true;
            
            // Extract response content
            const responseElement = await page.locator('article:has-text("Assistant")').last();
            const responseTextElement = await responseElement.locator('p').first();
            if (await responseTextElement.isVisible()) {
                responseContent = await responseTextElement.textContent();
            }
            
            console.log(`✅ Response received in ${responseTime}ms`);
            console.log(`📄 Response preview: "${responseContent?.substring(0, 150)}..."`);
            
        } catch (error) {
            responseTime = Date.now() - sendStart;
            console.log(`❌ No response received within timeout (waited ${responseTime}ms)`);
            
            // Check for any error messages
            const errorSelectors = ['text=error', 'text=failed', 'text=timeout', '[class*="error"]', 'text=timed out'];
            for (const selector of errorSelectors) {
                const errorElements = await page.locator(selector).all();
                if (errorElements.length > 0) {
                    for (const element of errorElements) {
                        if (await element.isVisible()) {
                            const errorText = await element.textContent();
                            console.log(`❌ Error message: ${errorText}`);
                        }
                    }
                }
            }
        }
        
        // Final assessment
        console.log('\n📊 TEST RESULTS SUMMARY:');
        console.log('='*50);
        
        if (responseReceived) {
            if (responseTime < 2000) {
                console.log('🚀 EXCELLENT: Ultra-fast response (likely cached)');
            } else if (responseTime < 10000) {
                console.log('✅ GOOD: Response within acceptable time');
            } else if (responseTime < 30000) {
                console.log('⚠️ SLOW: Response took longer than ideal');
            } else {
                console.log('🐌 VERY SLOW: Response time concerning for UX');
            }
            
            if (responseContent.length > 0) {
                console.log('✅ Response contains content');
                
                // Check if it's a helpful response
                if (responseContent.toLowerCase().includes('help') || 
                    responseContent.toLowerCase().includes('assist') ||
                    responseContent.toLowerCase().includes('query') ||
                    responseContent.toLowerCase().includes('database')) {
                    console.log('✅ Response appears helpful and relevant');
                } else {
                    console.log('⚠️ Response may not be optimally helpful');
                }
            } else {
                console.log('⚠️ Response received but no content extracted');
            }
        } else {
            console.log('❌ FAILED: No response received');
        }
        
        // Take final screenshot
        await page.screenshot({ path: 'final-test-result.png', fullPage: true });
        console.log('📸 Final screenshot saved as final-test-result.png');
        
        // Keep browser open for inspection
        await page.waitForTimeout(3000);
        
    } catch (error) {
        console.error('\n❌ TEST FAILED WITH ERROR:', error.message);
        await page.screenshot({ path: 'test-error-screenshot.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

testSettingsLLMWorkflow().then(() => {
    console.log('\n🏁 TEST COMPLETED');
}).catch(console.error);