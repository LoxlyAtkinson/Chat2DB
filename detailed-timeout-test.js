const { chromium } = require('playwright');

async function runDetailedSqlTimeoutTest() {
    console.log('🚀 Starting DETAILED SQL Database Timeout Test');
    console.log('🎯 FOCUS: Wait for actual AI response, not just user message echo');
    console.log('=' .repeat(80));
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 500
    });
    
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // Track all network activity
    const networkActivity = [];
    page.on('request', request => {
        networkActivity.push({
            time: new Date().toISOString(),
            type: 'REQUEST',
            method: request.method(),
            url: request.url(),
            body: request.postData()
        });
        
        if (request.url().includes('/api/Chat')) {
            console.log(`🔄 CHAT API REQUEST: ${request.method()} ${request.url()}`);
            if (request.postData()) {
                console.log(`📤 REQUEST BODY: ${request.postData().substring(0, 200)}...`);
            }
        }
    });
    
    page.on('response', async response => {
        networkActivity.push({
            time: new Date().toISOString(),
            type: 'RESPONSE',
            method: response.request().method(),
            url: response.url(),
            status: response.status()
        });
        
        if (response.url().includes('/api/Chat')) {
            console.log(`📨 CHAT API RESPONSE: ${response.status()} ${response.url()}`);
            
            try {
                const responseText = await response.text();
                console.log(`📥 RESPONSE BODY: ${responseText.substring(0, 500)}...`);
                
                // Check if this is an actual AI response vs error
                if (response.status() === 200 && responseText.length > 0) {
                    console.log(`✅ RECEIVED ACTUAL API RESPONSE - Length: ${responseText.length} characters`);
                } else if (response.status() !== 200) {
                    console.log(`❌ API ERROR: Status ${response.status()}`);
                }
            } catch (e) {
                console.log(`⚠️  Could not read response: ${e.message}`);
            }
        }
    });
    
    let startTime = Date.now();
    
    try {
        console.log('\n📍 Step 1: Load application');
        await page.goto('http://localhost:5178', { waitUntil: 'networkidle' });
        
        console.log('\n📍 Step 2: Navigate to Chat');
        await page.click('text=Chat');
        await page.waitForURL('**/chat');
        
        console.log('\n📍 Step 3: Submit SQL query');
        const chatInput = await page.waitForSelector('form input[placeholder*="Ask"]', { timeout: 10000 });
        
        const testQuery = "Show me all the tables in my database";
        await chatInput.fill(testQuery);
        
        startTime = Date.now();
        await page.click('button[type="submit"]');
        console.log(`⏰ Query submitted at: ${new Date().toISOString()}`);
        
        console.log('\n📍 Step 4: Wait for ACTUAL AI response (not just user message)');
        console.log('🔍 Looking for:');
        console.log('  - AI response containing SQL or table information');
        console.log('  - NOT just the user message being echoed back');
        console.log('  - Actual database query results');
        
        let actualAiResponse = false;
        let responseText = '';
        let timeoutWarningDetected = false;
        let processingContinuously = false;
        
        // Monitor for up to 4 minutes with detailed tracking
        for (let elapsed = 0; elapsed < 240000; elapsed += 5000) { // Check every 5 seconds
            await page.waitForTimeout(5000);
            
            const currentTime = Date.now();
            const elapsedSeconds = Math.round((currentTime - startTime) / 1000);
            
            // Get all message elements
            const allMessages = await page.$$eval('[class*="message"], article, .chat-message, [role="log"]', elements => 
                elements.map(el => ({
                    text: el.textContent?.trim() || '',
                    className: el.className || '',
                    innerHTML: el.innerHTML || ''
                })).filter(msg => msg.text && msg.text.length > 10)
            );
            
            // Look for processing indicators
            const processingElements = await page.$$eval('.animate-spin, [class*="processing"], [class*="loading"], [class*="spinner"]', elements =>
                elements.map(el => el.textContent?.trim()).filter(text => text)
            );
            
            // Check for timeout warnings
            const warningElements = await page.$$eval('[class*="warning"], .timeout-warning, [class*="timeout"]', elements =>
                elements.map(el => el.textContent?.trim()).filter(text => text && text.toLowerCase().includes('timeout'))
            );
            
            if (warningElements.length > 0) {
                timeoutWarningDetected = true;
                console.log(`⚠️  TIMEOUT WARNING DETECTED: ${warningElements.join('; ')}`);
            }
            
            if (processingElements.length > 0) {
                processingContinuously = true;
                console.log(`🔄 PROCESSING: ${processingElements.join('; ')}`);
            }
            
            console.log(`⏱️  ${elapsedSeconds}s - Messages: ${allMessages.length} | Processing: ${processingElements.length > 0 ? '✅' : '❌'} | Warnings: ${warningElements.length}`);
            
            // Analyze messages for actual AI responses
            for (const msg of allMessages) {
                const text = msg.text.toLowerCase();
                
                // Skip user messages (should contain the original query)
                if (text.includes('show me all the tables in my database')) {
                    console.log(`👤 USER MESSAGE: ${msg.text.substring(0, 100)}...`);
                    continue;
                }
                
                // Look for actual AI/SQL responses
                if (text.includes('select') || text.includes('information_schema') || 
                    text.includes('sys.tables') || text.includes('table_name') ||
                    text.includes('database') && text.includes('table') ||
                    text.length > 200) { // Substantial response
                    
                    actualAiResponse = true;
                    responseText = msg.text;
                    console.log(`🤖 AI RESPONSE DETECTED: ${msg.text.substring(0, 300)}...`);
                    break;
                }
            }
            
            if (actualAiResponse) {
                console.log(`✅ REAL AI RESPONSE FOUND at ${elapsedSeconds}s`);
                break;
            }
            
            // Stop if we detect errors that won't resolve
            const errorElements = await page.$$eval('[class*="error"]', elements =>
                elements.map(el => el.textContent?.trim()).filter(text => text && (
                    text.includes('502') || text.includes('Bad Gateway') || 
                    text.includes('failed') || text.includes('connection')
                ))
            );
            
            if (errorElements.length > 0) {
                console.log(`❌ FATAL ERROR DETECTED: ${errorElements.join('; ')}`);
                break;
            }
        }
        
        const finalElapsedTime = Math.round((Date.now() - startTime) / 1000);
        
        console.log('\n📍 Step 5: DETAILED RESULTS ANALYSIS');
        console.log('=' .repeat(80));
        
        // Take final screenshot
        await page.screenshot({ path: 'detailed-timeout-test-final.png', fullPage: true });
        
        console.log(`📊 COMPREHENSIVE TEST RESULTS:`);
        console.log(`⏰ Total Time: ${finalElapsedTime} seconds`);
        console.log(`🤖 Actual AI Response: ${actualAiResponse ? '✅ YES' : '❌ NO'}`);
        console.log(`⚠️  Timeout Warning: ${timeoutWarningDetected ? '⚠️ YES' : '✅ NO'}`);
        console.log(`🔄 Processing Detected: ${processingContinuously ? '✅ YES' : '❌ NO'}`);
        console.log(`🌐 Network Requests: ${networkActivity.length}`);
        
        // Detailed success criteria
        console.log('\n🎯 DETAILED SUCCESS CRITERIA:');
        const criteria = {
            'System processes query within 180s': finalElapsedTime <= 180,
            'Actual AI response received': actualAiResponse,
            'No premature timeout (30s)': finalElapsedTime > 30 || actualAiResponse,
            'Processing continues without reset': processingContinuously,
            'Response contains SQL/database info': responseText.toLowerCase().includes('sql') || 
                                                   responseText.toLowerCase().includes('select') ||
                                                   responseText.toLowerCase().includes('table'),
            'No 502/Bad Gateway errors': !networkActivity.some(req => 
                req.type === 'RESPONSE' && (req.status === 502 || req.status === 503))
        };
        
        let passed = 0;
        Object.entries(criteria).forEach(([test, result]) => {
            console.log(`${result ? '✅' : '❌'} ${test}: ${result}`);
            if (result) passed++;
        });
        
        const successRate = Math.round((passed / Object.keys(criteria).length) * 100);
        console.log(`\n📈 SUCCESS RATE: ${passed}/${Object.keys(criteria).length} (${successRate}%)`);
        
        // Network analysis
        console.log('\n🌐 NETWORK ACTIVITY SUMMARY:');
        const chatRequests = networkActivity.filter(req => req.url.includes('/api/Chat'));
        console.log(`Chat API requests: ${chatRequests.filter(r => r.type === 'REQUEST').length}`);
        console.log(`Chat API responses: ${chatRequests.filter(r => r.type === 'RESPONSE').length}`);
        
        // Final assessment
        console.log('\n🏆 TIMEOUT FIX ASSESSMENT:');
        if (actualAiResponse && finalElapsedTime <= 180) {
            console.log('✅ SUCCESS: Timeout fix (30s → 180s) is WORKING PERFECTLY');
            console.log('✅ SQL queries complete within extended timeout');
            console.log('✅ Users get actual database responses');
        } else if (finalElapsedTime <= 180 && processingContinuously) {
            console.log('⏰ PARTIAL SUCCESS: Processing continues within timeout');
            console.log('⚠️  However, no AI response received - may need investigation');
        } else {
            console.log('❌ FAILURE: Timeout issues persist or AI not responding');
            console.log('❌ May need further timeout or configuration fixes');
        }
        
        return {
            success: successRate >= 70,
            actualAiResponse,
            processingTime: finalElapsedTime,
            successRate,
            timeoutWarning: timeoutWarningDetected,
            responseText
        };
        
    } catch (error) {
        console.log(`💥 TEST FAILED: ${error.message}`);
        await page.screenshot({ path: 'detailed-timeout-test-error.png', fullPage: true });
        return {
            success: false,
            error: error.message,
            processingTime: Math.round((Date.now() - startTime) / 1000)
        };
    } finally {
        await browser.close();
    }
}

// Execute test
runDetailedSqlTimeoutTest()
    .then(result => {
        console.log('\n🏁 DETAILED TIMEOUT TEST COMPLETED');
        console.log('=' .repeat(80));
        
        if (result.success && result.actualAiResponse) {
            console.log('🎉 COMPLETE SUCCESS: SQL database timeout fix is working perfectly!');
            console.log('✅ Extended timeout (180s) allows full AI processing');
            console.log('✅ Users receive actual database table information');
            console.log('✅ No more 30-second premature timeouts');
        } else if (result.success) {
            console.log('⚡ PARTIAL SUCCESS: Timeout fix working but AI response pending');
            console.log('✅ Processing continues within extended timeout window');
            console.log('ℹ️  May need to verify Ollama service is fully operational');
        } else {
            console.log('⚠️  INVESTIGATION NEEDED: Issues detected');
            console.log('❌ Timeout fix may need additional configuration');
        }
        
        process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
        console.error('💥 FATAL ERROR:', error);
        process.exit(1);
    });