// Comprehensive Chat2DB Verification Protocol
const { chromium } = require('playwright');

async function verifyChatInterface() {
    console.log('🎯 STARTING COMPREHENSIVE CHAT VERIFICATION PROTOCOL');
    console.log('Target: http://localhost:5176/chat');
    console.log('Database Truth Established: 1 table (Users), 3 users\n');

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        // PHASE 1: Navigate to chat interface
        console.log('📍 TEST 1: Navigation to Chat Interface');
        await page.goto('http://localhost:5176/chat');
        await page.waitForLoadState('networkidle');
        
        const title = await page.title();
        console.log(`✅ Page loaded: ${title}`);
        
        // Take screenshot of initial state
        await page.screenshot({ path: 'chat-initial-state.png' });
        console.log('📸 Screenshot saved: chat-initial-state.png\n');

        // PHASE 2: Test 1 - Basic Data Count
        console.log('📍 TEST 2: Basic Data Count Query');
        console.log('Expected: 3 users (based on database truth)');
        
        const chatInput = await page.locator('form input[placeholder*="Ask"]');
        await chatInput.fill('How many users are in the database?');
        await page.keyboard.press('Enter');
        
        // Wait for response with longer timeout
        await page.waitForTimeout(3000);
        
        // Look for response message
        const responseMessage = await page.locator('article').last();
        const responseText = await responseMessage.textContent();
        console.log(`🤖 AI Response: ${responseText}`);
        
        // Take screenshot of response
        await page.screenshot({ path: 'test1-user-count.png' });
        console.log('📸 Screenshot saved: test1-user-count.png');
        
        // Verify if response matches database truth (3 users)
        const containsThree = responseText.includes('3') || responseText.includes('three');
        console.log(`✅ Verification: Contains '3'? ${containsThree}`);
        console.log('Expected Database Truth: 3 users\n');

        // Wait before next test
        await page.waitForTimeout(2000);

        // PHASE 3: Test 2 - Data Retrieval
        console.log('📍 TEST 3: Data Retrieval Query');
        console.log('Expected: John Doe, Jane Smith, Sam Carter');
        
        await chatInput.fill('Show me all users in the database');
        await page.keyboard.press('Enter');
        
        await page.waitForTimeout(3000);
        
        const responseMessage2 = await page.locator('article').last();
        const responseText2 = await responseMessage2.textContent();
        console.log(`🤖 AI Response: ${responseText2}`);
        
        await page.screenshot({ path: 'test2-all-users.png' });
        console.log('📸 Screenshot saved: test2-all-users.png');
        
        // Verify actual names from database truth
        const hasJohn = responseText2.includes('John') || responseText2.includes('john');
        const hasJane = responseText2.includes('Jane') || responseText2.includes('jane');  
        const hasSam = responseText2.includes('Sam') || responseText2.includes('sam');
        
        console.log(`✅ Verification: Contains 'John'? ${hasJohn}`);
        console.log(`✅ Verification: Contains 'Jane'? ${hasJane}`);
        console.log(`✅ Verification: Contains 'Sam'? ${hasSam}`);
        console.log('Expected Database Truth: John Doe, Jane Smith, Sam Carter\n');

        await page.waitForTimeout(2000);

        // PHASE 4: Test 3 - Table Discovery
        console.log('📍 TEST 4: Table Discovery Query');
        console.log('Expected: Users table');
        
        await chatInput.fill('What tables are available in this database?');
        await page.keyboard.press('Enter');
        
        await page.waitForTimeout(3000);
        
        const responseMessage3 = await page.locator('article').last();
        const responseText3 = await responseMessage3.textContent();
        console.log(`🤖 AI Response: ${responseText3}`);
        
        await page.screenshot({ path: 'test3-tables.png' });
        console.log('📸 Screenshot saved: test3-tables.png');
        
        const hasUsers = responseText3.includes('Users') || responseText3.includes('users');
        console.log(`✅ Verification: Contains 'Users'? ${hasUsers}`);
        console.log('Expected Database Truth: Users table\n');

        await page.waitForTimeout(2000);

        // PHASE 5: Test 4 - Complex Query
        console.log('📍 TEST 5: Complex Query Test');
        console.log('Expected: All 3 users (all have example.com emails)');
        
        await chatInput.fill('Find users whose email contains example.com');
        await page.keyboard.press('Enter');
        
        await page.waitForTimeout(3000);
        
        const responseMessage4 = await page.locator('article').last();
        const responseText4 = await responseMessage4.textContent();
        console.log(`🤖 AI Response: ${responseText4}`);
        
        await page.screenshot({ path: 'test4-email-filter.png' });
        console.log('📸 Screenshot saved: test4-email-filter.png');
        
        const hasExampleCom = responseText4.includes('example.com');
        const hasAllThreeUsers = (responseText4.includes('John') || responseText4.includes('john')) &&
                                 (responseText4.includes('Jane') || responseText4.includes('jane')) &&
                                 (responseText4.includes('Sam') || responseText4.includes('sam'));
        
        console.log(`✅ Verification: Contains 'example.com'? ${hasExampleCom}`);
        console.log(`✅ Verification: Contains all 3 users? ${hasAllThreeUsers}`);
        console.log('Expected Database Truth: All 3 users have example.com emails\n');

        await page.waitForTimeout(2000);

        // PHASE 6: Test 5 - Error Handling
        console.log('📍 TEST 6: Error Handling Test');
        console.log('Expected: Error message for non-existent table');
        
        await chatInput.fill('Show me data from NonExistentTable');
        await page.keyboard.press('Enter');
        
        await page.waitForTimeout(3000);
        
        const responseMessage5 = await page.locator('article').last();
        const responseText5 = await responseMessage5.textContent();
        console.log(`🤖 AI Response: ${responseText5}`);
        
        await page.screenshot({ path: 'test5-error-handling.png' });
        console.log('📸 Screenshot saved: test5-error-handling.png');
        
        const hasError = responseText5.includes('error') || responseText5.includes('Error') || 
                        responseText5.includes('not exist') || responseText5.includes('invalid');
        console.log(`✅ Verification: Contains error indication? ${hasError}`);
        console.log('Expected: Proper error handling for invalid table\n');

        // FINAL VERIFICATION SUMMARY
        console.log('🎯 COMPREHENSIVE VERIFICATION COMPLETE');
        console.log('=====================================');
        console.log('RESULTS SUMMARY:');
        console.log(`Test 1 - User Count: ${containsThree ? 'PASS' : 'FAIL'}`);
        console.log(`Test 2 - All Users: ${hasJohn && hasJane && hasSam ? 'PASS' : 'FAIL'}`);
        console.log(`Test 3 - Tables: ${hasUsers ? 'PASS' : 'FAIL'}`);
        console.log(`Test 4 - Email Filter: ${hasExampleCom && hasAllThreeUsers ? 'PASS' : 'FAIL'}`);
        console.log(`Test 5 - Error Handling: ${hasError ? 'PASS' : 'FAIL'}`);
        
        const overallSuccess = containsThree && hasJohn && hasJane && hasSam && hasUsers && hasExampleCom && hasAllThreeUsers;
        console.log(`\nOVERALL VERIFICATION: ${overallSuccess ? '✅ CHAT INTERFACE PROVEN FUNCTIONAL' : '❌ ISSUES DETECTED'}`);

    } catch (error) {
        console.error('❌ Verification failed:', error);
    } finally {
        await browser.close();
    }
}

verifyChatInterface();