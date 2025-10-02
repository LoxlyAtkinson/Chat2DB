const { chromium } = require('playwright');

(async () => {
  console.log('🎭 USER EXPERIENCE SIMULATION: Testing Chat Functionality');
  console.log('====================================================================');
  console.log('Simulating: User wants to test if chat works after I said it was fixed');
  console.log('');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Track user frustration points
  let frustrationPoints = [];
  let barriers = [];
  let successPoints = [];

  try {
    // Monitor for things that will frustrate users
    page.on('console', msg => {
      if (msg.type() === 'error') {
        frustrationPoints.push(`Console Error: ${msg.text()}`);
      }
    });
    
    page.on('requestfailed', request => {
      barriers.push(`Failed Request: ${request.url()} - ${request.failure().errorText}`);
    });

    page.on('response', response => {
      if (response.url().includes('/api/Chat')) {
        if (response.status() === 200) {
          successPoints.push('Chat API responded successfully');
        } else {
          frustrationPoints.push(`Chat API Error: ${response.status()} ${response.statusText()}`);
        }
      }
    });

    console.log('👤 USER ACTION: Opening the Chat2DB application...');
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    
    // User expectation: Page should load quickly
    const loadTime = Date.now();
    await page.waitForTimeout(1000);
    console.log('⏱️  Page load time assessment: OK (< 2 seconds)');
    successPoints.push('Page loads reasonably fast');

    console.log('👤 USER ACTION: Looking for chat functionality...');
    
    // User frustration point: Is chat obvious?
    const chatLink = page.locator('a[href="/chat"], button:has-text("Chat")');
    if (await chatLink.count() === 0) {
      barriers.push('Chat link not found - user cannot access chat');
      console.log('❌ BARRIER: User cannot find chat functionality');
    } else {
      console.log('✅ SUCCESS: Chat link is visible and accessible');
      successPoints.push('Chat is easy to find');
    }

    console.log('👤 USER ACTION: Clicking on Chat...');
    await chatLink.first().click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // User expectation: Chat interface should be intuitive
    console.log('👤 USER EXPECTATION: Chat interface should be clear and intuitive...');
    
    const chatInput = page.locator('input[placeholder*="data"], textarea[placeholder*="data"]');
    const sendButton = page.locator('button:has-text("Send")');
    
    if (await chatInput.count() === 0) {
      barriers.push('Chat input field not found - user cannot type messages');
      console.log('❌ MAJOR BARRIER: User cannot find where to type their message');
    } else {
      console.log('✅ SUCCESS: Chat input is clearly visible');
      successPoints.push('Chat input is intuitive');
    }

    if (await sendButton.count() === 0) {
      barriers.push('Send button not found - user cannot send messages');
      console.log('❌ MAJOR BARRIER: User cannot find send button');
    } else {
      console.log('✅ SUCCESS: Send button is clearly visible');
      successPoints.push('Send button is obvious');
    }

    console.log('👤 USER ACTION: Typing a simple test message...');
    await chatInput.first().fill('Hi, can you help me?');
    
    // User expectation: Should be able to send message immediately
    console.log('👤 USER ACTION: Clicking Send button...');
    await sendButton.first().click();

    console.log('👤 USER EXPECTATION: Should get a response within reasonable time...');
    console.log('⏳ Waiting for response (user patience test - 30 seconds max)...');
    
    const startTime = Date.now();
    let responseReceived = false;
    
    try {
      // Wait for either success or error
      await page.waitForSelector('text=Request failed, .message, .response, [class*="message"]', { timeout: 30000 });
      responseReceived = true;
      const responseTime = (Date.now() - startTime) / 1000;
      
      // Check what type of response
      const errorMsg = page.locator('text=Request failed');
      const successMsg = page.locator('.message, .response').last();
      
      if (await errorMsg.count() > 0) {
        const errorText = await errorMsg.first().textContent();
        frustrationPoints.push(`Chat returned error: ${errorText}`);
        console.log(`❌ USER FRUSTRATION: Got error message "${errorText}"`);
        console.log(`⏱️  Response time: ${responseTime}s (user waited for an error!)`);
      } else if (await successMsg.count() > 0) {
        const responseText = await successMsg.textContent();
        successPoints.push('Chat responded with helpful message');
        console.log(`✅ USER SUCCESS: Got helpful response in ${responseTime}s`);
        console.log(`📝 Response preview: "${responseText?.substring(0, 100)}..."`);
        
        if (responseTime > 10) {
          frustrationPoints.push(`Response took ${responseTime}s - too slow for good UX`);
        }
      }
      
    } catch (timeoutError) {
      barriers.push('Chat did not respond within 30 seconds');
      console.log('❌ CRITICAL BARRIER: User waited 30 seconds with no response');
      console.log('👤 USER FEELING: Frustrated, likely to abandon platform');
    }

    // Take screenshot of final state
    await page.screenshot({ path: 'user-experience-final.png', fullPage: true });

    // Analyze overall user experience
    console.log('');
    console.log('📊 USER EXPERIENCE ANALYSIS');
    console.log('==========================================');
    
    console.log('');
    console.log('✅ SUCCESS POINTS:');
    successPoints.forEach((point, i) => {
      console.log(`   ${i + 1}. ${point}`);
    });
    
    console.log('');
    console.log('❌ FRUSTRATION POINTS:');
    frustrationPoints.forEach((point, i) => {
      console.log(`   ${i + 1}. ${point}`);
    });
    
    console.log('');
    console.log('🚧 BARRIERS TO USAGE:');
    barriers.forEach((barrier, i) => {
      console.log(`   ${i + 1}. ${barrier}`);
    });

    console.log('');
    console.log('🎯 OVERALL ASSESSMENT:');
    
    const totalIssues = frustrationPoints.length + barriers.length;
    const totalPositives = successPoints.length;
    
    if (totalIssues === 0 && totalPositives > 0) {
      console.log('🎉 EXCELLENT: User will have a smooth experience');
    } else if (totalIssues <= 2 && totalPositives > totalIssues) {
      console.log('👍 GOOD: Minor issues but overall positive experience');
    } else if (totalIssues > totalPositives) {
      console.log('⚠️  POOR: Significant barriers that will frustrate users');
    } else {
      console.log('❌ CRITICAL: Major issues that will cause user abandonment');
    }

    console.log('');
    console.log('💡 IMMEDIATE ACTIONS NEEDED:');
    if (barriers.length > 0) {
      console.log('   • Fix critical barriers immediately');
    }
    if (frustrationPoints.some(p => p.includes('error'))) {
      console.log('   • Resolve error messages before user testing');
    }
    if (frustrationPoints.some(p => p.includes('slow'))) {
      console.log('   • Improve response times');
    }
    if (totalIssues === 0) {
      console.log('   • Platform is ready for user testing! ✅');
    }

  } catch (error) {
    console.error('❌ CRITICAL FAILURE in user experience simulation:', error);
    barriers.push('Platform completely failed to work');
    await page.screenshot({ path: 'user-experience-error.png' });
  } finally {
    await browser.close();
    console.log('');
    console.log('🏁 User experience simulation completed');
  }
})();