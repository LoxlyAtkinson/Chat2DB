const { chromium } = require('playwright');

async function testOllamaModels() {
    console.log('🚀 Starting systematic Ollama model testing...');
    
    const browser = await chromium.launch({ 
        headless: false,  // Keep browser visible for monitoring
        slowMo: 1000     // Add delay between actions for better observation
    });
    
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // Enable request/response logging
    page.on('request', request => {
        if (request.url().includes('/api/')) {
            console.log(`📤 API Request: ${request.method()} ${request.url()}`);
        }
    });
    
    page.on('response', response => {
        if (response.url().includes('/api/')) {
            console.log(`📥 API Response: ${response.status()} ${response.url()}`);
        }
    });
    
    page.on('console', msg => {
        console.log(`🌐 Browser Console: ${msg.text()}`);
    });
    
    try {
        // Navigate to the application
        console.log('📍 Navigating to application...');
        await page.goto('http://localhost:5175');
        await page.waitForLoadState('networkidle');
        
        // Test models in priority order
        const modelsToTest = [
            { name: 'sqlcoder:latest', priority: 'HIGH - Most SQL optimized' },
            { name: 'qwen2.5:7b', priority: 'HIGH - General purpose with good SQL' },
            { name: 'codellama:13b', priority: 'MEDIUM - Code specialized' },
            { name: 'llama3.1:8b', priority: 'MEDIUM - General purpose' }
        ];
        
        const testQuery = "Show me all the tables";
        const timeoutMinutes = 3;
        
        for (const model of modelsToTest) {
            console.log(`\n🧪 Testing Model: ${model.name} (${model.priority})`);
            console.log('=' .repeat(60));
            
            // Navigate to Settings
            console.log('⚙️  Navigating to Settings...');
            await page.click('nav a[href="/settings"]');
            
            // Ensure Ollama provider is selected (should be default)
            await page.waitForSelector('button:has-text("Ollama")', { timeout: 5000 });
            await page.click('button:has-text("Ollama")'); // Make sure Ollama is selected
            
            // Wait for Ollama configuration section to appear
            await page.waitForSelector('select', { timeout: 5000 });
            
            // Change model - find the select in the Ollama configuration
            console.log(`🔄 Changing model to: ${model.name}`);
            const modelSelect = page.locator('div:has-text("Model") select').last();
            await modelSelect.selectOption(model.name);
            
            // Save settings
            console.log('💾 Saving settings...');
            await page.click('button:has-text("Save Settings")');
            await page.waitForTimeout(1000);
            
            // Navigate to Chat
            console.log('💬 Navigating to Chat...');
            await page.click('nav a[href="/chat"]');
            await page.waitForSelector('form input[placeholder*="Ask"]', { timeout: 5000 });
            
            // Enter test query
            console.log(`📝 Entering query: "${testQuery}"`);
            const chatInput = page.locator('form input[placeholder*="Ask"]');
            await chatInput.fill(testQuery);
            
            // Check send button state before sending
            const sendButton = page.locator('button[type="submit"]');
            const isEnabledBefore = await sendButton.isEnabled();
            console.log(`🔘 Send button enabled before: ${isEnabledBefore}`);
            
            // Start timing
            const startTime = Date.now();
            console.log('🕐 Starting query processing...');
            
            // Send query
            await sendButton.click();
            
            // Monitor send button state after click
            await page.waitForTimeout(500);
            const isEnabledAfter = await sendButton.isEnabled();
            console.log(`🔘 Send button enabled after click: ${isEnabledAfter}`);
            
            // Wait and monitor for response with detailed logging
            let responseReceived = false;
            let processingResetCount = 0;
            let lastButtonState = isEnabledAfter;
            
            const maxWaitTime = timeoutMinutes * 60 * 1000; // 3 minutes in ms
            const checkInterval = 5000; // Check every 5 seconds
            
            console.log(`⏱️  Waiting up to ${timeoutMinutes} minutes for response...`);
            
            for (let elapsed = 0; elapsed < maxWaitTime; elapsed += checkInterval) {
                await page.waitForTimeout(checkInterval);
                
                const currentTime = Date.now();
                const elapsedSeconds = Math.floor((currentTime - startTime) / 1000);
                console.log(`⏳ Elapsed: ${elapsedSeconds}s`);
                
                // Check for response messages
                const messages = await page.locator('article').count();
                console.log(`📨 Current message count: ${messages}`);
                
                // Check send button state for processing resets
                const currentButtonState = await sendButton.isEnabled();
                if (currentButtonState !== lastButtonState) {
                    console.log(`🔄 Send button state changed: ${lastButtonState} → ${currentButtonState}`);
                    if (currentButtonState === true && lastButtonState === false) {
                        processingResetCount++;
                        console.log(`⚠️  Processing reset detected! Count: ${processingResetCount}`);
                    }
                    lastButtonState = currentButtonState;
                }
                
                // Check for AI response (looking for messages that aren't from user)
                const responseMessages = await page.locator('article').filter({ hasNotText: 'You' }).count();
                if (responseMessages > 0) {
                    console.log(`✅ AI response detected! Messages: ${responseMessages}`);
                    responseReceived = true;
                    break;
                }
                
                // Check for specific error indicators
                const errorMessages = await page.locator('text=error').count();
                if (errorMessages > 0) {
                    console.log(`❌ Error message detected`);
                    const errorText = await page.locator('text=error').first().textContent();
                    console.log(`Error details: ${errorText}`);
                    break;
                }
            }
            
            // Final results for this model
            const finalElapsed = Math.floor((Date.now() - startTime) / 1000);
            console.log(`\n📊 Results for ${model.name}:`);
            console.log(`   ⏱️  Total time: ${finalElapsed}s`);
            console.log(`   ✅ Response received: ${responseReceived}`);
            console.log(`   🔄 Processing resets: ${processingResetCount}`);
            console.log(`   🔘 Final button state: ${await sendButton.isEnabled()}`);
            
            if (responseReceived) {
                console.log(`🎉 SUCCESS: ${model.name} successfully processed the query!`);
                // Get the response text
                const responseText = await page.locator('article').filter({ hasNotText: 'You' }).first().textContent();
                console.log(`Response preview: ${responseText.substring(0, 200)}...`);
                break; // Found working model, no need to test others
            } else {
                console.log(`❌ FAILED: ${model.name} did not provide response within ${timeoutMinutes} minutes`);
            }
            
            // Clear chat for next test
            console.log('🧹 Clearing chat for next test...');
            await page.reload();
            await page.waitForLoadState('networkidle');
        }
        
    } catch (error) {
        console.error('💥 Test error:', error);
    } finally {
        console.log('🏁 Closing browser...');
        await browser.close();
    }
}

// Run the test
testOllamaModels().catch(console.error);