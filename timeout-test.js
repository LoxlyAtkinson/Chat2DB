const { chromium } = require('playwright');

async function runSqlDatabaseTimeoutTest() {
    console.log('🚀 Starting SQL Database Timeout Test with 180-second configuration');
    console.log('=' .repeat(80));
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 1000  // Slow down for better observation
    });
    
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // Monitor network requests
    const networkLogs = [];
    page.on('request', request => {
        if (request.url().includes('/api/') || request.url().includes('chat')) {
            networkLogs.push({
                time: new Date().toISOString(),
                method: request.method(),
                url: request.url(),
                type: 'REQUEST'
            });
            console.log(`🌐 REQUEST: ${request.method()} ${request.url()}`);
        }
    });
    
    page.on('response', async response => {
        if (response.url().includes('/api/') || response.url().includes('chat')) {
            networkLogs.push({
                time: new Date().toISOString(),
                method: response.request().method(),
                url: response.url(),
                status: response.status(),
                type: 'RESPONSE'
            });
            console.log(`📡 RESPONSE: ${response.status()} ${response.url()}`);
            
            // Log response content for API calls
            if (response.url().includes('/api/Chat') && response.status() !== 200) {
                try {
                    const responseText = await response.text();
                    console.log(`❌ ERROR RESPONSE: ${responseText}`);
                } catch (e) {
                    console.log(`❌ Could not read error response: ${e.message}`);
                }
            }
        }
    });
    
    // Monitor console messages
    page.on('console', msg => {
        console.log(`🖥️  BROWSER: ${msg.type().toUpperCase()} ${msg.text()}`);
    });
    
    let startTime = Date.now(); // Declare at function scope
    
    try {
        console.log('\n📍 Step 1: Navigate to Chat2DB');
        await page.goto('http://localhost:5178', { waitUntil: 'networkidle' });
        
        // Take screenshot of initial state
        await page.screenshot({ path: 'test-initial.png', fullPage: true });
        
        console.log('\n📍 Step 2: Navigate to Chat interface');
        await page.click('text=Chat');
        await page.waitForURL('**/chat');
        
        // Verify we're on the chat page
        const chatTitle = await page.textContent('h1');
        console.log(`✅ Chat page loaded: ${chatTitle}`);
        
        console.log('\n📍 Step 3: Locate chat input');
        const chatInput = await page.waitForSelector('form input[placeholder*="Ask"]', { timeout: 10000 });
        
        console.log('\n📍 Step 4: Enter SQL database query');
        const testQuery = "Show me all the tables in my database";
        await chatInput.fill(testQuery);
        console.log(`💬 Query entered: "${testQuery}"`);
        
        console.log('\n📍 Step 5: Submit query and start monitoring');
        const startTime = Date.now();
        
        await page.click('button[type="submit"]');
        console.log(`⏰ Query submitted at: ${new Date().toISOString()}`);
        
        // Monitor processing states
        let processingStates = [];
        let resetDetected = false;
        let responseReceived = false;
        let actualResponse = '';
        
        console.log('\n📍 Step 6: Monitor processing for up to 3 minutes');
        console.log('Watching for:');
        console.log('- Processing indicators');
        console.log('- Timeout warnings');  
        console.log('- State resets');
        console.log('- Actual Ollama responses');
        console.log('- Network errors');
        
        // Wait and monitor for up to 4 minutes (giving extra buffer)
        const maxWaitTime = 4 * 60 * 1000; // 4 minutes
        const checkInterval = 2000; // Check every 2 seconds
        
        for (let elapsed = 0; elapsed < maxWaitTime; elapsed += checkInterval) {
            await page.waitForTimeout(checkInterval);
            
            const currentTime = Date.now();
            const elapsedSeconds = Math.round((currentTime - startTime) / 1000);
            
            // Check for processing indicators
            const processingElement = await page.$('.animate-spin, [class*="processing"], [class*="loading"]');
            const isProcessing = processingElement !== null;
            
            // Check for messages
            const messages = await page.$$eval('[class*="message"], article', elements => 
                elements.map(el => el.textContent?.trim()).filter(text => text && text.length > 0)
            );
            
            // Check for error states
            const errorElements = await page.$$eval('[class*="error"], [class*="warning"]', elements =>
                elements.map(el => el.textContent?.trim()).filter(text => text && text.length > 0)
            );
            
            // Log current state
            console.log(`⏱️  ${elapsedSeconds}s - Processing: ${isProcessing ? '✅' : '❌'} | Messages: ${messages.length} | Errors: ${errorElements.length}`);
            
            if (messages.length > 0) {
                const latestMessage = messages[messages.length - 1];
                if (latestMessage !== actualResponse && latestMessage.length > 50) {
                    actualResponse = latestMessage;
                    console.log(`📝 NEW MESSAGE: ${latestMessage.substring(0, 200)}...`);
                }
            }
            
            // Check if we got a real response (not just processing messages)
            if (messages.some(msg => 
                msg.toLowerCase().includes('table') || 
                msg.toLowerCase().includes('sql') ||
                msg.toLowerCase().includes('select') ||
                msg.toLowerCase().includes('database')
            )) {
                responseReceived = true;
                console.log(`✅ REAL RESPONSE DETECTED at ${elapsedSeconds}s`);
                break;
            }
            
            // Check for processing reset (bad sign)
            if (isProcessing && processingStates.length > 5 && !processingStates.slice(-3).every(state => state)) {
                resetDetected = true;
                console.log(`⚠️  PROCESSING RESET DETECTED at ${elapsedSeconds}s`);
            }
            
            processingStates.push(isProcessing);
            
            // Break if we detect errors that indicate failure
            if (errorElements.some(error => 
                error.toLowerCase().includes('502') || 
                error.toLowerCase().includes('bad gateway') ||
                error.toLowerCase().includes('timeout')
            )) {
                console.log(`❌ ERROR DETECTED: ${errorElements.join('; ')}`);
                break;
            }
        }
        
        const finalElapsedTime = Math.round((Date.now() - startTime) / 1000);
        
        console.log('\n📍 Step 7: Final Results Analysis');
        console.log('=' .repeat(80));
        
        // Get final state
        const finalMessages = await page.$$eval('[class*="message"], article', elements => 
            elements.map(el => el.textContent?.trim()).filter(text => text && text.length > 0)
        );
        
        const finalErrors = await page.$$eval('[class*="error"], [class*="warning"]', elements =>
            elements.map(el => el.textContent?.trim()).filter(text => text && text.length > 0)
        );
        
        // Take final screenshot
        await page.screenshot({ path: 'test-final.png', fullPage: true });
        
        console.log(`📊 FINAL TEST RESULTS:`);
        console.log(`⏰ Total Processing Time: ${finalElapsedTime} seconds`);
        console.log(`🔄 Processing States: ${processingStates.length} checks`);
        console.log(`💬 Total Messages: ${finalMessages.length}`);
        console.log(`❌ Error Messages: ${finalErrors.length}`);
        console.log(`🌐 Network Calls: ${networkLogs.length}`);
        
        // SUCCESS CRITERIA EVALUATION
        console.log('\n🎯 SUCCESS CRITERIA EVALUATION:');
        
        const successCriteria = {
            'Processing continues without resetting': !resetDetected,
            'Ollama responds within 3 minutes': responseReceived && finalElapsedTime <= 180,
            'Response contains database information': finalMessages.some(msg => 
                msg.toLowerCase().includes('table') || 
                msg.toLowerCase().includes('database') ||
                msg.toLowerCase().includes('sql')
            ),
            'No 502 Bad Gateway errors': !finalErrors.some(err => err.includes('502')),
            'SQL statement generated': finalMessages.some(msg => 
                msg.toLowerCase().includes('select') ||
                msg.toLowerCase().includes('from') ||
                msg.toLowerCase().includes('information_schema')
            )
        };
        
        let passedCriteria = 0;
        Object.entries(successCriteria).forEach(([criteria, passed]) => {
            console.log(`${passed ? '✅' : '❌'} ${criteria}: ${passed}`);
            if (passed) passedCriteria++;
        });
        
        console.log(`\n📈 Overall Success Rate: ${passedCriteria}/${Object.keys(successCriteria).length} (${Math.round(passedCriteria/Object.keys(successCriteria).length*100)}%)`);
        
        // Detailed message analysis
        if (finalMessages.length > 0) {
            console.log('\n📝 FINAL MESSAGES:');
            finalMessages.forEach((msg, index) => {
                console.log(`${index + 1}. ${msg.substring(0, 300)}${msg.length > 300 ? '...' : ''}`);
            });
        }
        
        // Network analysis
        console.log('\n🌐 NETWORK ANALYSIS:');
        const chatApiCalls = networkLogs.filter(log => log.url.includes('/api/Chat'));
        console.log(`Chat API Calls: ${chatApiCalls.length}`);
        chatApiCalls.forEach(call => {
            console.log(`  ${call.type}: ${call.method} ${call.status || 'PENDING'} at ${call.time}`);
        });
        
        // Timeout configuration verification
        console.log('\n⚙️  TIMEOUT CONFIGURATION VERIFICATION:');
        console.log(`Expected timeout: 180 seconds (3 minutes)`);
        console.log(`Actual processing time: ${finalElapsedTime} seconds`);
        console.log(`Timeout fix effectiveness: ${finalElapsedTime <= 180 && responseReceived ? 'SUCCESS' : 'NEEDS INVESTIGATION'}`);
        
        return {
            success: passedCriteria >= 4, // Need at least 4/5 criteria
            processingTime: finalElapsedTime,
            responseReceived,
            resetDetected,
            messages: finalMessages,
            errors: finalErrors,
            networkLogs
        };
        
    } catch (error) {
        console.log(`❌ TEST ERROR: ${error.message}`);
        await page.screenshot({ path: 'test-error.png', fullPage: true });
        return {
            success: false,
            error: error.message,
            processingTime: Math.round((Date.now() - startTime) / 1000),
            messages: [],
            errors: [error.message]
        };
    } finally {
        await browser.close();
    }
}

// Run the test
runSqlDatabaseTimeoutTest()
    .then(result => {
        console.log('\n🏁 TEST COMPLETED');
        console.log('=' .repeat(80));
        console.log(`Final Result: ${result.success ? '✅ SUCCESS' : '❌ FAILURE'}`);
        
        if (result.success) {
            console.log('🎉 The timeout fix (30s → 180s) is working correctly!');
            console.log('✅ SQL database queries now process within the extended timeout');
            console.log('✅ Users will no longer experience premature timeouts');
        } else {
            console.log('⚠️  Issues detected that require further investigation');
            console.log('❌ May need additional timeout or error handling improvements');
        }
        
        process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
        console.error('💥 FATAL TEST ERROR:', error);
        process.exit(1);
    });