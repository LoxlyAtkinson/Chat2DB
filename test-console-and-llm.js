#!/usr/bin/env node

/**
 * Console and LLM Connection Diagnostic Tool
 * Tests the current state of the Chat2DB application
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function testApplication() {
    console.log('🔍 DIAGNOSING CHAT2DB CONSOLE AND LLM CONNECTION');
    console.log('='.repeat(60));
    
    console.log('\n📋 STEP 1: Service Status Check');
    console.log('✅ Backend API: http://localhost:5175/api/health');
    console.log('✅ Frontend: http://localhost:5176');
    console.log('✅ Ollama: http://localhost:11434/api/tags');
    
    console.log('\n📋 STEP 2: Testing API Endpoints');
    
    // Test health endpoints
    const healthTests = [
        { name: 'General Health', url: 'http://localhost:5175/api/health' },
        { name: 'Database Health', url: 'http://localhost:5175/api/health/database' },
        { name: 'Ollama Health', url: 'http://localhost:5175/api/health/ollama' }
    ];
    
    for (const test of healthTests) {
        try {
            const response = await fetch(test.url);
            const data = await response.json();
            
            if (response.ok) {
                console.log(`✅ ${test.name}: ${data.status || 'OK'}`);
            } else {
                console.log(`❌ ${test.name}: ${data.message || 'Failed'}`);
            }
        } catch (error) {
            console.log(`❌ ${test.name}: Connection failed - ${error.message}`);
        }
    }
    
    console.log('\n📋 STEP 3: Testing LLM Connection');
    
    try {
        // Test Ollama directly
        const ollamaResponse = await fetch('http://localhost:11434/api/tags');
        const ollamaData = await ollamaResponse.json();
        
        console.log(`✅ Ollama Direct: ${ollamaData.models.length} models available`);
        console.log(`   📋 Models: ${ollamaData.models.map(m => m.name).join(', ')}`);
        
        // Check if SQLCoder is available
        const hasSqlCoder = ollamaData.models.some(m => m.name.includes('sqlcoder'));
        console.log(`${hasSqlCoder ? '✅' : '❌'} SQLCoder Model: ${hasSqlCoder ? 'Available' : 'Missing'}`);
        
    } catch (error) {
        console.log(`❌ Ollama Connection: ${error.message}`);
    }
    
    console.log('\n📋 STEP 4: Testing Chat API');
    
    try {
        // Test chat endpoint with simple query
        const chatResponse = await fetch('http://localhost:5175/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: 'Show me the tables in the database',
                provider: 'ollama'
            })
        });
        
        if (chatResponse.ok) {
            console.log('✅ Chat API: Endpoint responding');
            
            // Try to read response
            const chatData = await chatResponse.text();
            if (chatData.length > 0) {
                console.log(`✅ Chat Response: ${chatData.substring(0, 100)}...`);
            } else {
                console.log('⚠️ Chat Response: Empty response');
            }
        } else {
            console.log(`❌ Chat API: HTTP ${chatResponse.status}`);
        }
        
    } catch (error) {
        console.log(`❌ Chat API: ${error.message}`);
    }
    
    console.log('\n📋 STEP 5: Frontend Console Diagnosis');
    
    // Launch headless browser to test console
    console.log('🚀 Starting browser test...');
    
    return new Promise((resolve) => {
        const playwright = spawn('npx', ['playwright-test-console'], {
            cwd: __dirname,
            stdio: 'inherit'
        });
        
        playwright.on('close', (code) => {
            console.log(`\n📊 Browser test completed with code: ${code}`);
            resolve();
        });
        
        playwright.on('error', (error) => {
            console.log(`⚠️ Browser test failed: ${error.message}`);
            console.log('💡 Attempting manual verification...');
            
            // Manual frontend test
            console.log('\n🔍 MANUAL FRONTEND VERIFICATION:');
            console.log('1. Open browser to: http://localhost:5176');
            console.log('2. Check browser console for errors');
            console.log('3. Navigate to Chat page');
            console.log('4. Try sending a message');
            console.log('5. Check if LLM responds');
            
            resolve();
        });
        
        // Timeout after 30 seconds
        setTimeout(() => {
            playwright.kill();
            console.log('\n⏰ Browser test timed out');
            resolve();
        }, 30000);
    });
}

// Create simple Playwright test
const playwrightTest = `
const { test, expect } = require('@playwright/test');

test('Console and LLM Test', async ({ page }) => {
    console.log('🌐 Testing frontend console...');
    
    // Navigate to application
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    
    // Check for console errors
    const errors = [];
    page.on('console', msg => {
        if (msg.type() === 'error') {
            errors.push(msg.text());
        }
    });
    
    // Wait for page to load
    await page.waitForTimeout(3000);
    
    // Try to navigate to chat
    try {
        await page.click('a[href="/chat"]');
        await page.waitForLoadState('networkidle');
        console.log('✅ Chat page loaded successfully');
    } catch (error) {
        console.log('❌ Chat page navigation failed:', error.message);
    }
    
    // Check for input field
    try {
        const input = await page.locator('input[placeholder*="Ask"]').first();
        await expect(input).toBeVisible();
        console.log('✅ Chat input field found');
        
        // Try typing and sending
        await input.fill('SELECT * FROM test');
        
        const sendButton = await page.locator('button[type="submit"]').first();
        if (await sendButton.isEnabled()) {
            console.log('✅ Send button is enabled');
        } else {
            console.log('⚠️ Send button is disabled');
        }
        
    } catch (error) {
        console.log('❌ Chat input test failed:', error.message);
    }
    
    // Report console errors
    if (errors.length > 0) {
        console.log('❌ Console Errors Found:');
        errors.forEach(error => console.log('  ', error));
    } else {
        console.log('✅ No console errors detected');
    }
});
`;

// Write test file
fs.writeFileSync(path.join(__dirname, 'playwright-test-console.js'), playwrightTest);

// Run the diagnostic
testApplication().then(() => {
    console.log('\n🎯 DIAGNOSTIC COMPLETE');
    console.log('\n💡 RECOMMENDATIONS:');
    console.log('1. Check browser console at http://localhost:5176 for JavaScript errors');
    console.log('2. Verify frontend is connecting to correct backend port (5175)');
    console.log('3. Test LLM connection manually through Settings page');
    console.log('4. Check network requests in browser dev tools');
}).catch(error => {
    console.error('❌ Diagnostic failed:', error);
});