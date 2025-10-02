const { chromium } = require('playwright');

async function comprehensiveDatabaseLLMTest() {
  console.log('🧪 COMPREHENSIVE DATABASE + LLM CONNECTIVITY TEST');
  console.log('==================================================');
  console.log('📋 Test Plan:');
  console.log('1. Is there a database?');
  console.log('2. What type of database? (MySQL, SQL Server, DBISAM, etc.)');
  console.log('3. Can we connect to the database? Test it?');
  console.log('4. Can we connect to large language model?');
  console.log('5. Can we connect ALL local LLMs in the list?');
  console.log('6. Are connection statuses TRUE or FALSE?');
  console.log('7. Can we query actual data with LLM+DB linked?');
  console.log('8. Check IQ Retail data sources "full scan" feature\n');

  let browser, context, page;

  const testResults = {
    databaseExists: false,
    databaseType: 'Unknown',
    databaseConnectable: false,
    llmConnectable: false,
    workingLLMs: [],
    failedLLMs: [],
    dataQueryWorking: false,
    iqRetailFullScan: false,
    actualConnectionsVerified: {
      database: false,
      llm: false
    }
  };

  try {
    browser = await chromium.launch({
      headless: false,
      slowMo: 300,
      timeout: 600000 // 10 minutes
    });

    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    });

    page = await context.newPage();
    context.setDefaultTimeout(180000); // 3 minutes for operations

    // Enhanced logging
    let apiCalls = [];
    page.on('request', request => {
      if (request.url().includes('/api/')) {
        apiCalls.push({ method: request.method(), url: request.url(), timestamp: new Date() });
        console.log(`🌐 API Request: ${request.method()} ${request.url()}`);
      }
    });

    page.on('response', response => {
      if (response.url().includes('/api/')) {
        console.log(`📡 API Response: ${response.status()} ${response.url()}`);
        if (response.status() >= 400) {
          console.log(`❌ API Error: ${response.status()} ${response.url()}`);
        }
      }
    });

    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`🚨 Browser Error: ${msg.text()}`);
      }
    });

    console.log('\n🔗 STEP 1: Navigate to Application and Check Database');
    await page.goto('http://localhost:5176', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'test-screenshots/01-initial-load.png', fullPage: true });

    // Wait for initial API calls to complete
    await page.waitForTimeout(3000);

    // Check database existence and type through API calls
    console.log('\n📊 STEP 2: Analyzing Database Connection via API');
    try {
      const response = await page.evaluate(async () => {
        try {
          const dbInfo = await fetch('/api/database/info');
          return await dbInfo.json();
        } catch (e) {
          return { error: e.message };
        }
      });

      if (response && !response.error) {
        testResults.databaseExists = true;
        testResults.databaseType = response.provider || 'Unknown';
        console.log(`✅ Database Found: ${response.provider || 'Unknown Provider'}`);
        console.log(`📄 Connection String Pattern: ${response.connectionString?.substring(0, 50)}...`);
        console.log(`🗃️ Database Name: ${response.database || 'Not specified'}`);
      } else {
        console.log(`❌ Database API Error: ${response?.error || 'No response'}`);
      }
    } catch (error) {
      console.log(`❌ Database Check Failed: ${error.message}`);
    }

    console.log('\n⚙️ STEP 3: Navigate to Settings for Connection Testing');
    
    // Find and click Settings
    await page.locator('a[href="/settings"]').click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-screenshots/02-settings-page.png', fullPage: true });

    // Test Database Connection
    console.log('\n🔌 STEP 4: Test Database Connection');
    
    const testConnectionButton = page.locator('button:has-text("Test")').first();
    if (await testConnectionButton.isVisible({ timeout: 5000 })) {
      console.log('🧪 Testing database connection...');
      await testConnectionButton.click();
      await page.waitForTimeout(5000);
      
      // Check for success/failure indicators
      const successIndicators = [
        'text=success',
        'text=successful',
        'text=connected',
        '[class*="success"]',
        '[style*="green"]'
      ];
      
      let connectionWorking = false;
      for (const indicator of successIndicators) {
        try {
          if (await page.locator(indicator).isVisible({ timeout: 3000 })) {
            connectionWorking = true;
            console.log('✅ Database connection test: SUCCESS');
            break;
          }
        } catch (e) { continue; }
      }
      
      if (!connectionWorking) {
        console.log('❌ Database connection test: FAILED or unclear result');
        await page.screenshot({ path: 'test-screenshots/03-db-test-failed.png', fullPage: true });
      } else {
        testResults.databaseConnectable = true;
      }
    } else {
      console.log('⚠️ No database test button found');
    }

    console.log('\n🤖 STEP 5: Test ALL Available LLM Models');
    
    // List of models to test systematically
    const modelsToTest = [
      'llama3.1:8b',
      'llama3.1:latest', 
      'llama3:latest',
      'llama3:8b',
      'qwen2.5:7b',
      'qwen2.5:latest',
      'sqlcoder:latest',
      'sqlcoder:7b',
      'codellama:13b',
      'codellama:latest',
      'phi3:latest',
      'mistral:latest',
      'gemma:7b',
      'gemma:latest',
      'deepseek-coder:latest'
    ];

    // Find AI provider configuration section
    const providerSelectors = [
      'select:has-text("Ollama")',
      'select:has-text("OpenAI")',
      'button:has-text("Ollama")',
      '[data-testid*="ai-provider"]'
    ];

    // Ensure Ollama is selected as provider
    for (const selector of providerSelectors) {
      try {
        const element = page.locator(selector).first();
        if (await element.isVisible({ timeout: 2000 })) {
          if (await element.evaluate(el => el.tagName.toLowerCase()) === 'select') {
            await element.selectOption('Ollama');
            console.log('✅ Selected Ollama as AI provider');
          }
          break;
        }
      } catch (e) { continue; }
    }

    // Test each model
    const modelInputSelectors = [
      'input[name*="model"]',
      'input[placeholder*="model"]',
      'select[name*="model"]',
      'input[id*="model"]'
    ];

    let modelInput = null;
    for (const selector of modelInputSelectors) {
      try {
        modelInput = page.locator(selector).first();
        if (await modelInput.isVisible({ timeout: 2000 })) {
          console.log(`✅ Found model input: ${selector}`);
          break;
        }
      } catch (e) { continue; }
    }

    if (modelInput) {
      for (const model of modelsToTest) {
        console.log(`🧪 Testing model: ${model}`);
        
        try {
          // Clear and enter model name
          await modelInput.fill('');
          await modelInput.fill(model);
          await page.waitForTimeout(500);

          // Look for test/save button and click
          const actionButtons = [
            'button:has-text("Test")',
            'button:has-text("Save")',
            'button[type="submit"]'
          ];

          let actionTaken = false;
          for (const buttonSelector of actionButtons) {
            try {
              const button = page.locator(buttonSelector).first();
              if (await button.isVisible({ timeout: 2000 }) && await button.isEnabled()) {
                await button.click();
                actionTaken = true;
                console.log(`  ⚡ Clicked ${buttonSelector}`);
                break;
              }
            } catch (e) { continue; }
          }

          if (actionTaken) {
            // Wait for response - generous timeout for model loading
            await page.waitForTimeout(15000);

            // Check for success indicators
            const modelTestSuccessful = await page.evaluate(() => {
              const successText = ['success', 'connected', 'available', 'ready', 'ok'];
              const errorText = ['error', 'failed', 'unavailable', 'not found', '404', '500'];
              
              const pageText = document.body.innerText.toLowerCase();
              
              const hasSuccess = successText.some(text => pageText.includes(text));
              const hasError = errorText.some(text => pageText.includes(text));
              
              return { hasSuccess, hasError, pageText: pageText.substring(0, 200) };
            });

            if (modelTestSuccessful.hasSuccess && !modelTestSuccessful.hasError) {
              console.log(`  ✅ Model ${model}: SUCCESS`);
              testResults.workingLLMs.push(model);
              testResults.llmConnectable = true;
            } else {
              console.log(`  ❌ Model ${model}: FAILED`);
              testResults.failedLLMs.push(model);
            }

            await page.screenshot({ path: `test-screenshots/model-test-${model.replace(':', '-')}.png`, fullPage: true });
          } else {
            console.log(`  ⚠️ No action button found for ${model}`);
            testResults.failedLLMs.push(model);
          }

        } catch (error) {
          console.log(`  ❌ Error testing ${model}: ${error.message}`);
          testResults.failedLLMs.push(model);
        }

        // Small delay between tests
        await page.waitForTimeout(1000);
      }
    } else {
      console.log('❌ Could not find model input field');
    }

    console.log('\n💬 STEP 6: Navigate to Chat and Test LLM+DB Integration');
    
    // Navigate to chat
    await page.locator('a[href="/chat"], a[href="/"], text=Chat').first().click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-screenshots/04-chat-page.png', fullPage: true });

    // Prepare a simple, fast query that we can predict the result for
    const testQueries = [
      "SELECT 1 as test_number", // Should return: 1
      "SELECT GETDATE() as current_time", // Should return current timestamp
      "SHOW TABLES", // Should list tables
      "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES", // Should return table count
    ];

    const chatInput = page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"], input[type="text"]').first();
    
    if (await chatInput.isVisible({ timeout: 5000 })) {
      for (const query of testQueries) {
        console.log(`🔍 Testing query: "${query}"`);
        
        try {
          await chatInput.fill(query);
          
          const sendButton = page.locator('button[type="submit"], button:has-text("Send")').first();
          await sendButton.click();
          
          console.log('  ⏳ Waiting for response (max 60 seconds)...');
          
          // Monitor for response with reasonable timeout
          let responseReceived = false;
          const startTime = Date.now();
          const maxWaitTime = 60000; // 1 minute for simple queries

          while (Date.now() - startTime < maxWaitTime && !responseReceived) {
            try {
              // Look for actual response content
              const responseElements = await page.locator('article:has-text("SELECT"), article:has-text("1"), article:has-text("tables"), article:has-text("error")').all();
              
              if (responseElements.length > 0) {
                for (const element of responseElements) {
                  const text = await element.textContent();
                  if (text && text.length > 10) { // Substantial response
                    console.log(`  ✅ Response received: ${text.substring(0, 100)}...`);
                    testResults.dataQueryWorking = true;
                    responseReceived = true;
                    break;
                  }
                }
              }
              
              if (!responseReceived) {
                await page.waitForTimeout(2000);
              }
            } catch (e) {
              await page.waitForTimeout(2000);
            }
          }

          if (!responseReceived) {
            console.log(`  ❌ No response received for: "${query}"`);
          }

          await page.screenshot({ path: `test-screenshots/query-${testQueries.indexOf(query) + 1}.png`, fullPage: true });
          
        } catch (error) {
          console.log(`  ❌ Error testing query "${query}": ${error.message}`);
        }

        // Wait between queries
        await page.waitForTimeout(3000);
      }
    } else {
      console.log('❌ Chat input not found');
    }

    console.log('\n📂 STEP 7: Check IQ Retail Data Sources "Full Scan" Feature');
    
    // Navigate to data sources (if exists)
    const dataSourcesNav = page.locator('a[href*="sources"], a[href*="data"], text=Sources, text=Data').first();
    if (await dataSourcesNav.isVisible({ timeout: 5000 })) {
      await dataSourcesNav.click();
      await page.waitForTimeout(2000);
      
      // Look for IQ Retail or scan functionality
      const iqRetailElements = await page.locator('text=IQ Retail, text=retail, text=148, text=full scan').all();
      
      if (iqRetailElements.length > 0) {
        console.log('✅ Found IQ Retail references');
        
        // Look for "full scan" button/link
        const fullScanElements = [
          'button:has-text("full scan")',
          'a:has-text("full scan")',
          'text=open the full scan',
          'button:has-text("review all")'
        ];
        
        let fullScanFound = false;
        for (const selector of fullScanElements) {
          try {
            const element = page.locator(selector).first();
            if (await element.isVisible({ timeout: 3000 })) {
              console.log('✅ Found "full scan" option');
              await element.click();
              await page.waitForTimeout(2000);
              testResults.iqRetailFullScan = true;
              fullScanFound = true;
              break;
            }
          } catch (e) { continue; }
        }
        
        if (!fullScanFound) {
          console.log('❌ "Full scan" option mentioned but not clickable/accessible');
        }
        
        await page.screenshot({ path: 'test-screenshots/05-iq-retail-scan.png', fullPage: true });
      } else {
        console.log('⚠️ No IQ Retail data sources found');
      }
    } else {
      console.log('⚠️ Data Sources navigation not found');
    }

    // Final verification of actual connections
    console.log('\n🔍 STEP 8: VERIFY ACTUAL CONNECTION STATUS vs CLAIMED STATUS');
    
    // Check what the UI claims vs reality
    await page.goto('http://localhost:5176/settings');
    await page.waitForTimeout(2000);
    
    const connectionStatus = await page.evaluate(() => {
      const statusText = document.body.innerText;
      return {
        claimsConnected: statusText.includes('Connected') || statusText.includes('Success'),
        claimsDbWorking: statusText.includes('database') && (statusText.includes('connected') || statusText.includes('success')),
        claimsLlmWorking: statusText.includes('ollama') && (statusText.includes('connected') || statusText.includes('available'))
      };
    });

    testResults.actualConnectionsVerified.database = testResults.databaseConnectable && connectionStatus.claimsDbWorking;
    testResults.actualConnectionsVerified.llm = testResults.workingLLMs.length > 0 && connectionStatus.claimsLlmWorking;

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await page.screenshot({ path: 'test-screenshots/06-final-state.png', fullPage: true });

    if (browser) {
      await browser.close();
    }

    // COMPREHENSIVE RESULTS REPORT
    console.log('\n📊 COMPREHENSIVE TEST RESULTS');
    console.log('=====================================');
    console.log(`1. ❓ Is there a database? ${testResults.databaseExists ? '✅ YES' : '❌ NO'}`);
    console.log(`2. 🗃️  Database Type: ${testResults.databaseType}`);
    console.log(`3. 🔌 Database Connectable: ${testResults.databaseConnectable ? '✅ YES' : '❌ NO'}`);
    console.log(`4. 🤖 LLM Connectable: ${testResults.llmConnectable ? '✅ YES' : '❌ NO'}`);
    console.log(`5. ✅ Working LLMs (${testResults.workingLLMs.length}): ${testResults.workingLLMs.join(', ') || 'NONE'}`);
    console.log(`6. ❌ Failed LLMs (${testResults.failedLLMs.length}): ${testResults.failedLLMs.join(', ') || 'NONE'}`);
    console.log(`7. 📊 Data Query Working: ${testResults.dataQueryWorking ? '✅ YES' : '❌ NO'}`);
    console.log(`8. 📂 IQ Retail Full Scan: ${testResults.iqRetailFullScan ? '✅ ACCESSIBLE' : '❌ NOT ACCESSIBLE'}`);
    
    console.log('\n🔍 TRUTH vs CLAIMS:');
    console.log(`📊 Database - Claimed vs Actual: ${testResults.actualConnectionsVerified.database ? '✅ MATCH' : '❌ MISMATCH'}`);
    console.log(`🤖 LLM - Claimed vs Actual: ${testResults.actualConnectionsVerified.llm ? '✅ MATCH' : '❌ MISMATCH'}`);

    console.log('\n📈 OVERALL STATUS:');
    if (testResults.databaseExists && testResults.databaseConnectable && testResults.workingLLMs.length > 0 && testResults.dataQueryWorking) {
      console.log('🎉 FULL INTEGRATION WORKING - Database + LLM + Queries all functional');
    } else {
      console.log('⚠️  PARTIAL OR FAILED INTEGRATION - Some components not working properly');
    }

    return testResults;
  }
}

// Create directory and run test
const fs = require('fs');
if (!fs.existsSync('test-screenshots')) {
  fs.mkdirSync('test-screenshots');
}

comprehensiveDatabaseLLMTest().then(results => {
  console.log('\n🏁 Test completed. Check test-screenshots/ for visual evidence.');
}).catch(console.error);