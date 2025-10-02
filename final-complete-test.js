const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const screenshotsDir = path.join(__dirname, 'test-screenshots-complete');
if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
}

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runCompleteTest() {
    console.log('\n🚀 STARTING COMPLETE CHAT2DB TESTING WITH PLAYWRIGHT');
    console.log('=' .repeat(60));

    const browser = await chromium.launch({
        headless: false,
        slowMo: 1000 // Slow down for visibility
    });

    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });

    const page = await context.newPage();

    try {
        // Step 1: Navigate to root
        console.log('\n📍 Step 1: Loading Chat2DB application...');
        await page.goto('http://localhost:5174', { waitUntil: 'networkidle' });
        await sleep(2000);

        await page.screenshot({
            path: path.join(screenshotsDir, '01-app-loaded.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 01-app-loaded.png');

        // Step 2: Click on Chat in sidebar
        console.log('\n📍 Step 2: Navigating to Chat page...');
        const chatLink = await page.locator('text=Chat').first();
        await chatLink.click();
        await sleep(2000);

        await page.screenshot({
            path: path.join(screenshotsDir, '02-chat-page.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 02-chat-page.png');

        // Step 3: Configure database connection
        console.log('\n📍 Step 3: Configuring SQLite database...');

        // Look for database provider dropdown
        const dbProviderDropdown = await page.locator('select').first();
        if (await dbProviderDropdown.isVisible()) {
            await dbProviderDropdown.selectOption('SQLite');
            console.log('✅ Selected SQLite provider');
        }

        // Enter connection string
        const connectionInput = await page.locator('textarea, input[placeholder*="connection"], input[placeholder*="Connection"]').first();
        if (await connectionInput.isVisible()) {
            await connectionInput.click();
            await connectionInput.fill('Data Source=C:/Users/loxly/Desktop/Projects/Loxly - Personal Projects/Chat2DB/test-data/ECommerceTest.db');
            console.log('✅ Entered SQLite database path');
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '03-database-configured.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 03-database-configured.png');

        // Step 4: Test database connection
        console.log('\n📍 Step 4: Testing database connection...');
        const testButton = await page.locator('button:has-text("Test connection"), button:has-text("Test Connection")').first();
        if (await testButton.isVisible()) {
            await testButton.click();
            await sleep(3000);
            console.log('✅ Clicked Test Connection');
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '04-connection-tested.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 04-connection-tested.png');

        // Step 5: Ask query in chat
        console.log('\n📍 Step 5: Asking query in chat...');
        const chatInput = await page.locator('input[placeholder*="Ask"], input[placeholder*="question"], textarea').first();

        if (await chatInput.isVisible()) {
            await chatInput.click();
            await chatInput.type('show me all the tables in my database', { delay: 100 });
            console.log('✅ Typed query');

            await sleep(1000);

            // Click Send button
            const sendButton = await page.locator('button:has-text("Send"), button[type="submit"]').first();
            if (await sendButton.isEnabled()) {
                await sendButton.click();
                console.log('✅ Clicked Send');

                // Wait for response
                console.log('⏳ Waiting for AI response...');
                await sleep(5000);

                // Keep waiting if still loading
                for (let i = 0; i < 20; i++) {
                    const isLoading = await page.locator('text=/Processing|Loading|Thinking/i').isVisible().catch(() => false);
                    if (!isLoading) break;
                    console.log(`   Still processing... ${i * 2}s`);
                    await sleep(2000);
                }

                console.log('✅ Response received');
            } else {
                console.log('⚠️ Send button not enabled');
            }
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '05-query-response.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 05-query-response.png');

        // Step 6: Navigate to Settings
        console.log('\n📍 Step 6: Navigating to Settings...');
        const settingsLink = await page.locator('text=Settings').first();
        await settingsLink.click();
        await sleep(2000);

        await page.screenshot({
            path: path.join(screenshotsDir, '06-settings-page.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 06-settings-page.png');

        // Step 7: Check Ollama configuration
        console.log('\n📍 Step 7: Checking Ollama configuration...');

        // Look for model dropdown
        const modelDropdown = await page.locator('select').first();
        if (await modelDropdown.isVisible()) {
            const options = await modelDropdown.locator('option').allTextContents();
            console.log('✅ Available models:', options.join(', '));
        }

        // Test Ollama connection
        const testOllamaButton = await page.locator('button:has-text("Test Connection"), button:has-text("Test")').first();
        if (await testOllamaButton.isVisible()) {
            await testOllamaButton.click();
            await sleep(3000);
            console.log('✅ Tested Ollama connection');
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '07-ollama-config.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 07-ollama-config.png');

        // Step 8: Test with different models
        console.log('\n📍 Step 8: Testing different models...');

        const modelsToTest = ['sqlcoder', 'codellama', 'qwen'];

        for (const modelName of modelsToTest) {
            console.log(`\n   Testing model: ${modelName}`);

            // Try to find and select model
            const modelSelect = await page.locator('select').first();
            if (await modelSelect.isVisible()) {
                const options = await modelSelect.locator('option').all();

                for (const option of options) {
                    const text = await option.textContent();
                    if (text.toLowerCase().includes(modelName.toLowerCase())) {
                        await modelSelect.selectOption({ label: text });
                        console.log(`   ✅ Selected ${text}`);
                        await sleep(1000);
                        break;
                    }
                }
            }

            await page.screenshot({
                path: path.join(screenshotsDir, `08-model-${modelName}.png`),
                fullPage: true
            });
            console.log(`   ✅ Screenshot: 08-model-${modelName}.png`);

            // Go back to chat and test
            const chatLinkAgain = await page.locator('text=Chat').first();
            await chatLinkAgain.click();
            await sleep(2000);

            // Ask same question
            const chatInputAgain = await page.locator('input[placeholder*="Ask"], input[placeholder*="question"], textarea').first();
            if (await chatInputAgain.isVisible()) {
                await chatInputAgain.click();
                await chatInputAgain.fill('');
                await chatInputAgain.type('show me all the tables in my database', { delay: 50 });

                const sendBtnAgain = await page.locator('button:has-text("Send")').first();
                if (await sendBtnAgain.isEnabled()) {
                    await sendBtnAgain.click();
                    await sleep(5000);
                    console.log(`   ✅ Query sent with ${modelName}`);
                }
            }

            await page.screenshot({
                path: path.join(screenshotsDir, `09-response-${modelName}.png`),
                fullPage: true
            });
            console.log(`   ✅ Screenshot: 09-response-${modelName}.png`);

            // Go back to settings for next model
            const settingsLinkAgain = await page.locator('text=Settings').first();
            await settingsLinkAgain.click();
            await sleep(1000);
        }

        console.log('\n✅ ALL TESTING COMPLETED!');
        console.log(`📸 Screenshots saved to: ${screenshotsDir}`);

    } catch (error) {
        console.error('\n❌ ERROR:', error.message);
        await page.screenshot({
            path: path.join(screenshotsDir, 'ERROR.png'),
            fullPage: true
        });
    } finally {
        console.log('\n🔍 Keeping browser open for 10 seconds for review...');
        await sleep(10000);
        await browser.close();
        console.log('✅ Browser closed');
    }
}

runCompleteTest().catch(console.error);