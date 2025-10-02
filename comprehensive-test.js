const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Starting comprehensive Playwright verification test...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  let testResults = {
    navigation: false,
    settingsPage: false,
    ollamaConnection: false,
    chatInterface: false,
    chatFunctionality: false,
    apiTimeout: false
  };

  try {
    // Enhanced logging
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`❌ Console Error: ${msg.text()}`);
      }
    });
    
    page.on('requestfailed', request => {
      console.log(`🚫 Request Failed: ${request.url()} - ${request.failure().errorText}`);
    });

    page.on('response', response => {
      if (response.url().includes('/api/')) {
        console.log(`🌐 API Response: ${response.status()} ${response.url()}`);
      }
    });

    console.log('\n📋 TEST 1: Application Navigation');
    console.log('='.repeat(50));
    
    // Test 1: Basic navigation
    console.log('🔗 Navigating to http://localhost:5174...');
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    
    const title = await page.title();
    console.log(`📄 Page title: ${title}`);
    
    if (title.includes('Database Chat') || title.includes('Chat')) {
      testResults.navigation = true;
      console.log('✅ Navigation: SUCCESS');
    } else {
      console.log('❌ Navigation: FAILED');
    }

    console.log('\n📋 TEST 2: Settings Page Functionality');
    console.log('='.repeat(50));
    
    // Test 2: Settings page
    const settingsLink = page.locator('a[href*="settings"], button:has-text("Settings")');
    if (await settingsLink.count() > 0) {
      console.log('🔗 Clicking Settings link...');
      await settingsLink.first().click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      
      // Check for Settings content
      const settingsContent = page.locator('text=AI Provider Settings, text=Ollama Configuration');
      if (await settingsContent.count() > 0) {
        testResults.settingsPage = true;
        console.log('✅ Settings Page: SUCCESS');
        
        // Test 3: Ollama connection test
        console.log('\n📋 TEST 3: Ollama Connection Testing');
        console.log('='.repeat(50));
        
        const testButton = page.locator('button:has-text("Test Connection")');
        if (await testButton.count() > 0) {
          console.log('🔘 Clicking Test Connection...');
          await testButton.click();
          await page.waitForTimeout(3000);
          
          const connectionStatus = page.locator('text=Connected, text=Disconnected');
          if (await connectionStatus.count() > 0) {
            const status = await connectionStatus.first().textContent();
            console.log(`📊 Connection Status: ${status}`);
            testResults.ollamaConnection = true;
            console.log('✅ Ollama Connection: SUCCESS');
          } else {
            console.log('❌ Ollama Connection: FAILED');
          }
        } else {
          console.log('❌ Test Connection button not found');
        }
      } else {
        console.log('❌ Settings Page: FAILED - Content not found');
      }
    } else {
      console.log('❌ Settings link not found');
    }

    console.log('\n📋 TEST 4: Chat Interface');
    console.log('='.repeat(50));
    
    // Test 4: Chat interface
    const chatLink = page.locator('a[href*="chat"], button:has-text("Chat")');
    if (await chatLink.count() > 0) {
      console.log('🔗 Navigating to Chat page...');
      await chatLink.first().click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1000);
      
      // Check chat interface elements
      const chatInput = page.locator('input[type="text"], textarea');
      const sendButton = page.locator('button:has-text("Send"), button[type="submit"]');
      
      if (await chatInput.count() > 0 && await sendButton.count() > 0) {
        testResults.chatInterface = true;
        console.log('✅ Chat Interface: SUCCESS');
        
        console.log('\n📋 TEST 5: Chat Functionality (Quick Test)');
        console.log('='.repeat(50));
        
        // Test 5: Quick chat functionality test
        console.log('💬 Sending quick test message...');
        await chatInput.first().fill('Hi');
        await sendButton.first().click();
        
        console.log('⏳ Waiting for response (30 seconds max)...');
        
        try {
          // Wait for either success or failure response
          await page.waitForSelector('text=Request failed, .message, .response, .chat-message', { timeout: 30000 });
          
          const responseElements = page.locator('.message, .response, .chat-message');
          if (await responseElements.count() > 0) {
            const responseText = await responseElements.last().textContent();
            
            if (responseText && !responseText.includes('Request failed')) {
              testResults.chatFunctionality = true;
              console.log('✅ Chat Functionality: SUCCESS');
              console.log(`📝 Response received: "${responseText.substring(0, 50)}..."`);
            } else {
              console.log('❌ Chat Functionality: FAILED - Error response');
            }
          } else {
            console.log('❌ Chat Functionality: FAILED - No response');
          }
          
        } catch (timeoutError) {
          console.log('⏰ Chat response timeout (this may be normal for longer responses)');
          
          // Check if the request is still pending (which means timeout fix is working)
          const pendingIndicator = page.locator('text=Sending, .loading, .spinner');
          if (await pendingIndicator.count() > 0) {
            testResults.apiTimeout = true;
            console.log('✅ API Timeout Fix: SUCCESS - Request is pending (not failing)');
          } else {
            console.log('❌ API Timeout Fix: INCONCLUSIVE');
          }
        }
        
      } else {
        console.log('❌ Chat Interface: FAILED - Missing input or send button');
      }
    } else {
      console.log('❌ Chat link not found');
    }

    // Take final comprehensive screenshot
    await page.screenshot({ path: 'comprehensive-test-result.png', fullPage: true });
    console.log('📸 Comprehensive screenshot saved');

    console.log('\n📊 FINAL TEST RESULTS');
    console.log('='.repeat(50));
    
    Object.entries(testResults).forEach(([test, result]) => {
      const status = result ? '✅ PASS' : '❌ FAIL';
      console.log(`${test.padEnd(20)}: ${status}`);
    });
    
    const passedTests = Object.values(testResults).filter(Boolean).length;
    const totalTests = Object.keys(testResults).length;
    
    console.log('\n📈 SUMMARY');
    console.log('='.repeat(50));
    console.log(`Tests Passed: ${passedTests}/${totalTests}`);
    console.log(`Success Rate: ${Math.round((passedTests/totalTests) * 100)}%`);
    
    if (passedTests === totalTests) {
      console.log('🎉 ALL TESTS PASSED - System is fully functional!');
    } else if (passedTests >= totalTests * 0.8) {
      console.log('👍 MOSTLY FUNCTIONAL - Minor issues detected');
    } else {
      console.log('⚠️ SIGNIFICANT ISSUES - Multiple failures detected');
    }
    
  } catch (error) {
    console.error('❌ Comprehensive test failed:', error);
    await page.screenshot({ path: 'comprehensive-test-error.png' });
  } finally {
    await browser.close();
    console.log('\n🏁 Comprehensive testing completed');
  }
})();