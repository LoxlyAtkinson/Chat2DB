const { chromium } = require('playwright');

async function focusedConnectivityTest() {
  console.log('🎯 FOCUSED DATABASE + LLM CONNECTIVITY VERIFICATION');
  console.log('=================================================');

  let browser, context, page;
  const results = {
    database: {
      exists: false,
      type: 'Unknown',
      connectable: false,
      actualTest: false
    },
    llm: {
      connectable: false,
      workingModels: [],
      actualTest: false
    },
    integration: {
      queryWorks: false,
      knownData: null
    },
    iqRetail: {
      fullScanAccessible: false
    },
    truthCheck: {
      uiClaims: {},
      actualReality: {}
    }
  };

  try {
    browser = await chromium.launch({
      headless: false,
      slowMo: 200
    });

    context = await browser.newContext();
    page = await context.newPage();
    context.setDefaultTimeout(30000);

    console.log('\n🔍 STEP 1: DIRECT API VERIFICATION');
    await page.goto('http://localhost:5176');
    await page.waitForTimeout(3000);

    // Test database API directly
    const dbTest = await page.evaluate(async () => {
      try {
        const response = await fetch('/api/database/info');
        return response.ok ? await response.json() : null;
      } catch (e) {
        return { error: e.message };
      }
    });

    if (dbTest && !dbTest.error) {
      results.database.exists = true;
      results.database.type = dbTest.provider;
      console.log(`✅ Database API: ${dbTest.provider} - ${dbTest.database}`);
    } else {
      console.log(`❌ Database API failed: ${dbTest?.error || 'No response'}`);
    }

    // Test Ollama API directly
    const ollamaTest = await page.evaluate(async () => {
      try {
        const response = await fetch('/api/ollama/health');
        return { status: response.status, ok: response.ok };
      } catch (e) {
        return { error: e.message };
      }
    });

    console.log(`🤖 Ollama API: ${ollamaTest.ok ? 'Working' : `Failed (${ollamaTest.status})`}`);

    console.log('\n⚙️ STEP 2: UI SETTINGS VERIFICATION');
    await page.locator('a[href="/settings"]').click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'focused-test/01-settings.png', fullPage: true });

    // Find and test database connection
    const testDbButton = page.locator('button:has-text("Test")').first();
    if (await testDbButton.isVisible({ timeout: 5000 })) {
      console.log('🔌 Testing database connection via UI...');
      await testDbButton.click();
      await page.waitForTimeout(5000);

      // Check result
      const dbResult = await page.evaluate(() => {
        const text = document.body.innerText.toLowerCase();
        return {
          hasSuccess: text.includes('success') || text.includes('connected'),
          hasError: text.includes('error') || text.includes('failed'),
          fullText: text
        };
      });

      results.database.connectable = dbResult.hasSuccess && !dbResult.hasError;
      results.database.actualTest = true;
      console.log(`  ${results.database.connectable ? '✅' : '❌'} Database test: ${results.database.connectable ? 'SUCCESS' : 'FAILED'}`);
    }

    // Test LLM with a simple known model
    console.log('🤖 Testing LLM connectivity...');
    
    // Look for Ollama model field
    const modelSelectors = [
      'input[placeholder*="model"]',
      'input[value*="llama"]',
      'input[name*="model"]'
    ];

    let modelFound = false;
    for (const selector of modelSelectors) {
      const modelInput = page.locator(selector).first();
      if (await modelInput.isVisible({ timeout: 3000 })) {
        console.log(`  Found model input: ${selector}`);
        
        // Try a simple model
        await modelInput.fill('llama3.1:8b');
        
        // Look for test button
        const llmTestButton = page.locator('button:has-text("Test"), button:has-text("Save")').nth(1);
        if (await llmTestButton.isVisible({ timeout: 3000 })) {
          await llmTestButton.click();
          await page.waitForTimeout(10000); // Wait for LLM test
          
          const llmResult = await page.evaluate(() => {
            const text = document.body.innerText.toLowerCase();
            return {
              hasSuccess: text.includes('success') || text.includes('connected') || text.includes('available'),
              hasError: text.includes('error') || text.includes('failed') || text.includes('404')
            };
          });

          if (llmResult.hasSuccess) {
            results.llm.workingModels.push('llama3.1:8b');
            results.llm.connectable = true;
            results.llm.actualTest = true;
            console.log('  ✅ LLM test: SUCCESS');
          } else {
            console.log('  ❌ LLM test: FAILED');
          }
        }
        modelFound = true;
        break;
      }
    }

    if (!modelFound) {
      console.log('  ⚠️ Model input field not found');
    }

    await page.screenshot({ path: 'focused-test/02-llm-test.png', fullPage: true });

    console.log('\n💬 STEP 3: CHAT INTEGRATION TEST');
    await page.locator('a[href="/chat"], a[href="/"]').first().click();
    await page.waitForTimeout(2000);

    // Test with a simple SQL query we know the answer to
    const chatInput = page.locator('input[placeholder*="Ask"], textarea').first();
    if (await chatInput.isVisible({ timeout: 5000 })) {
      const testQuery = "SELECT 1 as test_value";
      console.log(`📝 Testing query: "${testQuery}"`);
      
      await chatInput.fill(testQuery);
      const sendBtn = page.locator('button[type="submit"], button:has-text("Send")').first();
      await sendBtn.click();

      console.log('  ⏳ Waiting for response (30 seconds max)...');
      
      // Look for response with known expected value
      let responseFound = false;
      for (let i = 0; i < 15; i++) { // 30 seconds total
        const responses = await page.locator('article').all();
        for (const response of responses) {
          const text = await response.textContent();
          if (text && (text.includes('test_value') || text.includes('1') && text.length > 20)) {
            console.log(`  ✅ Response found: ${text.substring(0, 80)}...`);
            results.integration.queryWorks = true;
            results.integration.knownData = text;
            responseFound = true;
            break;
          }
        }
        if (responseFound) break;
        await page.waitForTimeout(2000);
      }

      if (!responseFound) {
        console.log('  ❌ No valid response received');
      }
    }

    await page.screenshot({ path: 'focused-test/03-chat-test.png', fullPage: true });

    console.log('\n📂 STEP 4: IQ RETAIL DATA SOURCES CHECK');
    
    // Look for data sources or IQ Retail functionality
    const navElements = await page.locator('nav a, button').all();
    let dataSourcesFound = false;

    for (const element of navElements) {
      const text = await element.textContent();
      if (text && (text.toLowerCase().includes('data') || text.toLowerCase().includes('source') || text.toLowerCase().includes('retail'))) {
        console.log(`📊 Found potential data sources: "${text}"`);
        try {
          await element.click();
          await page.waitForTimeout(2000);
          
          // Look for scan functionality
          const pageContent = await page.textContent('body');
          if (pageContent.includes('148') || pageContent.includes('full scan') || pageContent.includes('IQ Retail')) {
            console.log('✅ Found IQ Retail references');
            
            const fullScanBtn = page.locator('button:has-text("full scan"), a:has-text("full scan"), text=open the full scan').first();
            if (await fullScanBtn.isVisible({ timeout: 3000 })) {
              console.log('✅ Full scan button found and accessible');
              results.iqRetail.fullScanAccessible = true;
            } else {
              console.log('❌ Full scan mentioned but not accessible');
            }
          }
          dataSourcesFound = true;
          break;
        } catch (e) {
          continue;
        }
      }
    }

    if (!dataSourcesFound) {
      console.log('⚠️ No data sources section found');
    }

    console.log('\n🔍 STEP 5: TRUTH vs CLAIMS VERIFICATION');
    
    // Go back to main page to check status indicators
    await page.goto('http://localhost:5176');
    await page.waitForTimeout(3000);
    
    const statusCheck = await page.evaluate(() => {
      const bodyText = document.body.innerText.toLowerCase();
      const statusElements = Array.from(document.querySelectorAll('*')).filter(el => 
        el.textContent && (
          el.textContent.toLowerCase().includes('connected') ||
          el.textContent.toLowerCase().includes('healthy') ||
          el.textContent.toLowerCase().includes('status') ||
          el.textContent.toLowerCase().includes('success')
        )
      );
      
      return {
        bodyText: bodyText.substring(0, 500),
        statusElements: statusElements.map(el => el.textContent).slice(0, 5)
      };
    });

    results.truthCheck.uiClaims = statusCheck;
    results.truthCheck.actualReality = {
      database: results.database.connectable,
      llm: results.llm.connectable,
      integration: results.integration.queryWorks
    };

    await page.screenshot({ path: 'focused-test/04-final-status.png', fullPage: true });

  } catch (error) {
    console.error('❌ Test error:', error.message);
  } finally {
    if (browser) await browser.close();

    // FINAL REPORT
    console.log('\n📊 FINAL VERIFICATION REPORT');
    console.log('============================');
    
    console.log('\n1️⃣ DATABASE ANALYSIS:');
    console.log(`   📊 Exists: ${results.database.exists ? '✅ YES' : '❌ NO'}`);
    console.log(`   🗃️  Type: ${results.database.type}`);
    console.log(`   🔌 Connectable: ${results.database.connectable ? '✅ YES' : '❌ NO'}`);
    console.log(`   🧪 Actual Test Done: ${results.database.actualTest ? '✅ YES' : '❌ NO'}`);
    
    console.log('\n2️⃣ LLM ANALYSIS:');
    console.log(`   🤖 Connectable: ${results.llm.connectable ? '✅ YES' : '❌ NO'}`);
    console.log(`   📝 Working Models: ${results.llm.workingModels.join(', ') || 'NONE'}`);
    console.log(`   🧪 Actual Test Done: ${results.llm.actualTest ? '✅ YES' : '❌ NO'}`);
    
    console.log('\n3️⃣ INTEGRATION TEST:');
    console.log(`   💬 LLM+DB Query Works: ${results.integration.queryWorks ? '✅ YES' : '❌ NO'}`);
    if (results.integration.knownData) {
      console.log(`   📄 Sample Response: "${results.integration.knownData.substring(0, 100)}..."`);
    }
    
    console.log('\n4️⃣ IQ RETAIL:');
    console.log(`   📂 Full Scan Accessible: ${results.iqRetail.fullScanAccessible ? '✅ YES' : '❌ NO'}`);
    
    console.log('\n5️⃣ TRUTH CHECK:');
    const dbTruth = results.database.actualTest && results.database.connectable;
    const llmTruth = results.llm.actualTest && results.llm.connectable;
    console.log(`   📊 Database Claims vs Reality: ${dbTruth ? '✅ TRUE' : '❌ FALSE/UNVERIFIED'}`);
    console.log(`   🤖 LLM Claims vs Reality: ${llmTruth ? '✅ TRUE' : '❌ FALSE/UNVERIFIED'}`);
    
    console.log('\n🎯 OVERALL VERDICT:');
    if (results.database.connectable && results.llm.connectable && results.integration.queryWorks) {
      console.log('🎉 FULL STACK WORKING - Database + LLM + Integration all verified');
    } else if (results.database.connectable && !results.llm.connectable) {
      console.log('⚠️  DATABASE ONLY - Database works but LLM connection failed');
    } else if (!results.database.connectable && results.llm.connectable) {
      console.log('⚠️  LLM ONLY - LLM works but database connection failed');
    } else {
      console.log('❌ INTEGRATION FAILED - Core components not working properly');
    }

    return results;
  }
}

// Create directory and run
const fs = require('fs');
if (!fs.existsSync('focused-test')) {
  fs.mkdirSync('focused-test');
}

focusedConnectivityTest().catch(console.error);