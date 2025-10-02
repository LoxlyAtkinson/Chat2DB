const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Testing Enhanced Error Handling and UX Features...');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000 
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  // Collect console messages to verify React warnings are fixed
  const consoleMessages = [];
  page.on('console', msg => {
    consoleMessages.push({
      type: msg.type(),
      text: msg.text()
    });
    
    if (msg.type() === 'error') {
      console.log(`❌ Console Error: ${msg.text()}`);
    } else if (msg.type() === 'warning') {
      console.log(`⚠️ Console Warning: ${msg.text()}`);
    }
  });

  try {
    await page.goto('http://localhost:5175/chat');
    await page.waitForLoadState('networkidle');
    
    console.log('\n📊 ENHANCED FEATURES TESTING');
    console.log('='.repeat(50));
    
    // 1. Test Enhanced User Guidance
    console.log('\n1️⃣ Testing Enhanced User Guidance...');
    
    // Check for welcome message and example buttons
    const welcomeMessage = await page.locator('text=Ready to explore your data?').count();
    const exampleButtons = await page.locator('button:has-text("Show me all the tables")').count();
    
    console.log(`   Welcome guidance: ${welcomeMessage > 0 ? '✅ Found' : '❌ Missing'}`);
    console.log(`   Example query buttons: ${exampleButtons > 0 ? '✅ Found' : '❌ Missing'}`);
    
    // Test clicking example button
    if (exampleButtons > 0) {
      await page.click('button:has-text("Show me all the tables")');
      const inputValue = await page.locator('form input[type="text"]').inputValue();
      console.log(`   Example button click: ${inputValue.includes('tables') ? '✅ Works' : '❌ Failed'}`);
    }
    
    // 2. Test Enhanced Input Field
    console.log('\n2️⃣ Testing Enhanced Input Field...');
    
    const chatInput = page.locator('form input[type="text"]').first();
    
    // Clear input and check placeholder
    await chatInput.fill('');
    const placeholder = await chatInput.getAttribute('placeholder');
    console.log(`   Dynamic placeholder: ${placeholder?.includes('database') ? '✅ Good' : '❌ Generic'}`);
    
    // Test input guidance
    const guidanceText = await page.locator('text=Try asking:').count();
    console.log(`   Input guidance: ${guidanceText > 0 ? '✅ Present' : '❌ Missing'}`);
    
    // Test character counter
    await chatInput.fill('This is a very long message that should trigger the character counter to appear when it goes over 100 characters which it definitely will now');
    const charCounter = await page.locator('text=/\\d+\\/500/').count();
    console.log(`   Character counter: ${charCounter > 0 ? '✅ Shows for long text' : '❌ Missing'}`);
    
    // Test clear button
    const clearButton = await page.locator('button[title="Clear input"]').count();
    console.log(`   Clear button: ${clearButton > 0 ? '✅ Present' : '❌ Missing'}`);
    
    if (clearButton > 0) {
      await page.click('button[title="Clear input"]');
      const clearedValue = await chatInput.inputValue();
      console.log(`   Clear functionality: ${clearedValue === '' ? '✅ Works' : '❌ Failed'}`);
    }
    
    // 3. Test Enhanced Button States
    console.log('\n3️⃣ Testing Enhanced Send Button...');
    
    const sendButton = page.locator('button[type="submit"]').first();
    
    // Test disabled state with empty input
    const isDisabledWhenEmpty = await sendButton.isDisabled();
    console.log(`   Disabled when empty: ${isDisabledWhenEmpty ? '✅ Correct' : '❌ Should be disabled'}`);
    
    // Test enabled state with input
    await chatInput.fill('Hello test');
    const isEnabledWithText = await sendButton.isEnabled();
    console.log(`   Enabled with text: ${isEnabledWithText ? '✅ Correct' : '❌ Should be enabled'}`);
    
    // Check keyboard shortcut hint
    const keyboardHint = await page.locator('text=Press Enter to send').count();
    console.log(`   Keyboard hints: ${keyboardHint > 0 ? '✅ Present' : '❌ Missing'}`);
    
    // 4. Test Service Health Indicators
    console.log('\n4️⃣ Testing Service Health Indicators...');
    
    // Look for status dots
    const statusDots = await page.locator('div[title*="Status"]').count();
    console.log(`   Service status dots: ${statusDots > 0 ? `✅ Found ${statusDots}` : '❌ Missing'}`);
    
    // 5. Test Error Handling
    console.log('\n5️⃣ Testing Enhanced Error Handling...');
    
    // Test empty message validation
    await chatInput.fill('');
    await sendButton.click();
    await page.waitForTimeout(1000);
    
    // Should not submit empty message - check if still on same state
    const messagesAfterEmpty = await page.locator('article').count();
    console.log(`   Empty message prevention: ${messagesAfterEmpty === 0 ? '✅ Prevented' : '❌ Allowed empty'}`);
    
    // Test actual message sending
    await chatInput.fill('Hello, testing enhanced features');
    await sendButton.click();
    
    // Wait for message to appear
    await page.waitForTimeout(2000);
    
    const userMessage = await page.locator('text=Hello, testing enhanced features').count();
    console.log(`   Message sending: ${userMessage > 0 ? '✅ Works' : '❌ Failed'}`);
    
    // Check for loading states
    const loadingStates = await page.locator('text=Processing, .animate-spin').count();
    console.log(`   Loading indicators: ${loadingStates > 0 ? '✅ Active' : 'ℹ️ Complete or N/A'}`);
    
    // 6. Test Console Errors (React Warnings)
    console.log('\n6️⃣ Checking Console Health...');
    
    const errorCount = consoleMessages.filter(m => m.type === 'error').length;
    const warningCount = consoleMessages.filter(m => m.type === 'warning').length;
    
    console.log(`   Console errors: ${errorCount === 0 ? '✅ Clean' : `❌ ${errorCount} errors`}`);
    console.log(`   Console warnings: ${warningCount === 0 ? '✅ Clean' : `⚠️ ${warningCount} warnings`}`);
    
    if (errorCount > 0) {
      console.log('   Error details:');
      consoleMessages.filter(m => m.type === 'error').forEach((msg, i) => {
        console.log(`     ${i + 1}. ${msg.text.substring(0, 100)}...`);
      });
    }
    
    // Take final screenshot
    await page.screenshot({ path: 'enhanced-features-test.png', fullPage: true });
    
    console.log('\n📊 ENHANCEMENT SUMMARY');
    console.log('='.repeat(50));
    
    const enhancements = [
      { name: 'User Guidance', status: welcomeMessage > 0 && exampleButtons > 0 },
      { name: 'Input Enhancements', status: guidanceText > 0 && clearButton > 0 },
      { name: 'Button States', status: isDisabledWhenEmpty && isEnabledWithText },
      { name: 'Service Health', status: statusDots > 0 },
      { name: 'Error Prevention', status: messagesAfterEmpty === 0 },
      { name: 'Console Health', status: errorCount === 0 }
    ];
    
    enhancements.forEach(enhancement => {
      console.log(`${enhancement.status ? '✅' : '❌'} ${enhancement.name}`);
    });
    
    const successCount = enhancements.filter(e => e.status).length;
    const percentage = Math.round((successCount / enhancements.length) * 100);
    
    console.log(`\n📈 Overall Enhancement Score: ${percentage}% (${successCount}/${enhancements.length})`);
    
    if (percentage >= 80) {
      console.log('🎉 Excellent! Enhanced features are working well.');
    } else if (percentage >= 60) {
      console.log('👍 Good progress, some items need attention.');
    } else {
      console.log('⚠️ Several enhancements need fixes.');
    }
    
  } catch (error) {
    console.error('❌ Enhanced features test failed:', error);
    await page.screenshot({ path: 'enhanced-features-error.png' });
  } finally {
    await browser.close();
    console.log('\n🏁 Enhanced features testing completed');
  }
})();