const { chromium } = require('playwright');

(async () => {
  console.log('🧠 COMPREHENSIVE USER EXPERIENCE PAIN POINT ANALYSIS');
  console.log('='.repeat(80));
  console.log('Testing from user perspective: What will frustrate them?');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  let painPoints = {
    navigationBarriers: [],
    functionalityBarriers: [],
    irritations: [],
    confusions: [],
    abandonmentRisks: []
  };

  try {
    console.log('\n🏁 PHASE 1: FIRST USER IMPRESSION');
    console.log('-'.repeat(50));
    
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    
    // Check for loading indicators
    const loadingState = await page.locator('.loading, .spinner').count();
    if (loadingState === 0) {
      console.log('✅ No stuck loading indicators - good first impression');
    } else {
      painPoints.irritations.push('Loading indicators present - user may think app is frozen');
    }
    
    // Check for error messages on load
    const errorMessages = await page.locator('.error, [class*="error"]').count();
    if (errorMessages > 0) {
      painPoints.abandonmentRisks.push('Error messages visible on first load');
    }
    
    console.log('\n🏁 PHASE 2: NAVIGATION USABILITY');
    console.log('-'.repeat(50));
    
    // Test navigation clarity
    const navElements = await page.locator('nav a, .nav-link').count();
    console.log(`Navigation elements found: ${navElements}`);
    
    if (navElements < 3) {
      painPoints.navigationBarriers.push('Insufficient navigation elements - user may get lost');
    }
    
    // Test if current page is clearly indicated
    const activeNav = await page.locator('[class*="active"], [class*="current"]').count();
    if (activeNav === 0) {
      painPoints.confusions.push('No visual indication of current page - user may be confused about location');
    }
    
    console.log('\n🏁 PHASE 3: CHAT FUNCTIONALITY USABILITY');
    console.log('-'.repeat(50));
    
    // Test chat interface clarity
    const chatInput = await page.locator('input[type="text"], textarea').count();
    const sendButton = await page.locator('button:has-text("Send"), button[type="submit"]').count();
    
    if (chatInput === 0 || sendButton === 0) {
      painPoints.functionalityBarriers.push('Chat interface not immediately obvious - user may not know how to interact');
    }
    
    // Test placeholder guidance
    const inputElement = page.locator('input[type="text"], textarea').first();
    if (await inputElement.count() > 0) {
      const placeholder = await inputElement.getAttribute('placeholder');
      console.log(`Input placeholder: "${placeholder}"`);
      
      if (!placeholder || placeholder.length < 10) {
        painPoints.confusions.push('No helpful placeholder text - user may not know what to type');
      }
    }
    
    console.log('\n🏁 PHASE 4: CHAT RESPONSE TESTING (User Frustration Test)');
    console.log('-'.repeat(50));
    
    if (await inputElement.count() > 0 && await page.locator('button:has-text("Send")').count() > 0) {
      console.log('💬 Testing chat response with user frustration timing...');
      
      await inputElement.fill('Show me the users table');
      
      const startTime = Date.now();
      await page.locator('button:has-text("Send")').click();
      
      console.log('⏰ Waiting for response (measuring user patience)...');
      
      // Test various timeout scenarios
      let responseReceived = false;
      let userFrustratedAt = 0;
      
      try {
        // 5 second patience test
        await page.waitForSelector('.response, .message, .chat-message', { timeout: 5000 });
        responseReceived = true;
        console.log('✅ Response within 5 seconds - excellent user experience');
      } catch {
        userFrustratedAt = 5;
        painPoints.irritations.push('No response within 5 seconds - user starts getting impatient');
        
        try {
          // 15 second frustration test
          await page.waitForSelector('.response, .message, .chat-message', { timeout: 10000 });
          responseReceived = true;
          userFrustratedAt = 15;
          painPoints.irritations.push('Response took 15+ seconds - user is frustrated');
        } catch {
          userFrustratedAt = 15;
          painPoints.abandonmentRisks.push('No response after 15 seconds - HIGH abandonment risk');
          
          try {
            // 30 second abandonment test
            await page.waitForSelector('.response, .message, .chat-message', { timeout: 15000 });
            responseReceived = true;
            userFrustratedAt = 30;
            painPoints.abandonmentRisks.push('Response took 30+ seconds - CRITICAL abandonment risk');
          } catch {
            painPoints.abandonmentRisks.push('No response after 30 seconds - User WILL abandon');
          }
        }
      }
      
      const totalTime = Date.now() - startTime;
      console.log(`⏱️ Total response time: ${Math.round(totalTime/1000)} seconds`);
      
      if (!responseReceived) {
        console.log('❌ No response received - testing for error handling...');
        
        // Check for error messages
        const errorElement = await page.locator('.error, [class*="error"], text=failed').count();
        if (errorElement === 0) {
          painPoints.abandonmentRisks.push('No error feedback when system fails - user thinks app is broken');
        }
        
        // Check for loading indicators
        const stillLoading = await page.locator('.loading, .spinner, text=Sending').count();
        if (stillLoading > 0) {
          painPoints.irritations.push('Loading indicators stuck - user may think system is frozen');
        }
      }
    }
    
    console.log('\n🏁 PHASE 5: SETTINGS ACCESSIBILITY TEST');
    console.log('-'.repeat(50));
    
    await page.locator('text=Settings').click();
    await page.waitForTimeout(1000);
    
    // Test AI provider setup complexity
    const configFields = await page.locator('input, select').count();
    console.log(`Configuration fields: ${configFields}`);
    
    if (configFields > 10) {
      painPoints.confusions.push('Too many configuration options - overwhelming for new users');
    }
    
    // Test connection testing UX
    const testButton = await page.locator('button:has-text("Test Connection")').count();
    if (testButton > 0) {
      console.log('🔘 Testing connection test UX...');
      await page.locator('button:has-text("Test Connection")').click();
      await page.waitForTimeout(3000);
      
      const feedback = await page.locator('[class*="connected"], [class*="disconnected"], .status').count();
      if (feedback === 0) {
        painPoints.functionalityBarriers.push('No clear feedback after connection test - user unsure if it worked');
      }
    }
    
    await page.screenshot({ path: 'user-experience-pain-points.png', fullPage: true });
    
  } catch (error) {
    console.error('❌ Pain point analysis error:', error);
    painPoints.abandonmentRisks.push('System crashes during normal usage');
  } finally {
    await browser.close();
    
    console.log('\n🚨 USER EXPERIENCE PAIN POINT REPORT');
    console.log('='.repeat(80));
    
    console.log('\n🚧 NAVIGATION BARRIERS (prevent task completion):');
    painPoints.navigationBarriers.forEach((issue, i) => {
      console.log(`${i+1}. ${issue}`);
    });
    
    console.log('\n🚧 FUNCTIONALITY BARRIERS (break core features):');
    painPoints.functionalityBarriers.forEach((issue, i) => {
      console.log(`${i+1}. ${issue}`);
    });
    
    console.log('\n😤 IRRITATIONS (cause frustration):');
    painPoints.irritations.forEach((issue, i) => {
      console.log(`${i+1}. ${issue}`);
    });
    
    console.log('\n🤔 CONFUSIONS (unclear user interface):');
    painPoints.confusions.forEach((issue, i) => {
      console.log(`${i+1}. ${issue}`);
    });
    
    console.log('\n🏃 ABANDONMENT RISKS (user will leave):');
    painPoints.abandonmentRisks.forEach((issue, i) => {
      console.log(`${i+1}. ${issue}`);
    });
    
    const totalIssues = Object.values(painPoints).reduce((sum, arr) => sum + arr.length, 0);
    console.log(`\n📊 TOTAL PAIN POINTS IDENTIFIED: ${totalIssues}`);
    
    if (totalIssues > 10) {
      console.log('🚨 CRITICAL: Too many pain points - major UX overhaul needed');
    } else if (totalIssues > 5) {
      console.log('⚠️ WARNING: Significant UX improvements needed');  
    } else {
      console.log('✅ GOOD: Manageable number of UX issues');
    }
  }
})();