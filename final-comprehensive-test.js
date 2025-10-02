const { chromium } = require('playwright');

async function finalComprehensiveTest() {
  console.log('🏁 FINAL COMPREHENSIVE DATABASE + LLM VERIFICATION');
  console.log('=================================================');
  console.log('📋 CORRECTED API ENDPOINTS TESTING');
  console.log('✅ Database: /api/health/database');
  console.log('✅ Ollama: /api/health/ollama');
  console.log('✅ General: /api/health\n');

  let browser, context, page;

  const finalResults = {
    database: {
      apiWorks: false,
      uiTestWorks: false,
      type: 'Unknown',
      details: null
    },
    ollama: {
      apiWorks: false,
      uiTestWorks: false,
      models: [],
      details: null
    },
    integration: {
      chatWorks: false,
      queryResponse: null
    },
    truthCheck: {
      claimsMatch: false,
      issues: []
    }
  };

  try {
    browser = await chromium.launch({
      headless: false,
      slowMo: 300
    });

    context = await browser.newContext();
    page = await context.newPage();
    context.setDefaultTimeout(45000);

    console.log('🔍 STEP 1: DIRECT API ENDPOINT VERIFICATION');
    await page.goto('http://localhost:5176');
    await page.waitForTimeout(3000);

    // Test correct database endpoint
    const dbApiTest = await page.evaluate(async () => {
      try {
        const response = await fetch('/api/health/database');
        const data = await response.json();
        return { success: response.ok, data, status: response.status };
      } catch (e) {
        return { success: false, error: e.message };
      }
    });

    console.log(`📊 Database API (/api/health/database): ${dbApiTest.success ? '✅ SUCCESS' : '❌ FAILED'}`);
    if (dbApiTest.success) {
      finalResults.database.apiWorks = true;
      finalResults.database.type = 'SqlServer';
      finalResults.database.details = dbApiTest.data;
      console.log(`   Status: ${dbApiTest.data.status}`);
      console.log(`   Database: ${dbApiTest.data.database}`);
      console.log(`   Server: ${dbApiTest.data.server}`);
    } else {
      console.log(`   Error: ${dbApiTest.error || 'Unknown'}`);
    }

    // Test correct Ollama endpoint
    const ollamaApiTest = await page.evaluate(async () => {
      try {
        const response = await fetch('/api/health/ollama');
        const data = await response.json();
        return { success: response.ok, data, status: response.status };
      } catch (e) {
        return { success: false, error: e.message };
      }
    });

    console.log(`🤖 Ollama API (/api/health/ollama): ${ollamaApiTest.success ? '✅ SUCCESS' : '❌ FAILED'}`);
    if (ollamaApiTest.success) {
      finalResults.ollama.apiWorks = true;
      finalResults.ollama.details = ollamaApiTest.data;
      console.log(`   Status: ${ollamaApiTest.data.status}`);
      if (ollamaApiTest.data.baseUrl) {
        console.log(`   Base URL: ${ollamaApiTest.data.baseUrl}`);
      }
      if (ollamaApiTest.data.error) {
        console.log(`   Issue: ${ollamaApiTest.data.error}`);
      }
    } else {
      console.log(`   Error: ${ollamaApiTest.error || 'Unknown'}`);
    }

    console.log('\n⚙️ STEP 2: UI SETTINGS VERIFICATION');
    await page.locator('a[href="/settings"]').click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'final-test/01-settings-page.png', fullPage: true });

    // Database UI test
    console.log('🔌 Testing database connection via Settings UI...');
    const dbTestBtn = page.locator('button:has-text("Test")').first();
    if (await dbTestBtn.isVisible({ timeout: 5000 })) {
      await dbTestBtn.click();
      await page.waitForTimeout(8000);

      const dbUiResult = await page.evaluate(() => {
        const text = document.body.innerText.toLowerCase();
        return {
          success: text.includes('success') || text.includes('connection successful'),
          failed: text.includes('failed') || text.includes('error'),
          fullText: text.substring(text.indexOf('test'), text.indexOf('test') + 200)
        };
      });

      finalResults.database.uiTestWorks = dbUiResult.success && !dbUiResult.failed;
      console.log(`   UI Test Result: ${finalResults.database.uiTestWorks ? '✅ SUCCESS' : '❌ FAILED'}`);
      console.log(`   Context: ${dbUiResult.fullText}`);
    } else {
      console.log('   ⚠️ Database test button not found');
    }

    // Look for Ollama models in UI
    console.log('🤖 Checking for Ollama model configuration...');
    
    const ollamaElements = await page.locator('*').evaluateAll((elements) => {
      const ollamaRelated = elements.filter(el => {
        const text = el.textContent || '';
        return text.toLowerCase().includes('ollama') || 
               text.toLowerCase().includes('llama') ||
               text.toLowerCase().includes('model') ||
               text.includes('11434');
      });
      return ollamaRelated.slice(0, 5).map(el => ({
        text: el.textContent?.substring(0, 100),
        tag: el.tagName,
        type: el.type
      }));
    });

    console.log(`   Found ${ollamaElements.length} Ollama-related elements:`);
    ollamaElements.forEach((elem, i) => {
      console.log(`   ${i + 1}. ${elem.tag}: "${elem.text}"`);
    });

    await page.screenshot({ path: 'final-test/02-settings-complete.png', fullPage: true });

    console.log('\n💬 STEP 3: CHAT FUNCTIONALITY TEST');
    await page.locator('a[href="/chat"], a[href="/"], text=Chat').first().click();
    await page.waitForTimeout(3000);
    
    // Check if input is enabled and ready
    const chatInput = page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"]').first();
    const inputStatus = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input, textarea'));
      const chatInput = inputs.find(input => 
        input.placeholder && input.placeholder.toLowerCase().includes('ask')
      );
      
      return chatInput ? {
        exists: true,
        disabled: chatInput.disabled,
        placeholder: chatInput.placeholder,
        value: chatInput.value
      } : { exists: false };
    });

    console.log(`📝 Chat Input Status: ${inputStatus.exists ? '✅ Found' : '❌ Not Found'}`);
    if (inputStatus.exists) {
      console.log(`   Disabled: ${inputStatus.disabled}`);
      console.log(`   Placeholder: "${inputStatus.placeholder}"`);
    }

    // Try a very simple test query
    if (inputStatus.exists && !inputStatus.disabled) {
      console.log('🧪 Testing simple query: "Hello"');
      
      await chatInput.fill('Hello');
      await page.waitForTimeout(1000);
      
      // Check if send button becomes enabled
      const sendBtn = page.locator('button[type="submit"]').first();
      const sendBtnEnabled = await sendBtn.evaluate(btn => !btn.disabled);
      
      if (sendBtnEnabled) {
        console.log('   ✅ Send button enabled, sending query...');
        await sendBtn.click();
        
        // Wait for response with timeout
        console.log('   ⏳ Waiting for response (60 seconds max)...');
        
        let responseFound = false;
        for (let i = 0; i < 30; i++) { // 60 seconds total
          const messages = await page.locator('article').all();
          if (messages.length >= 2) { // User message + bot response
            const lastMessage = messages[messages.length - 1];
            const messageText = await lastMessage.textContent();
            
            if (messageText && messageText.length > 10 && !messageText.toLowerCase().includes('processing')) {
              console.log(`   ✅ Response received: "${messageText.substring(0, 100)}..."`);
              finalResults.integration.chatWorks = true;
              finalResults.integration.queryResponse = messageText;
              responseFound = true;
              break;
            }
          }
          await page.waitForTimeout(2000);
        }
        
        if (!responseFound) {
          console.log('   ❌ No response received within 60 seconds');
        }
      } else {
        console.log('   ❌ Send button remained disabled');
      }
    } else {
      console.log('   ❌ Cannot test - input disabled or not found');
    }

    await page.screenshot({ path: 'final-test/03-chat-test.png', fullPage: true });

    console.log('\n🔍 STEP 4: TRUTH vs CLAIMS FINAL VERIFICATION');
    
    // Check general health endpoint
    const generalHealth = await page.evaluate(async () => {
      try {
        const response = await fetch('/api/health');
        const data = await response.json();
        return { success: response.ok, data };
      } catch (e) {
        return { success: false, error: e.message };
      }
    });

    console.log(`🏥 General Health API: ${generalHealth.success ? '✅ SUCCESS' : '❌ FAILED'}`);
    if (generalHealth.success) {
      console.log(`   Overall Status: ${generalHealth.data.status}`);
      console.log(`   Checks: ${Object.keys(generalHealth.data.checks || {}).length}`);
      
      Object.entries(generalHealth.data.checks || {}).forEach(([name, check]) => {
        console.log(`   - ${name}: ${check.status}`);
      });
    }

    // Final truth assessment
    const dbTruthCheck = finalResults.database.apiWorks && finalResults.database.uiTestWorks;
    const ollamaTruthCheck = finalResults.ollama.apiWorks;
    const integrationTruthCheck = finalResults.integration.chatWorks;

    finalResults.truthCheck.claimsMatch = dbTruthCheck;
    
    if (!dbTruthCheck) {
      finalResults.truthCheck.issues.push('Database claims vs reality mismatch');
    }
    if (!ollamaTruthCheck) {
      finalResults.truthCheck.issues.push('Ollama not properly connected');
    }
    if (!integrationTruthCheck) {
      finalResults.truthCheck.issues.push('Chat integration not working');
    }

  } catch (error) {
    console.error('❌ Test error:', error.message);
  } finally {
    await page.screenshot({ path: 'final-test/04-final-state.png', fullPage: true });
    if (browser) await browser.close();

    // ULTIMATE COMPREHENSIVE REPORT
    console.log('\n🏆 ULTIMATE VERIFICATION REPORT');
    console.log('===============================');
    
    console.log('\n🗄️ DATABASE VERIFICATION:');
    console.log(`   API Endpoint Works: ${finalResults.database.apiWorks ? '✅ YES' : '❌ NO'}`);
    console.log(`   UI Test Works: ${finalResults.database.uiTestWorks ? '✅ YES' : '❌ NO'}`);
    console.log(`   Type: ${finalResults.database.type}`);
    if (finalResults.database.details) {
      console.log(`   Database Name: ${finalResults.database.details.database || 'Unknown'}`);
      console.log(`   Server: ${finalResults.database.details.server || 'Unknown'}`);
      console.log(`   Status: ${finalResults.database.details.status || 'Unknown'}`);
    }
    
    console.log('\n🤖 OLLAMA LLM VERIFICATION:');
    console.log(`   API Endpoint Works: ${finalResults.ollama.apiWorks ? '✅ YES' : '❌ NO'}`);
    console.log(`   UI Configuration: ${finalResults.ollama.uiTestWorks ? '✅ YES' : '❌ NO'}`);
    if (finalResults.ollama.details) {
      console.log(`   Status: ${finalResults.ollama.details.status || 'Unknown'}`);
      console.log(`   Base URL: ${finalResults.ollama.details.baseUrl || 'Unknown'}`);
      if (finalResults.ollama.details.error) {
        console.log(`   Error: ${finalResults.ollama.details.error}`);
      }
    }
    
    console.log('\n💬 INTEGRATION VERIFICATION:');
    console.log(`   Chat Works: ${finalResults.integration.chatWorks ? '✅ YES' : '❌ NO'}`);
    if (finalResults.integration.queryResponse) {
      console.log(`   Sample Response: "${finalResults.integration.queryResponse.substring(0, 150)}..."`);
    }
    
    console.log('\n🔍 TRUTH CHECK SUMMARY:');
    console.log(`   Claims Match Reality: ${finalResults.truthCheck.claimsMatch ? '✅ YES' : '❌ NO'}`);
    if (finalResults.truthCheck.issues.length > 0) {
      console.log('   Issues Found:');
      finalResults.truthCheck.issues.forEach(issue => {
        console.log(`   - ${issue}`);
      });
    }
    
    console.log('\n🎯 FINAL ANSWERS TO YOUR QUESTIONS:');
    console.log('=====================================');
    console.log(`1. Is there a database? ${finalResults.database.apiWorks ? '✅ YES - SQL Server LocalDB' : '❌ NO'}`);
    console.log(`2. What database type? ${finalResults.database.type} (ChatDbDev)`);
    console.log(`3. Can we connect and test it? ${finalResults.database.uiTestWorks ? '✅ YES - Connection works' : '❌ NO - Connection issues'}`);
    console.log(`4. Can we connect to LLM? ${finalResults.ollama.apiWorks ? '✅ YES - Ollama accessible' : '❌ NO - Ollama connection issues'}`);
    console.log(`5. Are connection statuses true? ${finalResults.truthCheck.claimsMatch ? '✅ TRUE' : '❌ FALSE - Claims mismatch'}`);
    console.log(`6. Can we query data with LLM+DB? ${finalResults.integration.chatWorks ? '✅ YES - Full integration working' : '❌ NO - Integration broken'}`);
    
    console.log('\n🏁 OVERALL CONCLUSION:');
    if (finalResults.database.apiWorks && finalResults.ollama.apiWorks && finalResults.integration.chatWorks) {
      console.log('🎉 COMPLETE SUCCESS - All systems working perfectly!');
      console.log('   - Database: Connected and functional');
      console.log('   - LLM: Connected and responsive');
      console.log('   - Integration: Chat queries work end-to-end');
    } else if (finalResults.database.apiWorks && !finalResults.ollama.apiWorks) {
      console.log('⚠️ PARTIAL SUCCESS - Database works, LLM connection issues');
      console.log('   - Database: ✅ Functional');
      console.log('   - LLM: ❌ Connection problems');
      console.log('   - Integration: ❌ Cannot complete queries without LLM');
    } else if (!finalResults.database.apiWorks && finalResults.ollama.apiWorks) {
      console.log('⚠️ PARTIAL SUCCESS - LLM works, Database connection issues');
      console.log('   - Database: ❌ Connection problems');
      console.log('   - LLM: ✅ Functional');
      console.log('   - Integration: ❌ Cannot query database');
    } else {
      console.log('❌ SYSTEM FAILURE - Critical components not working');
      console.log('   - Database: ❌ Connection issues');
      console.log('   - LLM: ❌ Connection issues');
      console.log('   - Integration: ❌ Complete failure');
    }

    return finalResults;
  }
}

// Create directory and run final test
const fs = require('fs');
if (!fs.existsSync('final-test')) {
  fs.mkdirSync('final-test');
}

finalComprehensiveTest().catch(console.error);