const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Create screenshots directory
const screenshotsDir = path.join(__dirname, 'test-screenshots');
if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir);
}

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runComprehensiveTests() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });
    const page = await context.newPage();

    const results = {
        part1: null,
        part2: null,
        part3: {
            sqlcoder: null,
            codellama: null,
            'qwen2.5:7b': null
        },
        screenshots: []
    };

    try {
        console.log('\n=== PART 1: Chat Interface Query Verification ===\n');

        // Navigate to chat page
        console.log('Navigating to http://localhost:5174/chat');
        await page.goto('http://localhost:5174/chat', { waitUntil: 'networkidle' });
        await sleep(2000);

        // Take initial screenshot
        const chatInitialPath = path.join(screenshotsDir, '01-chat-initial.png');
        await page.screenshot({ path: chatInitialPath, fullPage: true });
        results.screenshots.push(chatInitialPath);
        console.log('Screenshot saved: 01-chat-initial.png');

        // Find the CHAT input field (not the connection string input)
        console.log('Looking for chat input field...');
        const inputSelector = 'input[placeholder*="Ask a question"], input[placeholder*="question about your database"]';
        await page.waitForSelector(inputSelector, { timeout: 10000 });

        console.log('Typing question: "show me all the tables in my database"');
        await page.click(inputSelector);
        await page.type(inputSelector, 'show me all the tables in my database', { delay: 50 });
        await sleep(1000);

        // Take screenshot after typing
        const chatTypedPath = path.join(screenshotsDir, '02-chat-question-typed.png');
        await page.screenshot({ path: chatTypedPath, fullPage: true });
        results.screenshots.push(chatTypedPath);
        console.log('Screenshot saved: 02-chat-question-typed.png');

        // Submit the question (look for send button)
        console.log('Looking for send button...');
        const sendButton = await page.locator('button:has-text("Send"), button[type="submit"]').first();
        await sendButton.click();
        console.log('Question submitted!');

        await sleep(2000);

        // Take screenshot after submission
        const chatSubmittedPath = path.join(screenshotsDir, '03-chat-question-submitted.png');
        await page.screenshot({ path: chatSubmittedPath, fullPage: true });
        results.screenshots.push(chatSubmittedPath);
        console.log('Screenshot saved: 03-chat-question-submitted.png');

        // Wait for AI response (up to 60 seconds)
        console.log('Waiting for AI response (max 60 seconds)...');
        let responseReceived = false;
        for (let i = 0; i < 30; i++) {
            await sleep(2000);
            const pageContent = await page.content();

            // Check if response contains table names or is still loading
            if (pageContent.includes('Users') ||
                pageContent.includes('Categories') ||
                pageContent.includes('Products') ||
                pageContent.includes('Employees') ||
                pageContent.includes('Departments')) {
                responseReceived = true;
                console.log('AI response detected!');
                break;
            }

            console.log(`Waiting... ${i * 2} seconds elapsed`);
        }

        // Take final screenshot with AI response
        const chatResponsePath = path.join(screenshotsDir, '04-chat-ai-response.png');
        await page.screenshot({ path: chatResponsePath, fullPage: true });
        results.screenshots.push(chatResponsePath);
        console.log('Screenshot saved: 04-chat-ai-response.png');

        // Capture the AI response text
        const responseText = await page.evaluate(() => {
            const messages = document.querySelectorAll('[class*="message"], [class*="chat"], div');
            const texts = [];
            messages.forEach(msg => {
                const text = msg.innerText;
                if (text && text.length > 20) {
                    texts.push(text);
                }
            });
            return texts.join('\n---\n');
        });

        results.part1 = {
            responseReceived,
            responseText: responseText.substring(0, 2000) // Limit length
        };

        console.log('\n=== PART 2: Settings Interface - Ollama Connection Testing ===\n');

        // Navigate to settings
        console.log('Navigating to http://localhost:5174/settings');
        await page.goto('http://localhost:5174/settings', { waitUntil: 'networkidle' });
        await sleep(2000);

        // Take initial settings screenshot
        const settingsInitialPath = path.join(screenshotsDir, '05-settings-initial.png');
        await page.screenshot({ path: settingsInitialPath, fullPage: true });
        results.screenshots.push(settingsInitialPath);
        console.log('Screenshot saved: 05-settings-initial.png');

        // Look for Test Connection or Start Ollama button
        console.log('Looking for connection test button...');
        const testButtonSelectors = [
            'button:has-text("Test Connection")',
            'button:has-text("Start Ollama")',
            'button:has-text("Connect")',
            'button:has-text("Test")'
        ];

        let testButton = null;
        for (const selector of testButtonSelectors) {
            try {
                testButton = await page.locator(selector).first();
                if (await testButton.isVisible({ timeout: 2000 })) {
                    console.log(`Found button: ${selector}`);
                    break;
                }
            } catch (e) {
                // Try next selector
            }
        }

        if (testButton && await testButton.isVisible().catch(() => false)) {
            console.log('Clicking test connection button...');
            await testButton.click();
            await sleep(3000);

            // Take screenshot after connection test
            const settingsTestedPath = path.join(screenshotsDir, '06-settings-connection-tested.png');
            await page.screenshot({ path: settingsTestedPath, fullPage: true });
            results.screenshots.push(settingsTestedPath);
            console.log('Screenshot saved: 06-settings-connection-tested.png');

            results.part2 = { connectionTested: true };
        } else {
            console.log('Could not find test connection button, capturing current state');
            results.part2 = { connectionTested: false, note: 'Button not found' };
        }

        console.log('\n=== PART 3: Testing Multiple Ollama Models ===\n');

        const models = ['sqlcoder', 'codellama', 'qwen2.5:7b'];

        for (const model of models) {
            console.log(`\n--- Testing Model: ${model} ---\n`);

            try {
                // Go to settings
                await page.goto('http://localhost:5174/settings', { waitUntil: 'networkidle' });
                await sleep(2000);

                // Look for model selector/input
                console.log('Looking for model selection field...');
                const modelSelectors = [
                    'select[name*="model"]',
                    'input[name*="model"]',
                    'select',
                    'input[type="text"]'
                ];

                let modelInput = null;
                for (const selector of modelSelectors) {
                    try {
                        const elements = await page.locator(selector).all();
                        if (elements.length > 0) {
                            modelInput = elements[0];
                            console.log(`Found potential model field: ${selector}`);
                            break;
                        }
                    } catch (e) {
                        // Try next
                    }
                }

                if (modelInput) {
                    // Try to set the model
                    console.log(`Attempting to set model to: ${model}`);
                    try {
                        await modelInput.fill(model);
                        await sleep(1000);
                    } catch (e) {
                        console.log(`Could not fill model (might be select): ${e.message}`);
                        try {
                            await modelInput.selectOption(model);
                            await sleep(1000);
                        } catch (e2) {
                            console.log(`Could not select model: ${e2.message}`);
                        }
                    }
                }

                // Take screenshot of settings with model
                const modelSettingsPath = path.join(screenshotsDir, `07-${model}-settings.png`);
                await page.screenshot({ path: modelSettingsPath, fullPage: true });
                results.screenshots.push(modelSettingsPath);
                console.log(`Screenshot saved: 07-${model}-settings.png`);

                // Test connection
                if (testButton) {
                    console.log('Testing connection for this model...');
                    await page.reload({ waitUntil: 'networkidle' });
                    await sleep(2000);

                    const testBtn = await page.locator('button:has-text("Test Connection"), button:has-text("Test")').first();
                    if (await testBtn.isVisible().catch(() => false)) {
                        await testBtn.click();
                        await sleep(3000);
                    }
                }

                // Take screenshot of connection status
                const modelConnectionPath = path.join(screenshotsDir, `08-${model}-connection-status.png`);
                await page.screenshot({ path: modelConnectionPath, fullPage: true });
                results.screenshots.push(modelConnectionPath);
                console.log(`Screenshot saved: 08-${model}-connection-status.png`);

                // Go to chat and ask the question
                console.log('Going to chat to test query...');
                await page.goto('http://localhost:5174/chat', { waitUntil: 'networkidle' });
                await sleep(2000);

                // Find the chat input field
                const chatInputSelector = 'input[placeholder*="Ask a question"], input[placeholder*="question about your database"]';
                await page.waitForSelector(chatInputSelector, { timeout: 10000 });

                // Type and submit question
                console.log('Asking about database tables...');
                await page.click(chatInputSelector);
                await page.type(chatInputSelector, 'show me all the tables in my database', { delay: 50 });
                await sleep(1000);

                const sendBtn = await page.locator('button:has-text("Send"), button[type="submit"]').first();
                await sendBtn.click();
                await sleep(2000);

                // Wait for response
                console.log('Waiting for AI response...');
                let modelResponseReceived = false;
                for (let i = 0; i < 30; i++) {
                    await sleep(2000);
                    const content = await page.content();

                    if (content.includes('Users') ||
                        content.includes('Categories') ||
                        content.includes('Products') ||
                        content.includes('Employees') ||
                        content.includes('Departments')) {
                        modelResponseReceived = true;
                        console.log(`Response received for ${model}!`);
                        break;
                    }

                    console.log(`Waiting... ${i * 2} seconds`);
                }

                // Take screenshot of model response
                const modelResponsePath = path.join(screenshotsDir, `09-${model}-query-response.png`);
                await page.screenshot({ path: modelResponsePath, fullPage: true });
                results.screenshots.push(modelResponsePath);
                console.log(`Screenshot saved: 09-${model}-query-response.png`);

                // Capture response text
                const modelResponseText = await page.evaluate(() => {
                    const messages = document.querySelectorAll('[class*="message"], [class*="chat"], div');
                    const texts = [];
                    messages.forEach(msg => {
                        const text = msg.innerText;
                        if (text && text.length > 20) {
                            texts.push(text);
                        }
                    });
                    return texts.join('\n---\n');
                });

                results.part3[model] = {
                    responseReceived: modelResponseReceived,
                    responseText: modelResponseText.substring(0, 1000)
                };

            } catch (error) {
                console.log(`Error testing model ${model}: ${error.message}`);
                results.part3[model] = {
                    error: error.message
                };
            }
        }

    } catch (error) {
        console.error('Test error:', error);
        results.error = error.message;
    } finally {
        // Save results to JSON
        const resultsPath = path.join(screenshotsDir, 'test-results.json');
        fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));
        console.log(`\nResults saved to: ${resultsPath}`);

        console.log('\n=== Test Complete ===');
        console.log(`Screenshots saved to: ${screenshotsDir}`);

        await browser.close();
    }

    return results;
}

// Run the tests
runComprehensiveTests()
    .then(results => {
        console.log('\n=== Final Results Summary ===');
        console.log('Part 1 (Chat Query):', results.part1?.responseReceived ? 'SUCCESS' : 'FAILED');
        console.log('Part 2 (Settings):', results.part2?.connectionTested ? 'SUCCESS' : 'PARTIAL');
        console.log('Part 3 (Models):');
        for (const [model, result] of Object.entries(results.part3)) {
            console.log(`  ${model}:`, result?.responseReceived ? 'SUCCESS' : result?.error ? 'ERROR' : 'FAILED');
        }
        console.log(`\nTotal screenshots: ${results.screenshots.length}`);
        process.exit(0);
    })
    .catch(error => {
        console.error('Fatal error:', error);
        process.exit(1);
    });