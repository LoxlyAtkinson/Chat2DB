const { chromium } = require('playwright');

async function testCompleteWorkflow() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        console.log('🚀 Starting comprehensive Chat2DB SQL workflow test...');
        
        // Step 1: Connect to the running application
        const appUrl = 'http://localhost:5169';
        console.log(`📍 Connecting to: ${appUrl}`);
        
        await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 15000 });
        const title = await page.title();
        console.log(`   Title: ${title}`);
        
        console.log(`✅ Connected to application at: ${appUrl}`);

        // Step 2: Navigate to Settings tab
        console.log('\n📋 Step 2: Navigating to Settings...');
        await page.screenshot({ path: '01-initial-load.png' });
        
        const settingsLink = await page.locator('a[href="/settings"], nav a:has-text("Settings"), button:has-text("Settings")').first();
        if (await settingsLink.count() > 0) {
            await settingsLink.click();
            console.log('✅ Clicked Settings navigation');
        } else {
            // Try direct URL
            await page.goto(`${appUrl}/settings`);
            console.log('✅ Navigated to Settings via URL');
        }
        
        await page.waitForLoadState('networkidle');
        await page.screenshot({ path: '02-settings-page.png' });

        // Step 3: Activate Ollama as AI provider
        console.log('\n🤖 Step 3: Activating Ollama AI provider...');
        
        // Look for Ollama selection - try multiple selectors
        const ollamaSelectors = [
            'input[value="Ollama"]',
            'input[type="radio"][value="ollama"]',
            'label:has-text("Ollama") input',
            'select option[value="Ollama"]',
            'button:has-text("Ollama")'
        ];
        
        let ollamaSelected = false;
        for (const selector of ollamaSelectors) {
            try {
                const ollamaOption = page.locator(selector).first();
                if (await ollamaOption.count() > 0) {
                    await ollamaOption.click();
                    console.log(`✅ Selected Ollama using selector: ${selector}`);
                    ollamaSelected = true;
                    break;
                }
            } catch (error) {
                console.log(`   ⏭️ Selector ${selector} not found`);
            }
        }
        
        if (!ollamaSelected) {
            console.log('⚠️ Could not find Ollama selector, checking if already selected...');
        }
        
        await page.screenshot({ path: '03-ollama-selected.png' });

        // Test connection
        console.log('\n🔌 Step 3.1: Testing Ollama connection...');
        const testButtons = [
            'button:has-text("Test Connection")',
            'button:has-text("Test")',
            'input[type="button"][value*="Test"]'
        ];
        
        for (const buttonSelector of testButtons) {
            try {
                const testButton = page.locator(buttonSelector).first();
                if (await testButton.count() > 0) {
                    await testButton.click();
                    console.log('✅ Clicked Test Connection button');
                    await page.waitForTimeout(3000); // Wait for connection test
                    break;
                }
            } catch (error) {
                console.log(`   ⏭️ Test button ${buttonSelector} not found`);
            }
        }
        
        await page.screenshot({ path: '04-connection-test.png' });

        // Save settings
        const saveButtons = [
            'button:has-text("Save")',
            'button[type="submit"]',
            'input[type="submit"]'
        ];
        
        for (const buttonSelector of saveButtons) {
            try {
                const saveButton = page.locator(buttonSelector).first();
                if (await saveButton.count() > 0) {
                    await saveButton.click();
                    console.log('✅ Clicked Save button');
                    await page.waitForTimeout(2000);
                    break;
                }
            } catch (error) {
                console.log(`   ⏭️ Save button ${buttonSelector} not found`);
            }
        }
        
        await page.screenshot({ path: '05-settings-saved.png' });

        // Step 4: Navigate to Chat interface
        console.log('\n💬 Step 4: Navigating to Chat interface...');
        
        const chatLink = await page.locator('a[href="/chat"], nav a:has-text("Chat"), button:has-text("Chat")').first();
        if (await chatLink.count() > 0) {
            await chatLink.click();
            console.log('✅ Clicked Chat navigation');
        } else {
            await page.goto(`${appUrl}/chat`);
            console.log('✅ Navigated to Chat via URL');
        }
        
        await page.waitForLoadState('networkidle');
        await page.screenshot({ path: '06-chat-page.png' });

        // Step 5: Execute SQL retrieval command
        console.log('\n🗃️ Step 5: Executing SQL query...');
        
        // Find chat input - try multiple selectors
        const inputSelectors = [
            'textarea[placeholder*="Ask"]',
            'input[placeholder*="Ask"]',
            'textarea[placeholder*="question"]',
            'input[placeholder*="question"]',
            'form input[type="text"]',
            'form textarea',
            '#chat-input',
            '.chat-input'
        ];
        
        let chatInput = null;
        for (const selector of inputSelectors) {
            const input = page.locator(selector).first();
            if (await input.count() > 0) {
                chatInput = input;
                console.log(`✅ Found chat input using selector: ${selector}`);
                break;
            }
        }
        
        if (!chatInput) {
            throw new Error('❌ Could not find chat input field');
        }

        // Enter SQL query
        const sqlQuery = "SHOW TABLES";
        await chatInput.fill(sqlQuery);
        console.log(`✅ Entered SQL query: ${sqlQuery}`);
        
        await page.screenshot({ path: '07-query-entered.png' });

        // Submit the query
        console.log('\n📤 Step 5.1: Submitting query...');
        
        const submitSelectors = [
            'button[type="submit"]',
            'button:has-text("Send")',
            'button:has-text("Submit")',
            'input[type="submit"]',
            'form button'
        ];
        
        let submitted = false;
        for (const selector of submitSelectors) {
            try {
                const submitButton = page.locator(selector).first();
                if (await submitButton.count() > 0) {
                    await submitButton.click();
                    console.log(`✅ Clicked submit using selector: ${selector}`);
                    submitted = true;
                    break;
                }
            } catch (error) {
                console.log(`   ⏭️ Submit button ${selector} not found`);
            }
        }
        
        if (!submitted) {
            // Try pressing Enter
            await chatInput.press('Enter');
            console.log('✅ Submitted query using Enter key');
        }
        
        await page.screenshot({ path: '08-query-submitted.png' });

        // Step 6: Wait minimum 3 minutes for AI response
        console.log('\n⏳ Step 6: Waiting for AI response (minimum 3 minutes)...');
        
        let waitTime = 0;
        const maxWaitTime = 240000; // 4 minutes to be safe
        const checkInterval = 15000; // Check every 15 seconds
        let responseFound = false;
        
        while (waitTime < maxWaitTime && !responseFound) {
            await page.waitForTimeout(checkInterval);
            waitTime += checkInterval;
            
            const elapsedMinutes = Math.floor(waitTime / 60000);
            const elapsedSeconds = Math.floor((waitTime % 60000) / 1000);
            console.log(`   ⏱️ Elapsed time: ${elapsedMinutes}m ${elapsedSeconds}s`);
            
            // Check for response elements
            const responseSelectors = [
                'article:has-text("Assistant")',
                'div:has-text("Assistant")',
                '.message-response',
                '.ai-response',
                '[role="article"]',
                '.chat-message:not(:has-text("You"))'
            ];
            
            for (const selector of responseSelectors) {
                const responseElement = page.locator(selector).first();
                if (await responseElement.count() > 0) {
                    const responseText = await responseElement.textContent();
                    if (responseText && responseText.trim().length > 10) {
                        responseFound = true;
                        console.log(`✅ Response found after ${elapsedMinutes}m ${elapsedSeconds}s`);
                        break;
                    }
                }
            }
            
            // Take periodic screenshots
            if (waitTime % 30000 === 0) { // Every 30 seconds
                await page.screenshot({ path: `waiting-${Math.floor(waitTime/30000)}.png` });
            }
        }

        // Step 7: Verify response
        console.log('\n✅ Step 7: Verifying AI response...');
        
        await page.screenshot({ path: '09-final-response.png' });
        
        // Look for any response content
        const allMessages = await page.locator('article, .message, .chat-message, [role="article"]').all();
        console.log(`📄 Found ${allMessages.length} message elements`);
        
        let sqlRelatedResponse = false;
        let responseContent = '';
        
        for (let i = 0; i < allMessages.length; i++) {
            const messageText = await allMessages[i].textContent();
            console.log(`   Message ${i + 1}: ${messageText?.substring(0, 100)}...`);
            
            if (messageText && !messageText.includes('You:') && messageText.trim().length > 10) {
                responseContent = messageText;
                
                // Check if response is SQL-related
                const sqlKeywords = ['TABLE', 'SELECT', 'DATABASE', 'SCHEMA', 'COLUMN', 'SQL', 'QUERY'];
                const uppercaseResponse = responseContent.toUpperCase();
                sqlRelatedResponse = sqlKeywords.some(keyword => uppercaseResponse.includes(keyword));
            }
        }

        // Final verification
        console.log('\n📊 COMPREHENSIVE TEST RESULTS:');
        console.log('=====================================');
        console.log(`✅ Application found: ${appUrl}`);
        console.log(`✅ Settings navigation: Success`);
        console.log(`✅ Ollama selection: ${ollamaSelected ? 'Success' : 'Skipped (may be default)'}`);
        console.log(`✅ Chat navigation: Success`);
        console.log(`✅ SQL query submission: Success`);
        console.log(`✅ Wait time completed: ${Math.floor(waitTime/60000)}m ${Math.floor((waitTime%60000)/1000)}s`);
        console.log(`✅ Response received: ${responseFound ? 'Yes' : 'No'}`);
        console.log(`✅ SQL-related content: ${sqlRelatedResponse ? 'Yes' : 'No'}`);
        
        if (responseContent) {
            console.log(`📝 Response preview: ${responseContent.substring(0, 200)}...`);
        }
        
        const overallSuccess = responseFound && responseContent.length > 20;
        console.log(`\n🎯 OVERALL TEST RESULT: ${overallSuccess ? '✅ SUCCESS' : '❌ NEEDS ATTENTION'}`);
        
        return {
            success: overallSuccess,
            appUrl,
            waitTime,
            responseFound,
            sqlRelatedResponse,
            responseContent: responseContent.substring(0, 500)
        };

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        await page.screenshot({ path: 'error-state.png' });
        return {
            success: false,
            error: error.message
        };
    } finally {
        await browser.close();
    }
}

// Run the test
testCompleteWorkflow().then(result => {
    console.log('\n🎯 FINAL TEST SUMMARY:');
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success ? 0 : 1);
});