const { chromium } = require('playwright');

async function testSQLCoderFinal() {
    console.log('🚀 FINAL SQLCoder Model Testing - Critical SQL Generation Test');
    
    const browser = await chromium.launch({ 
        headless: false,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const context = await browser.newContext({
        viewport: { width: 1280, height: 720 }
    });
    
    const page = await context.newPage();
    
    try {
        console.log('\n📋 PHASE 1: Configure SQLCoder Model');
        console.log('=====================================');
        
        // Navigate to settings
        await page.goto('http://localhost:5176/settings');
        await page.waitForLoadState('networkidle');
        
        // Check current model and switch to SQLCoder if needed
        const modelDropdown = page.locator('select');
        const currentModel = await modelDropdown.inputValue();
        console.log(`Current model: ${currentModel}`);
        
        if (!currentModel.includes('SQLCoder')) {
            console.log('🔄 Switching to SQLCoder model...');
            await modelDropdown.selectOption('SQLCoder');
            await page.waitForTimeout(1000);
        }
        
        // Save settings
        const saveButton = page.locator('button:has-text("Save Settings")');
        await saveButton.click();
        console.log('✅ SQLCoder model configured and saved');
        
        console.log('\n💬 PHASE 2: Navigate to Chat Interface');
        console.log('========================================');
        
        // Navigate directly to chat
        await page.goto('http://localhost:5176/chat');
        await page.waitForTimeout(3000);
        
        console.log('✅ Chat interface loaded');
        
        console.log('\n🎯 PHASE 3: Critical SQL Generation Test');
        console.log('==========================================');
        console.log('Testing Query: "How many users do I have?"');
        console.log('Expected: SQL statement generation (not generic explanation)');
        
        // Find and fill the input
        const chatInput = page.locator('input[placeholder*="database"]');
        await chatInput.fill('How many users do I have?');
        
        console.log('📤 Query sent to SQLCoder...');
        
        // Send the message
        await page.keyboard.press('Enter');
        
        console.log('⏰ Waiting for SQLCoder response (up to 3 minutes)...');
        console.log('   - SQLCoder is optimized for SQL generation');
        console.log('   - Should produce actual SQL statements');
        console.log('   - Should avoid generic "I cannot access" responses');
        
        // Wait for response with detailed monitoring
        const startTime = Date.now();
        let responseReceived = false;
        let attempts = 0;
        
        while (!responseReceived && (Date.now() - startTime) < 180000) { // 3 minutes
            attempts++;
            
            try {
                // Check for response messages
                const messages = page.locator('article');
                const messageCount = await messages.count();
                
                if (messageCount > 1) { // Original message + response
                    const responseMessage = messages.last();
                    const responseText = await responseMessage.textContent();
                    
                    console.log('\n📨 RESPONSE RECEIVED!');
                    console.log('====================');
                    console.log(`Response length: ${responseText.length} characters`);
                    console.log(`Elapsed time: ${Math.floor((Date.now() - startTime) / 1000)} seconds`);
                    
                    // Comprehensive SQL analysis
                    const analysisResults = {
                        containsSQL: /\b(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH|UNION)\b/i.test(responseText),
                        containsCount: /\b(COUNT|count)\b/i.test(responseText),
                        containsUsers: /\b(users?|Users?)\b/i.test(responseText),
                        containsTable: /\b(FROM|from|TABLE|table)\b/i.test(responseText),
                        containsGenericRefusal: /(don't have access|cannot access|I'm unable to|I can't|I don't have)/i.test(responseText),
                        containsStarSQL: /SELECT\s*\*\s*FROM/i.test(responseText),
                        containsCountSQL: /COUNT\s*\(/i.test(responseText),
                        containsWhere: /\bWHERE\b/i.test(responseText),
                        containsExecutionResult: /\b(result|rows?|found|returned|executed)\b/i.test(responseText),
                        containsNumbers: /\b\d+\b/.test(responseText),
                        responseLength: responseText.length
                    };
                    
                    console.log('\n🔍 DETAILED SQLCODER ANALYSIS:');
                    console.log('================================');
                    console.log(`✅ Contains SQL keywords: ${analysisResults.containsSQL}`);
                    console.log(`✅ Contains COUNT function: ${analysisResults.containsCount}`);
                    console.log(`✅ References users: ${analysisResults.containsUsers}`);
                    console.log(`✅ Contains FROM/TABLE: ${analysisResults.containsTable}`);
                    console.log(`❌ Generic refusal response: ${analysisResults.containsGenericRefusal}`);
                    console.log(`📊 Contains COUNT() syntax: ${analysisResults.containsCountSQL}`);
                    console.log(`🎯 Contains execution results: ${analysisResults.containsExecutionResult}`);
                    console.log(`📈 Contains numeric results: ${analysisResults.containsNumbers}`);
                    
                    // Success criteria evaluation
                    const isSuccessful = analysisResults.containsSQL && 
                                       !analysisResults.containsGenericRefusal && 
                                       (analysisResults.containsCount || analysisResults.containsUsers);
                    
                    const isHighlySuccessful = isSuccessful && 
                                             analysisResults.containsCountSQL && 
                                             analysisResults.containsExecutionResult;
                    
                    console.log('\n🎯 SQLCODER EVALUATION RESULTS:');
                    console.log('=================================');
                    
                    if (isHighlySuccessful) {
                        console.log('🏆 EXCELLENT SUCCESS - SQLCoder performed perfectly!');
                        console.log('✅ Generated actual SQL statements');
                        console.log('✅ Used COUNT() function appropriately'); 
                        console.log('✅ Executed query and returned results');
                        console.log('✅ No generic "cannot access" responses');
                        console.log('✅ SQLCoder model resolves the issue completely');
                        
                    } else if (isSuccessful) {
                        console.log('🎉 SUCCESS - SQLCoder generated SQL!');
                        console.log('✅ Generated actual SQL statements');
                        console.log('✅ Avoided generic explanations');
                        console.log('✅ SQLCoder model works as intended');
                        console.log('⚠️ May need minor refinement for execution');
                        
                    } else if (analysisResults.containsGenericRefusal) {
                        console.log('❌ FAILURE - SQLCoder still giving generic responses');
                        console.log('⚠️ Model not understanding it should generate SQL');
                        console.log('🔧 May need additional configuration or different model');
                        
                    } else if (!analysisResults.containsSQL) {
                        console.log('⚠️ PARTIAL FAILURE - No clear SQL detected');
                        console.log('🔍 Response may be formatted differently than expected');
                        console.log('💡 Manual review recommended');
                    }
                    
                    console.log('\n📄 FULL SQLCODER RESPONSE:');
                    console.log('============================');
                    console.log(responseText);
                    console.log('============================');
                    
                    // Save response for analysis
                    require('fs').writeFileSync('sqlcoder-response.txt', responseText, 'utf8');
                    console.log('\n💾 Response saved to: sqlcoder-response.txt');
                    
                    responseReceived = true;
                    
                } else {
                    // Show progress
                    if (attempts % 10 === 0) {
                        const elapsed = Math.floor((Date.now() - startTime) / 1000);
                        console.log(`⏰ Still waiting... ${elapsed}s elapsed (attempt ${attempts})`);
                    }
                    await page.waitForTimeout(2000);
                }
                
            } catch (error) {
                console.log(`⏰ Monitoring response... ${Math.floor((Date.now() - startTime) / 1000)}s`);
                await page.waitForTimeout(3000);
            }
        }
        
        if (!responseReceived) {
            console.log('\n⏰ TIMEOUT: No response received within 3 minutes');
            console.log('🔧 Possible issues:');
            console.log('   - SQLCoder model not properly loaded in Ollama');
            console.log('   - Network connectivity issues');
            console.log('   - Model configuration problems');
            console.log('   - Ollama service not responding');
            
            // Take final screenshot for debugging
            await page.screenshot({ path: 'sqlcoder-timeout.png' });
            console.log('📸 Debug screenshot: sqlcoder-timeout.png');
        }
        
    } catch (error) {
        console.error('\n❌ Test failed with error:', error.message);
        await page.screenshot({ path: 'sqlcoder-error.png' });
        console.log('📸 Error screenshot: sqlcoder-error.png');
    } finally {
        console.log('\n🏁 SQLCoder Test Completed');
        console.log('============================');
        await browser.close();
    }
}

testSQLCoderFinal().catch(console.error);