const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const screenshotsDir = path.join(__dirname, 'test-screenshots-fixed');
if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
}

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runFixedTest() {
    console.log('\n🔧 FIXING CONNECTION ISSUES - COMPLETE TEST');
    console.log('=' .repeat(60));

    const browser = await chromium.launch({
        headless: false,
        slowMo: 500
    });

    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });

    const page = await context.newPage();

    try {
        // Step 1: Load app
        console.log('\n📍 Step 1: Loading application...');
        await page.goto('http://localhost:5174', { waitUntil: 'networkidle' });
        await sleep(2000);
        console.log('✅ App loaded');

        // Step 2: Click Settings FIRST to configure LLM
        console.log('\n📍 Step 2: Configuring LLM in Settings...');
        const settingsLink = await page.locator('text=Settings').first();
        await settingsLink.click();
        await sleep(2000);

        await page.screenshot({
            path: path.join(screenshotsDir, '01-settings-initial.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 01-settings-initial.png');

        // Click "Start Ollama" or "Test Connection" button
        console.log('\n   Attempting to start/test Ollama...');
        const startOllamaBtn = await page.locator('button:has-text("Start Ollama")').first();
        if (await startOllamaBtn.isVisible()) {
            console.log('   Found "Start Ollama" button, clicking...');
            await startOllamaBtn.click();
            await sleep(5000); // Wait for Ollama to start
        } else {
            const testBtn = await page.locator('button:has-text("Test Connection")').first();
            if (await testBtn.isVisible()) {
                console.log('   Found "Test Connection" button, clicking...');
                await testBtn.click();
                await sleep(3000);
            }
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '02-ollama-tested.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 02-ollama-tested.png');

        // Check connection status
        const statusText = await page.locator('text=/connected|disconnected/i').first().textContent().catch(() => 'unknown');
        console.log(`   Connection Status: ${statusText}`);

        // Step 3: Select a specific model
        console.log('\n📍 Step 3: Selecting SQLCoder model...');
        const modelDropdown = await page.locator('select').first();
        if (await modelDropdown.isVisible()) {
            const options = await modelDropdown.locator('option').allTextContents();
            console.log('   Available models:', options.join(', '));

            // Try to select SQLCoder
            for (const option of options) {
                if (option.toLowerCase().includes('sqlcoder')) {
                    await modelDropdown.selectOption({ label: option });
                    console.log(`   ✅ Selected: ${option}`);
                    break;
                }
            }
        }

        await sleep(1000);

        // Save settings
        const saveBtn = await page.locator('button:has-text("Save Settings")').first();
        if (await saveBtn.isVisible()) {
            await saveBtn.click();
            await sleep(2000);
            console.log('✅ Settings saved');
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '03-model-selected.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 03-model-selected.png');

        // Step 4: Navigate to Chat
        console.log('\n📍 Step 4: Navigating to Chat...');
        const chatLink = await page.locator('text=Chat').first();
        await chatLink.click();
        await sleep(2000);

        await page.screenshot({
            path: path.join(screenshotsDir, '04-chat-page.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 04-chat-page.png');

        // Step 5: Configure database connection PROPERLY
        console.log('\n📍 Step 5: Configuring database connection...');

        // Select SQLite provider
        const dbProviderSelect = await page.locator('select[name*="provider"], select').first();
        if (await dbProviderSelect.isVisible()) {
            await dbProviderSelect.selectOption('SQLite');
            console.log('✅ Selected SQLite provider');
            await sleep(500);
        }

        // Find the CORRECT connection string textarea (not chat input)
        console.log('   Looking for connection string input...');
        const connectionTextarea = await page.locator('textarea[placeholder*="connection"], textarea[placeholder*="Connection"]').first();

        if (await connectionTextarea.isVisible()) {
            await connectionTextarea.click();
            await connectionTextarea.clear();
            await connectionTextarea.fill('Data Source=C:/Users/loxly/Desktop/Projects/Loxly - Personal Projects/Chat2DB/test-data/ECommerceTest.db');
            console.log('✅ Entered SQLite connection string');
            await sleep(1000);
        } else {
            console.log('⚠️ Connection string input not found');
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '05-database-configured.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 05-database-configured.png');

        // Test database connection
        console.log('\n   Testing database connection...');
        const testDbBtn = await page.locator('button:has-text("Test connection"), button:has-text("Test Connection")').first();
        if (await testDbBtn.isVisible()) {
            await testDbBtn.click();
            await sleep(3000);
            console.log('✅ Database connection tested');
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '06-db-connection-tested.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 06-db-connection-tested.png');

        // Step 6: Ask query in CHAT INPUT (not connection string)
        console.log('\n📍 Step 6: Asking query in chat...');

        // Find the chat input at the BOTTOM of the page
        const chatInputs = await page.locator('input[placeholder*="Ask"], input[placeholder*="question"], textarea').all();

        console.log(`   Found ${chatInputs.length} potential input fields`);

        // Use the LAST input (bottom of page = chat input)
        const chatInput = chatInputs[chatInputs.length - 1];

        if (chatInput && await chatInput.isVisible()) {
            await chatInput.click();
            await chatInput.clear();
            await chatInput.type('show me all the tables in my database', { delay: 50 });
            console.log('✅ Typed query in chat input');
            await sleep(1000);

            // Click Send
            const sendBtn = await page.locator('button:has-text("Send"), button[type="submit"]').last();
            const isEnabled = await sendBtn.isEnabled().catch(() => false);

            console.log(`   Send button enabled: ${isEnabled}`);

            if (isEnabled) {
                await sendBtn.click();
                console.log('✅ Query submitted');

                // Wait for response
                console.log('⏳ Waiting for AI response...');
                await sleep(5000);

                // Wait for actual response
                for (let i = 0; i < 30; i++) {
                    const hasResponse = await page.locator('text=/Categories|Users|Products|Orders|table/i').isVisible().catch(() => false);
                    if (hasResponse) {
                        console.log('✅ Response received!');
                        break;
                    }
                    await sleep(2000);
                    console.log(`   Waiting... ${i * 2}s`);
                }
            } else {
                console.log('⚠️ Send button not enabled - query may not be in correct field');
            }
        } else {
            console.log('⚠️ Chat input not found');
        }

        await page.screenshot({
            path: path.join(screenshotsDir, '07-query-response.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 07-query-response.png');

        // Step 7: Check LLM connection status sidebar
        console.log('\n📍 Step 7: Checking LLM connection status...');
        const llmStatus = await page.locator('text=/connected|disconnected/i').first().textContent().catch(() => 'unknown');
        console.log(`   LLM Status in sidebar: ${llmStatus}`);

        await page.screenshot({
            path: path.join(screenshotsDir, '08-final-state.png'),
            fullPage: true
        });
        console.log('✅ Screenshot: 08-final-state.png');

        console.log('\n✅ FIXED TEST COMPLETED!');
        console.log(`📸 Screenshots: ${screenshotsDir}`);

    } catch (error) {
        console.error('\n❌ ERROR:', error.message);
        await page.screenshot({
            path: path.join(screenshotsDir, 'ERROR.png'),
            fullPage: true
        });
    } finally {
        console.log('\n🔍 Keeping browser open for 15 seconds...');
        await sleep(15000);
        await browser.close();
    }
}

runFixedTest().catch(console.error);