const { chromium } = require('playwright');

(async () => {
  console.log('🎯 FOCUSED TIMEOUT TESTING - Verifying 30-second timeout warning system');
  console.log('Testing chat functionality at http://localhost:5173');
  console.log('='.repeat(80));
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 250 // Slow down actions to better observe
  });
  
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  let testResults = {
    navigation: { passed: false, issues: [] },
    basicChat: { passed: false, issues: [] },
    loadingStates: { passed: false, issues: [] },
    timeoutWarning: { passed: false, issues: [] },
    errorHandling: { passed: false, issues: [] },
    userExperience: { passed: false, issues: [] }
  };

  try {
    // Enhanced monitoring
    const consoleMessages = [];
    const networkRequests = [];
    const apiCalls = [];

    page.on('console', msg => {
      const message = `${msg.type()}: ${msg.text()}`;
      consoleMessages.push(message);
      console.log(`🔊 ${message}`);
    });
    
    page.on('request', request => {
      if (request.url().includes('/api/')) {
        const apiCall = {
          url: request.url(),
          method: request.method(),
          timestamp: Date.now()
        };
        apiCalls.push(apiCall);
        console.log(`📡 API Request: ${request.method()} ${request.url()}`);
      }
      networkRequests.push(request.url());
    });
    
    page.on('response', response => {
      if (response.url().includes('/api/')) {
        const duration = Date.now() - apiCalls.find(call => call.url === response.url())?.timestamp || 0;
        console.log(`📡 API Response: ${response.status()} ${response.url()} (${duration}ms)`);
      }
    });
    
    page.on('requestfailed', request => {
      const error = `Request Failed: ${request.url()} - ${request.failure()?.errorText}`;
      console.log(`🚫 ${error}`);
      testResults.errorHandling.issues.push(error);
    });

    console.log('\n📋 TEST 1: NAVIGATION TO CHAT PAGE');
    console.log('='.repeat(60));
    
    console.log('🌐 Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
    
    // Take initial screenshot
    await page.screenshot({ path: 'timeout-test-01-initial.png', fullPage: true });
    console.log('📸 Initial state screenshot saved');
    
    // Navigate to chat page
    const chatLink = page.locator('a[href*="chat"], button:has-text("Chat")');
    const chatLinkCount = await chatLink.count();
    
    if (chatLinkCount > 0) {
      console.log('🔗 Chat navigation link found, clicking...');
      await chatLink.first().click();
      await page.waitForLoadState('networkidle');
      testResults.navigation.passed = true;
    } else {
      // Try direct navigation
      console.log('🔄 Direct navigation to /chat...');
      await page.goto('http://localhost:5173/chat');
      await page.waitForLoadState('networkidle');
      testResults.navigation.passed = true;
    }
    
    await page.screenshot({ path: 'timeout-test-02-chat-page.png', fullPage: true });
    console.log('📸 Chat page screenshot saved');

    console.log('\n📋 TEST 2: BASIC CHAT FUNCTIONALITY');
    console.log('='.repeat(60));
    
    // Look for chat elements
    const chatInput = page.locator('input[type="text"], textarea, [placeholder*="message"], [placeholder*="chat"]');
    const sendButton = page.locator('button:has-text("Send"), button[type="submit"]');
    const chatContainer = page.locator('.chat-container, .messages, .conversation, [role="log"], .chat-messages');
    
    const inputCount = await chatInput.count();
    const sendCount = await sendButton.count();
    const containerCount = await chatContainer.count();
    
    console.log(`💬 Chat input fields found: ${inputCount}`);
    console.log(`📤 Send buttons found: ${sendCount}`);
    console.log(`📋 Chat containers found: ${containerCount}`);
    
    if (inputCount === 0) {
      testResults.basicChat.issues.push('❌ CRITICAL: No chat input field found');
    }
    
    if (sendCount === 0) {
      testResults.basicChat.issues.push('❌ CRITICAL: No send button found');
    }
    
    if (containerCount === 0) {
      testResults.basicChat.issues.push('⚠️ WARNING: No chat messages container found');
    }
    
    testResults.basicChat.passed = inputCount > 0 && sendCount > 0;

    console.log('\n📋 TEST 3: LOADING STATES AND FEEDBACK');
    console.log('='.repeat(60));
    
    if (inputCount > 0 && sendCount > 0) {
      console.log('✍️ Testing input functionality...');
      
      // Test basic input
      await chatInput.first().fill('Hello, this is a test message');
      const inputValue = await chatInput.first().inputValue();
      
      if (inputValue === 'Hello, this is a test message') {
        console.log('✅ Input accepts text correctly');
      } else {
        testResults.loadingStates.issues.push('❌ Input field not working properly');
      }
      
      // Check for disabled state
      const isDisabled = await sendButton.first().isDisabled();
      console.log(`📤 Send button disabled: ${isDisabled}`);
      
      if (isDisabled) {
        testResults.loadingStates.issues.push('⚠️ Send button is disabled - may indicate missing configuration');
      }
      
      // Test send action
      console.log('📤 Clicking send button...');
      await sendButton.first().click();
      
      // Wait a moment for immediate feedback
      await page.waitForTimeout(1000);
      
      // Look for loading indicators
      const loadingIndicators = page.locator('.loading, .spinner, [aria-label*="loading"], .loading-spinner, .sending');
      const loadingCount = await loadingIndicators.count();
      
      console.log(`⏳ Loading indicators found: ${loadingCount}`);
      
      if (loadingCount > 0) {
        console.log('✅ Loading indicators detected');
        testResults.loadingStates.passed = true;
      } else {
        testResults.loadingStates.issues.push('⚠️ No loading indicators found - poor user feedback');
      }
      
      await page.screenshot({ path: 'timeout-test-03-after-send.png', fullPage: true });
      console.log('📸 After send screenshot saved');
    }

    console.log('\n📋 TEST 4: TIMEOUT WARNING SYSTEM (30-SECOND TEST)');
    console.log('='.repeat(60));
    
    console.log('⏰ Monitoring for timeout warnings over 35 seconds...');
    
    let timeoutWarningFound = false;
    let timeoutMessageFound = false;
    let secondsElapsed = 0;
    
    const startTime = Date.now();
    const maxWaitTime = 35000; // 35 seconds to capture 30-second warning
    
    // Monitor for timeout-related elements
    const checkInterval = setInterval(async () => {
      secondsElapsed = Math.floor((Date.now() - startTime) / 1000);
      
      if (secondsElapsed % 5 === 0) { // Log every 5 seconds
        console.log(`⏱️ ${secondsElapsed} seconds elapsed, monitoring for timeout warnings...`);
      }
      
      // Look for timeout warnings
      const timeoutElements = page.locator('.timeout-warning, .slow-response, [role="alert"]')
        .or(page.locator('text=timeout'))
        .or(page.locator('text=taking longer'))
        .or(page.locator('text=slow'))
        .or(page.locator('text=warning'));
      
      const timeoutCount = await timeoutElements.count();
      
      if (timeoutCount > 0 && !timeoutWarningFound) {
        timeoutWarningFound = true;
        console.log(`🚨 TIMEOUT WARNING DETECTED at ${secondsElapsed} seconds!`);
        
        // Get the warning text
        const warningText = await timeoutElements.first().textContent();
        console.log(`📝 Warning message: "${warningText}"`);
        
        await page.screenshot({ path: 'timeout-test-04-warning.png', fullPage: true });
        console.log('📸 Timeout warning screenshot saved');
        
        testResults.timeoutWarning.passed = true;
      }
      
      // Look for timeout messages
      const messageElements = page.locator('text=Request failed')
        .or(page.locator('text=timed out'))
        .or(page.locator('text=connection'))
        .or(page.locator('text=error'));
      
      const messageCount = await messageElements.count();
      
      if (messageCount > 0 && !timeoutMessageFound) {
        timeoutMessageFound = true;
        console.log(`💬 TIMEOUT/ERROR MESSAGE DETECTED at ${secondsElapsed} seconds!`);
        
        const messageText = await messageElements.first().textContent();
        console.log(`📝 Message: "${messageText}"`);
      }
      
      if (secondsElapsed >= 35) {
        clearInterval(checkInterval);
      }
    }, 1000);
    
    // Wait for the full monitoring period
    await page.waitForTimeout(maxWaitTime);
    clearInterval(checkInterval);
    
    console.log(`⏰ Monitoring completed after ${secondsElapsed} seconds`);
    
    if (!timeoutWarningFound) {
      testResults.timeoutWarning.issues.push(
        '❌ CRITICAL: No timeout warning found after 35 seconds - users will abandon without feedback'
      );
    }
    
    await page.screenshot({ path: 'timeout-test-05-final-state.png', fullPage: true });
    console.log('📸 Final state screenshot saved');

    console.log('\n📋 TEST 5: ERROR HANDLING VERIFICATION');
    console.log('='.repeat(60));
    
    // Check for error messages or connection status
    const errorElements = page.locator('.error, [role="alert"], .alert-danger, .connection-error')
      .or(page.locator('text=failed'))
      .or(page.locator('text=error'));
    
    const errorCount = await errorElements.count();
    console.log(`❌ Error elements found: ${errorCount}`);
    
    if (errorCount > 0) {
      console.log('📝 Error messages detected:');
      for (let i = 0; i < Math.min(errorCount, 3); i++) {
        const errorText = await errorElements.nth(i).textContent();
        console.log(`  ${i + 1}. "${errorText}"`);
        
        // Check if error messages are user-friendly
        if (errorText.includes('helpful') || errorText.includes('try again') || errorText.includes('check')) {
          testResults.errorHandling.passed = true;
        }
      }
    }
    
    // Check API call results
    console.log(`🌐 Total API calls made: ${apiCalls.length}`);
    if (apiCalls.length === 0) {
      testResults.errorHandling.issues.push('⚠️ No API calls detected - functionality may not be working');
    }

    console.log('\n📋 TEST 6: USER EXPERIENCE ASSESSMENT');
    console.log('='.repeat(60));
    
    // Assess overall user experience
    const uxIssues = [];
    
    // Check for loading feedback
    if (testResults.loadingStates.issues.length > 0) {
      uxIssues.push('Users will not know when their messages are being processed');
    }
    
    // Check for timeout handling
    if (testResults.timeoutWarning.issues.length > 0) {
      uxIssues.push('Users will abandon the platform when responses are slow without warning');
    }
    
    // Check for error guidance
    if (!testResults.errorHandling.passed) {
      uxIssues.push('Users will not understand what to do when errors occur');
    }
    
    // Check for basic functionality
    if (!testResults.basicChat.passed) {
      uxIssues.push('Core chat functionality is broken - immediate user abandonment');
    }
    
    testResults.userExperience.issues = uxIssues;
    testResults.userExperience.passed = uxIssues.length === 0;
    
    console.log(`🎯 User experience issues identified: ${uxIssues.length}`);

    console.log('\n📊 TIMEOUT TESTING RESULTS SUMMARY');
    console.log('='.repeat(80));
    
    let totalIssues = 0;
    let criticalIssues = 0;
    
    Object.entries(testResults).forEach(([testName, result]) => {
      const status = result.passed ? '✅ PASS' : '❌ FAIL';
      const issueCount = result.issues.length;
      totalIssues += issueCount;
      
      const critical = result.issues.filter(issue => issue.includes('CRITICAL')).length;
      criticalIssues += critical;
      
      console.log(`${testName.padEnd(20)}: ${status} (${issueCount} issues)`);
      
      if (issueCount > 0) {
        result.issues.forEach(issue => {
          console.log(`  🔸 ${issue}`);
        });
      }
    });
    
    console.log('\n🎯 TIMEOUT SYSTEM ASSESSMENT');
    console.log('='.repeat(80));
    
    if (testResults.timeoutWarning.passed) {
      console.log('✅ TIMEOUT WARNING SYSTEM: Working correctly');
      console.log('  - 30-second timeout warnings are appearing');
      console.log('  - Users receive feedback about slow responses');
      console.log('  - User abandonment risk is reduced');
    } else {
      console.log('❌ TIMEOUT WARNING SYSTEM: NOT WORKING');
      console.log('  - No timeout warnings detected after 35 seconds');
      console.log('  - Users will abandon without feedback');
      console.log('  - IMMEDIATE FIX REQUIRED');
    }
    
    if (testResults.loadingStates.passed) {
      console.log('✅ LOADING INDICATORS: Present');
    } else {
      console.log('❌ LOADING INDICATORS: Missing or inadequate');
    }
    
    if (testResults.errorHandling.passed) {
      console.log('✅ ERROR HANDLING: User-friendly messages');
    } else {
      console.log('❌ ERROR HANDLING: Poor or missing error feedback');
    }
    
    console.log('\n🚨 USER ABANDONMENT RISK ASSESSMENT');
    console.log('='.repeat(80));
    
    if (criticalIssues > 0) {
      console.log('🚨 HIGH ABANDONMENT RISK');
      console.log('  - Critical functionality issues detected');
      console.log('  - Users likely to leave immediately');
      console.log('  - Immediate fixes required');
    } else if (!testResults.timeoutWarning.passed) {
      console.log('⚠️ MODERATE ABANDONMENT RISK');
      console.log('  - No timeout warnings for slow responses');
      console.log('  - Users may leave during long waits');
      console.log('  - Timeout system needs implementation');
    } else if (totalIssues > 3) {
      console.log('🔸 LOW-MODERATE ABANDONMENT RISK');
      console.log('  - Multiple UX issues detected');
      console.log('  - Polish needed for better retention');
    } else {
      console.log('✅ LOW ABANDONMENT RISK');
      console.log('  - Good user experience foundations');
      console.log('  - Timeout handling working well');
    }
    
    console.log('\n📋 CONSOLE MESSAGES CAPTURED:');
    consoleMessages.slice(-10).forEach(msg => console.log(`  📝 ${msg}`));
    
  } catch (error) {
    console.error('❌ Testing failed:', error);
    await page.screenshot({ path: 'timeout-test-error.png', fullPage: true });
  } finally {
    await browser.close();
    console.log('\n🏁 Timeout-focused testing completed');
    console.log('📸 Screenshots saved: timeout-test-*.png');
    console.log('🎯 Focus: 30-second timeout warning system verification');
  }
})();