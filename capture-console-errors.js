const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function captureConsoleAndNetworkErrors() {
    console.log('\n🔍 CAPTURING CONSOLE AND NETWORK ERRORS');
    console.log('=' .repeat(60));

    const browser = await chromium.launch({
        headless: false,
        slowMo: 500
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    // Arrays to store errors
    const consoleErrors = [];
    const networkErrors = [];
    const apiCalls = [];

    // Capture console messages
    page.on('console', msg => {
        const text = msg.text();
        const type = msg.type();

        if (type === 'error') {
            consoleErrors.push({ type, text, timestamp: new Date().toISOString() });
            console.log(`❌ CONSOLE ERROR: ${text}`);
        } else if (type === 'warning') {
            console.log(`⚠️  CONSOLE WARNING: ${text}`);
        }
    });

    // Capture network requests and failures
    page.on('request', request => {
        const url = request.url();
        if (url.includes('api') || url.includes('localhost:5175')) {
            apiCalls.push({
                method: request.method(),
                url: url,
                timestamp: new Date().toISOString()
            });
            console.log(`📤 API REQUEST: ${request.method()} ${url}`);
        }
    });

    page.on('response', response => {
        const url = response.url();
        const status = response.status();

        if (url.includes('api') || url.includes('localhost:5175')) {
            if (status >= 400) {
                networkErrors.push({
                    url: url,
                    status: status,
                    statusText: response.statusText(),
                    timestamp: new Date().toISOString()
                });
                console.log(`❌ API ERROR: ${status} ${response.statusText()} - ${url}`);
            } else {
                console.log(`✅ API SUCCESS: ${status} - ${url}`);
            }
        }
    });

    page.on('requestfailed', request => {
        const url = request.url();
        const failure = request.failure();
        networkErrors.push({
            url: url,
            error: failure ? failure.errorText : 'Unknown error',
            timestamp: new Date().toISOString()
        });
        console.log(`❌ REQUEST FAILED: ${url} - ${failure ? failure.errorText : 'Unknown'}`);
    });

    try {
        // Step 1: Load the app
        console.log('\n📍 Loading Chat2DB...');
        await page.goto('http://localhost:5174', { waitUntil: 'networkidle' });
        await page.waitForTimeout(2000);

        // Step 2: Go to Settings
        console.log('\n📍 Navigating to Settings...');
        await page.locator('text=Settings').first().click();
        await page.waitForTimeout(2000);

        // Step 3: Click "Start Ollama" button
        console.log('\n📍 Clicking "Start Ollama" button...');
        const startOllamaBtn = await page.locator('button:has-text("Start Ollama")').first();

        if (await startOllamaBtn.isVisible()) {
            console.log('   Found "Start Ollama" button');
            await startOllamaBtn.click();
            console.log('   Clicked! Waiting for response...');
            await page.waitForTimeout(5000);
        } else {
            console.log('   "Start Ollama" button not found, trying "Test Connection"...');
            const testBtn = await page.locator('button:has-text("Test Connection")').first();
            if (await testBtn.isVisible()) {
                await testBtn.click();
                await page.waitForTimeout(3000);
            }
        }

        // Step 4: Check connection status
        console.log('\n📍 Checking connection status...');
        const statusText = await page.locator('text=/Error|Disconnected|Connected/i').first().textContent();
        console.log(`   Status: ${statusText}`);

        // Step 5: Try navigating to Chat
        console.log('\n📍 Navigating to Chat...');
        await page.locator('text=Chat').first().click();
        await page.waitForTimeout(2000);

        // Step 6: Check if LLM connection panel exists
        const llmPanel = await page.locator('text=/LLM Connection|connected|disconnected/i').first().textContent().catch(() => 'Not found');
        console.log(`   LLM Panel Status: ${llmPanel}`);

        console.log('\n📍 Waiting 10 more seconds to capture any delayed errors...');
        await page.waitForTimeout(10000);

    } catch (error) {
        console.error('\n❌ TEST ERROR:', error.message);
    }

    // Summary Report
    console.log('\n' + '='.repeat(60));
    console.log('📊 ERROR SUMMARY REPORT');
    console.log('='.repeat(60));

    console.log(`\n🔴 Console Errors: ${consoleErrors.length}`);
    consoleErrors.forEach((err, i) => {
        console.log(`   ${i + 1}. ${err.text}`);
    });

    console.log(`\n🔴 Network Errors: ${networkErrors.length}`);
    networkErrors.forEach((err, i) => {
        console.log(`   ${i + 1}. ${err.status || 'FAILED'} - ${err.url}`);
        if (err.error) console.log(`      Error: ${err.error}`);
    });

    console.log(`\n📡 API Calls Made: ${apiCalls.length}`);
    apiCalls.forEach((call, i) => {
        console.log(`   ${i + 1}. ${call.method} ${call.url}`);
    });

    // Save to file
    const report = {
        consoleErrors,
        networkErrors,
        apiCalls,
        summary: {
            totalConsoleErrors: consoleErrors.length,
            totalNetworkErrors: networkErrors.length,
            totalApiCalls: apiCalls.length
        }
    };

    const reportPath = path.join(__dirname, 'error-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n💾 Full report saved to: ${reportPath}`);

    console.log('\n🔍 Keeping browser open for 15 seconds for manual inspection...');
    await page.waitForTimeout(15000);
    await browser.close();
}

captureConsoleAndNetworkErrors().catch(console.error);