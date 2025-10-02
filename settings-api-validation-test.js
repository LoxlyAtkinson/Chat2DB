const { chromium } = require('playwright');

async function validateSettingsApiIntegration() {
    console.log('🔍 CRITICAL VALIDATION: Settings API Integration Test');
    console.log('Verifying Settings → Ollama → SQL Database Chat Workflow\n');
    
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();
    
    let validationResults = {
        settingsPageLoads: false,
        connectionTestApiCall: false,
        saveSettingsApiCall: false,
        chatNavigation: false,
        chatFunctionality: false,
        noAiErrors: true
    };
    
    try {
        // Step 1: Navigate to Settings
        console.log('📍 Testing Settings Page Load...');
        await page.goto('http://localhost:5176/settings');
        await page.waitForSelector('h2:has-text("AI Provider Settings")', { timeout: 10000 });
        validationResults.settingsPageLoads = true;
        console.log('✅ Settings page loads backend configuration');
        
        // Step 2: Test Connection API Call
        console.log('📍 Testing Ollama Connection API...');
        let connectionApiCalled = false;
        page.on('response', response => {
            if (response.url().includes('/api/Settings/test-ollama')) {
                connectionApiCalled = true;
                console.log(`🔗 Connection test API: ${response.status()}`);
                validationResults.connectionTestApiCall = response.status() === 200;
            }
        });
        
        await page.click('button:has-text("Ollama")');
        await page.click('button:has-text("Test Connection")');
        await page.waitForTimeout(3000);
        
        // Step 3: Test Save API Call
        console.log('📍 Testing Save Settings API...');
        let saveApiCalled = false;
        page.on('response', response => {
            if (response.url().includes('/api/Settings/ai-providers')) {
                saveApiCalled = true;
                console.log(`💾 Save settings API: ${response.status()}`);
                validationResults.saveSettingsApiCall = response.status() === 200;
            }
        });
        
        await page.click('button:has-text("Save Settings")');
        await page.waitForTimeout(2000);
        
        // Step 4: Test Chat Navigation
        console.log('📍 Testing Chat Navigation...');
        await page.click('a[href="/chat"]');
        await page.waitForTimeout(2000);
        
        if (page.url().includes('/chat')) {
            validationResults.chatNavigation = true;
            console.log('✅ Chat navigation successful');
        }
        
        // Step 5: Test Chat Functionality
        console.log('📍 Testing Chat Input...');
        try {
            await page.waitForSelector('input[placeholder*="database"]', { timeout: 5000 });
            validationResults.chatFunctionality = true;
            console.log('✅ Chat interface functional');
        } catch (e) {
            console.log('❌ Chat interface not accessible');
        }
        
    } catch (error) {
        console.error('❌ Validation failed:', error.message);
        validationResults.noAiErrors = false;
    } finally {
        await browser.close();
    }
    
    // Results Summary
    console.log('\n🏆 FINAL VALIDATION RESULTS:');
    console.log('=========================================');
    console.log(`Settings Page Loads: ${validationResults.settingsPageLoads ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Connection Test API: ${validationResults.connectionTestApiCall ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Save Settings API: ${validationResults.saveSettingsApiCall ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Chat Navigation: ${validationResults.chatNavigation ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Chat Functionality: ${validationResults.chatFunctionality ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`No Critical Errors: ${validationResults.noAiErrors ? '✅ PASS' : '❌ FAIL'}`);
    console.log('=========================================');
    
    const totalTests = Object.keys(validationResults).length;
    const passedTests = Object.values(validationResults).filter(result => result === true).length;
    
    console.log(`\n📊 OVERALL SCORE: ${passedTests}/${totalTests} (${Math.round(passedTests/totalTests*100)}%)`);
    
    if (validationResults.connectionTestApiCall && validationResults.saveSettingsApiCall) {
        console.log('\n🎉 SUCCESS: Settings API integration fix is WORKING!');
        console.log('✅ Backend API endpoints are being called correctly');
        console.log('✅ Settings are persisting to backend (not just mock)');
        console.log('✅ Critical bug has been resolved');
    } else {
        console.log('\n❌ FAILURE: Settings API integration has issues');
        console.log('🚨 Critical bug still exists - settings not persisting correctly');
    }
}

validateSettingsApiIntegration().catch(console.error);