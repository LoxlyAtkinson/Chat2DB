const { chromium } = require('playwright');

(async () => {
  console.log('🔧 Enhanced Error Handling Analysis and Testing...');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 500 
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  // Collect console errors
  const consoleMessages = [];
  const networkErrors = [];
  
  page.on('console', msg => {
    consoleMessages.push({
      type: msg.type(),
      text: msg.text(),
      location: msg.location()
    });
    
    if (msg.type() === 'error') {
      console.log(`❌ Console Error: ${msg.text()}`);
    }
  });
  
  page.on('requestfailed', request => {
    networkErrors.push({
      url: request.url(),
      method: request.method(),
      failure: request.failure()?.errorText
    });
    console.log(`🌐 Network Error: ${request.method()} ${request.url()} - ${request.failure()?.errorText}`);
  });

  try {
    await page.goto('http://localhost:5175/chat');
    await page.waitForLoadState('networkidle');
    
    console.log('\n📊 PHASE 1: Current Error State Analysis');
    console.log('='.repeat(50));
    
    // Test various error scenarios
    console.log('\n🧪 Testing Error Scenarios...');
    
    // 1. Test with invalid/empty message
    console.log('\n1️⃣ Testing empty message submission...');
    const chatInput = page.locator('form input[placeholder*="Ask"]').first();
    const sendButton = page.locator('form button:has-text("Send")').first();
    
    await chatInput.fill('');
    await sendButton.click();
    await page.waitForTimeout(1000);
    
    // Check for empty message handling
    const emptyMessageError = await page.locator('[role="alert"], .error, text*="empty"').count();
    console.log(`   Empty message error shown: ${emptyMessageError > 0}`);
    
    // 2. Test with a message that might timeout
    console.log('\n2️⃣ Testing complex query that might cause timeout...');
    await chatInput.fill('Generate a complex analysis of all database relationships with detailed explanations and recommendations');
    await sendButton.click();
    
    // Monitor for 10 seconds to see error handling
    let timeElapsed = 0;
    let errorAppeared = false;
    let timeoutWarningAppeared = false;
    
    while (timeElapsed < 10000 && !errorAppeared) {
      await page.waitForTimeout(1000);
      timeElapsed += 1000;
      
      // Check for various error states
      const errors = await page.locator('[role="alert"], .error, text*="error", text*="failed"').count();
      const timeoutWarnings = await page.locator('text*="Still processing", text*="timeout"').count();
      const processingIndicators = await page.locator('text*="Processing", .animate-pulse').count();
      
      if (errors > 0) {
        errorAppeared = true;
        console.log(`   ❌ Error appeared after ${timeElapsed}ms`);
      }
      
      if (timeoutWarnings > 0 && !timeoutWarningAppeared) {
        timeoutWarningAppeared = true;
        console.log(`   ⏰ Timeout warning appeared after ${timeElapsed}ms`);
      }
      
      if (processingIndicators > 0) {
        console.log(`   ⏳ Processing indicator active at ${timeElapsed}ms`);
      }
    }
    
    await page.screenshot({ path: 'error-handling-analysis.png', fullPage: true });
    
    // 3. Analyze current error handling implementation
    console.log('\n📋 Current Error Handling Analysis:');
    console.log(`   Console Errors: ${consoleMessages.filter(m => m.type === 'error').length}`);
    console.log(`   Console Warnings: ${consoleMessages.filter(m => m.type === 'warning').length}`);
    console.log(`   Network Errors: ${networkErrors.length}`);
    
    // Log detailed console errors for analysis
    console.log('\n🔍 Console Error Details:');
    consoleMessages.filter(m => m.type === 'error').forEach((msg, i) => {
      console.log(`   ${i + 1}. ${msg.text}`);
      if (msg.location) {
        console.log(`      Location: ${msg.location.url}:${msg.location.lineNumber}`);
      }
    });
    
    console.log('\n⚠️ Console Warning Details:');
    consoleMessages.filter(m => m.type === 'warning').forEach((msg, i) => {
      console.log(`   ${i + 1}. ${msg.text}`);
    });
    
    // 4. Test navigation to check for routing errors
    console.log('\n🧭 Testing Navigation Error Handling...');
    
    const navLinks = ['Data Sources', 'Settings'];
    
    for (const linkText of navLinks) {
      console.log(`   Testing navigation to ${linkText}...`);
      
      const errorsBefore = consoleMessages.filter(m => m.type === 'error').length;
      
      await page.click(`nav a:has-text("${linkText}")`);
      await page.waitForTimeout(2000);
      
      const errorsAfter = consoleMessages.filter(m => m.type === 'error').length;
      
      if (errorsAfter > errorsBefore) {
        console.log(`     ❌ Navigation to ${linkText} caused ${errorsAfter - errorsBefore} error(s)`);
      } else {
        console.log(`     ✅ Navigation to ${linkText} successful`);
      }
    }
    
    // Return to chat page
    await page.click('nav a:has-text("Chat")');
    await page.waitForTimeout(1000);
    
    console.log('\n📊 ERROR HANDLING IMPROVEMENT RECOMMENDATIONS:');
    console.log('='.repeat(60));
    
    const recommendations = [
      '1. Add empty message validation with user-friendly feedback',
      '2. Implement proper error boundaries for React components', 
      '3. Add retry mechanisms for failed requests',
      '4. Enhance timeout warnings with actionable recovery options',
      '5. Implement health checks for backend services',
      '6. Add offline detection and graceful degradation',
      '7. Provide specific error messages for different failure types',
      '8. Add error recovery suggestions and next steps'
    ];
    
    recommendations.forEach(rec => console.log(rec));
    
  } catch (error) {
    console.error('❌ Error handling analysis failed:', error);
    await page.screenshot({ path: 'error-analysis-failed.png' });
  } finally {
    await browser.close();
    console.log('\n🏁 Error handling analysis completed');
  }
})();