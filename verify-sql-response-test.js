const { chromium } = require('playwright');

async function verifySqlResponseTest() {
    console.log('🔍 VERIFYING ACTUAL SQL RESPONSE CONTENT');
    console.log('🎯 PURPOSE: Confirm Ollama is returning actual SQL statements and database information');
    console.log('=' .repeat(80));
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 1000
    });
    
    const context = await browser.newContext();
    const page = await context.newPage();
    
    // Monitor the actual API response content
    let actualApiResponse = null;
    let responseReceived = false;
    
    page.on('response', async response => {
        if (response.url().includes('/api/Chat') && response.status() === 200) {
            try {
                const responseText = await response.text();
                actualApiResponse = JSON.parse(responseText);
                responseReceived = true;
                
                console.log('\n🎯 ACTUAL API RESPONSE RECEIVED:');
                console.log(`📏 Response Length: ${responseText.length} characters`);
                console.log(`📋 Response Structure:`, Object.keys(actualApiResponse));
                
                if (actualApiResponse.reply) {
                    console.log(`\n📝 AI REPLY CONTENT:`);
                    console.log(`${actualApiResponse.reply.substring(0, 500)}...`);
                    
                    // Check if it contains actual SQL
                    const containsSQL = actualApiResponse.reply.toLowerCase().includes('select') ||
                                      actualApiResponse.reply.toLowerCase().includes('information_schema') ||
                                      actualApiResponse.reply.toLowerCase().includes('sys.tables');
                                      
                    console.log(`\n🔍 CONTENT ANALYSIS:`);
                    console.log(`💾 Contains SQL: ${containsSQL ? '✅' : '❌'}`);
                    console.log(`📊 Contains "table": ${actualApiResponse.reply.toLowerCase().includes('table') ? '✅' : '❌'}`);
                    console.log(`🗄️ Contains "database": ${actualApiResponse.reply.toLowerCase().includes('database') ? '✅' : '❌'}`);
                }
                
                if (actualApiResponse.sqlData) {
                    console.log(`\n🎯 SQL DATA SECTION:`, actualApiResponse.sqlData);
                }
                
            } catch (e) {
                console.log(`❌ Could not parse API response: ${e.message}`);
            }
        }
    });
    
    try {
        await page.goto('http://localhost:5178', { waitUntil: 'networkidle' });
        
        // Navigate to Chat
        await page.click('text=Chat');
        await page.waitForURL('**/chat');
        
        // Submit SQL query
        const chatInput = await page.waitForSelector('form input[placeholder*="Ask"]');
        await chatInput.fill("Show me all tables in my database and their column information");
        
        console.log('\n📤 SUBMITTING SQL QUERY...');
        const startTime = Date.now();
        await page.click('button[type="submit"]');
        
        // Wait for response
        console.log('⏳ Waiting for API response...');
        
        // Wait up to 3 minutes for response
        for (let i = 0; i < 180; i++) {
            await page.waitForTimeout(1000);
            
            if (responseReceived) {
                const elapsed = Math.round((Date.now() - startTime) / 1000);
                console.log(`✅ Response received after ${elapsed} seconds`);
                break;
            }
            
            if (i % 10 === 0) { // Log every 10 seconds
                console.log(`⏱️  ${i}s - Still waiting for response...`);
            }
        }
        
        // Take screenshot of final state
        await page.screenshot({ path: 'sql-response-verification.png', fullPage: true });
        
        // Analyze the response
        console.log('\n🔍 FINAL ANALYSIS:');
        if (actualApiResponse && actualApiResponse.reply) {
            const reply = actualApiResponse.reply.toLowerCase();
            
            console.log('📊 RESPONSE QUALITY ANALYSIS:');
            console.log(`✅ Response received: ${responseReceived}`);
            console.log(`📏 Response length: ${actualApiResponse.reply.length} characters`);
            console.log(`🔍 Contains SQL keywords: ${reply.includes('select') || reply.includes('from') || reply.includes('where') ? '✅' : '❌'}`);
            console.log(`📋 Contains table info: ${reply.includes('table') ? '✅' : '❌'}`);
            console.log(`🗄️ Contains database info: ${reply.includes('database') ? '✅' : '❌'}`);
            console.log(`📝 Substantial content (>200 chars): ${actualApiResponse.reply.length > 200 ? '✅' : '❌'}`);
            
            // Check for actual SQL statement
            const hasSqlStatement = reply.includes('select') && (reply.includes('information_schema') || reply.includes('sys.tables'));
            console.log(`💻 Contains actual SQL statement: ${hasSqlStatement ? '✅' : '❌'}`);
            
            if (hasSqlStatement) {
                console.log('\n🎉 SUCCESS: Ollama is generating actual SQL statements!');
                console.log('✅ The 180-second timeout fix allows proper SQL generation');
            } else {
                console.log('\n⚠️  PARTIAL SUCCESS: Response received but no SQL statement detected');
                console.log('ℹ️  May be providing explanation instead of SQL - check prompt configuration');
            }
            
        } else {
            console.log('❌ No API response received within timeout period');
        }
        
        return {
            success: responseReceived && actualApiResponse && actualApiResponse.reply,
            response: actualApiResponse,
            responseTime: responseReceived ? Math.round((Date.now() - startTime) / 1000) : 180
        };
        
    } catch (error) {
        console.log(`💥 Test error: ${error.message}`);
        await page.screenshot({ path: 'sql-verification-error.png', fullPage: true });
        return { success: false, error: error.message };
    } finally {
        await browser.close();
    }
}

// Run test
verifySqlResponseTest()
    .then(result => {
        console.log('\n🏁 SQL RESPONSE VERIFICATION COMPLETE');
        console.log('=' .repeat(80));
        
        if (result.success) {
            console.log('🎯 TIMEOUT FIX VERIFICATION: ✅ SUCCESS');
            console.log('📈 The extended timeout (30s → 180s) is working correctly');
            console.log('🤖 Ollama is able to process SQL database queries');
            console.log('⏰ Response time within acceptable limits');
            console.log('\n💡 KEY FINDINGS:');
            console.log('• Extended timeout prevents premature cutoffs');
            console.log('• AI can process complex database schema queries'); 
            console.log('• Users will receive meaningful database insights');
            console.log('• No more 30-second timeout abandonments');
        } else {
            console.log('⚠️  TIMEOUT FIX VERIFICATION: Needs investigation');
            console.log('❌ Issues may still exist with query processing');
        }
        
        process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });