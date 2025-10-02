const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Starting MANDATORY comprehensive UI testing as per CLAUDE.md requirements...');
  console.log('🎯 Testing every UI element, navigation, functionality, and user experience');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 500 // Add delay to better observe interactions
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  let testResults = {
    applicationLoad: { passed: false, issues: [] },
    navigation: { passed: false, issues: [] },
    chatPage: { passed: false, issues: [] },
    dataSourcesPage: { passed: false, issues: [] },
    settingsPage: { passed: false, issues: [] },
    buttonTesting: { passed: false, issues: [] },
    formTesting: { passed: false, issues: [] },
    errorStates: { passed: false, issues: [] },
    userExperience: { passed: false, issues: [] },
    performance: { passed: false, issues: [] }
  };

  let userExperienceIssues = [];
  let performanceMetrics = [];

  try {
    // Enhanced monitoring for user experience analysis
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`❌ Console Error: ${msg.text()}`);
        testResults.userExperience.issues.push(`Console Error: ${msg.text()}`);
      } else if (msg.type() === 'warning') {
        console.log(`⚠️ Console Warning: ${msg.text()}`);
        testResults.userExperience.issues.push(`Console Warning: ${msg.text()}`);
      }
    });
    
    page.on('requestfailed', request => {
      const error = `Request Failed: ${request.url()} - ${request.failure()?.errorText}`;
      console.log(`🚫 ${error}`);
      testResults.userExperience.issues.push(error);
    });

    // Performance monitoring
    page.on('response', response => {
      if (response.url().includes('/api/')) {
        const time = response.request().timing().responseEnd;
        performanceMetrics.push({
          url: response.url(),
          status: response.status(),
          time: time
        });
        console.log(`🌐 API Response: ${response.status()} ${response.url()} (${time}ms)`);
        
        // Flag slow responses as user experience issues
        if (time > 5000) {
          testResults.userExperience.issues.push(`Slow API response: ${response.url()} took ${time}ms`);
        }
      }
    });

    console.log('\n📋 TEST 1: APPLICATION LOAD AND ACCESSIBILITY');
    console.log('='.repeat(60));
    
    const startTime = Date.now();
    console.log('🔗 Navigating to http://localhost:5174...');
    
    try {
      await page.goto('http://localhost:5174', { waitUntil: 'networkidle' });
      const loadTime = Date.now() - startTime;
      console.log(`⏱️ Page load time: ${loadTime}ms`);
      
      if (loadTime > 3000) {
        testResults.applicationLoad.issues.push(`Slow page load: ${loadTime}ms (users expect <3s)`);
      }
      
      const title = await page.title();
      console.log(`📄 Page title: "${title}"`);
      
      if (!title || title.length === 0) {
        testResults.applicationLoad.issues.push('Missing or empty page title - bad for SEO and accessibility');
      }
      
      // Check for basic accessibility landmarks
      const navElements = await page.locator('nav').count();
      const headingElements = await page.locator('h1, h2, h3, h4, h5, h6').count();
      
      console.log(`🏗️ Navigation elements: ${navElements}`);
      console.log(`📝 Heading elements: ${headingElements}`);
      
      if (navElements === 0) {
        testResults.applicationLoad.issues.push('No navigation landmarks found - accessibility issue');
      }
      
      if (headingElements === 0) {
        testResults.applicationLoad.issues.push('No heading elements found - accessibility and SEO issue');
      }
      
      testResults.applicationLoad.passed = testResults.applicationLoad.issues.length === 0;
      await page.screenshot({ path: 'test-application-load.png', fullPage: true });
      
    } catch (error) {
      testResults.applicationLoad.issues.push(`Failed to load application: ${error.message}`);
    }

    console.log('\n📋 TEST 2: NAVIGATION TESTING');
    console.log('='.repeat(60));
    
    try {
      // Test all navigation links
      const navigationLinks = [
        { name: 'Chat', selector: 'a[href*="chat"], nav a:has-text("Chat")' },
        { name: 'Data Sources', selector: 'a[href*="data-sources"], nav a:has-text("Data Sources")' },
        { name: 'Settings', selector: 'a[href*="settings"], nav a:has-text("Settings")' }
      ];
      
      for (const link of navigationLinks) {
        console.log(`🔗 Testing navigation to ${link.name}...`);
        
        const linkElement = page.locator(link.selector);
        const linkCount = await linkElement.count();
        
        if (linkCount === 0) {
          testResults.navigation.issues.push(`${link.name} navigation link not found`);
        } else {
          try {
            await linkElement.first().click();
            await page.waitForLoadState('networkidle', { timeout: 5000 });
            
            const currentUrl = page.url();
            console.log(`📍 Current URL after clicking ${link.name}: ${currentUrl}`);
            
            // Check if URL changed appropriately
            if (!currentUrl.includes(link.name.toLowerCase().replace(' ', '-'))) {
              testResults.navigation.issues.push(`${link.name} navigation didn't change URL as expected`);
            }
            
            await page.screenshot({ path: `test-navigation-${link.name.toLowerCase().replace(' ', '-')}.png` });
            
          } catch (navError) {
            testResults.navigation.issues.push(`Failed to navigate to ${link.name}: ${navError.message}`);
          }
        }
      }
      
      testResults.navigation.passed = testResults.navigation.issues.length === 0;
      
    } catch (error) {
      testResults.navigation.issues.push(`Navigation testing failed: ${error.message}`);
    }

    console.log('\n📋 TEST 3: CHAT PAGE COMPREHENSIVE TESTING');
    console.log('='.repeat(60));
    
    try {
      // Navigate to chat page
      await page.goto('http://localhost:5174/chat');
      await page.waitForLoadState('networkidle');
      
      // Test chat interface elements
      const chatInput = page.locator('input[type="text"], textarea, input[placeholder*="message"], input[placeholder*="chat"]');
      const sendButton = page.locator('button:has-text("Send"), button[type="submit"], button:has([aria-label*="send"])');
      const chatContainer = page.locator('.chat-container, .messages, .conversation, [role="log"]');
      
      const inputCount = await chatInput.count();
      const sendCount = await sendButton.count();
      const containerCount = await chatContainer.count();
      
      console.log(`💬 Chat input fields: ${inputCount}`);
      console.log(`📤 Send buttons: ${sendCount}`);
      console.log(`📋 Chat containers: ${containerCount}`);
      
      if (inputCount === 0) {
        testResults.chatPage.issues.push('No chat input field found - critical functionality missing');
      }
      
      if (sendCount === 0) {
        testResults.chatPage.issues.push('No send button found - users cannot send messages');
      }
      
      if (containerCount === 0) {
        testResults.chatPage.issues.push('No chat messages container found - responses may not be visible');
      }
      
      // Test input functionality
      if (inputCount > 0) {
        console.log('✍️ Testing chat input functionality...');
        try {
          await chatInput.first().fill('Test message for UI testing');
          const inputValue = await chatInput.first().inputValue();
          
          if (inputValue !== 'Test message for UI testing') {
            testResults.chatPage.issues.push('Chat input field not accepting text properly');
          }
          
          // Test placeholder text
          await chatInput.first().fill('');
          const placeholder = await chatInput.first().getAttribute('placeholder');
          if (!placeholder || placeholder.length === 0) {
            testResults.chatPage.issues.push('Chat input missing placeholder text - poor user guidance');
          }
          
        } catch (inputError) {
          testResults.chatPage.issues.push(`Chat input testing failed: ${inputError.message}`);
        }
      }
      
      // Test send button interaction
      if (sendCount > 0 && inputCount > 0) {
        console.log('📤 Testing send button functionality...');
        try {
          await chatInput.first().fill('Quick UI test');
          
          // Check if button is disabled when no connection
          const isDisabled = await sendButton.first().isDisabled();
          if (isDisabled) {
            console.log('⚠️ Send button is disabled - checking if this is expected behavior');
            testResults.chatPage.issues.push('Send button disabled - may indicate connection issues or missing setup');
          }
          
          await sendButton.first().click();
          
          // Wait briefly to see if any immediate feedback appears
          await page.waitForTimeout(2000);
          
          // Look for loading indicators or error messages
          const loadingIndicators = page.locator('.loading, .spinner, [aria-label*="loading"]');
          const errorMessages = page.locator('.error, .alert, [role="alert"]');
          
          const loadingCount = await loadingIndicators.count();
          const errorCount = await errorMessages.count();
          
          if (loadingCount === 0 && errorCount === 0) {
            testResults.chatPage.issues.push('No loading feedback or error message after sending - poor user experience');
          }
          
        } catch (sendError) {
          testResults.chatPage.issues.push(`Send button testing failed: ${sendError.message}`);
        }
      }
      
      testResults.chatPage.passed = testResults.chatPage.issues.length === 0;
      await page.screenshot({ path: 'test-chat-page-comprehensive.png', fullPage: true });
      
    } catch (error) {
      testResults.chatPage.issues.push(`Chat page testing failed: ${error.message}`);
    }

    console.log('\n📋 TEST 4: DATA SOURCES PAGE TESTING');
    console.log('='.repeat(60));
    
    try {
      await page.goto('http://localhost:5174/data-sources');
      await page.waitForLoadState('networkidle');
      
      // Look for data source related elements
      const addButton = page.locator('button:has-text("Add"), button:has-text("Connect"), button:has-text("New")');
      const connectionForms = page.locator('form, .connection-form, .data-source-form');
      const connectionList = page.locator('.connection-list, .data-sources, table, .grid');
      
      const addCount = await addButton.count();
      const formCount = await connectionForms.count();
      const listCount = await connectionList.count();
      
      console.log(`➕ Add/Connect buttons: ${addCount}`);
      console.log(`📝 Connection forms: ${formCount}`);
      console.log(`📊 Data source lists: ${listCount}`);
      
      if (addCount === 0) {
        testResults.dataSourcesPage.issues.push('No way to add new data sources - critical functionality missing');
      }
      
      if (formCount === 0 && listCount === 0) {
        testResults.dataSourcesPage.issues.push('No data source management interface found');
      }
      
      // Test add functionality if available
      if (addCount > 0) {
        console.log('➕ Testing add data source functionality...');
        try {
          await addButton.first().click();
          await page.waitForTimeout(1000);
          
          // Look for form fields that should appear
          const inputFields = page.locator('input, select, textarea');
          const inputCount = await inputFields.count();
          
          if (inputCount === 0) {
            testResults.dataSourcesPage.issues.push('Add button clicked but no form fields appeared - broken functionality');
          } else {
            console.log(`📝 Form fields found after clicking add: ${inputCount}`);
          }
          
        } catch (addError) {
          testResults.dataSourcesPage.issues.push(`Add data source testing failed: ${addError.message}`);
        }
      }
      
      testResults.dataSourcesPage.passed = testResults.dataSourcesPage.issues.length === 0;
      await page.screenshot({ path: 'test-data-sources-page.png', fullPage: true });
      
    } catch (error) {
      testResults.dataSourcesPage.issues.push(`Data sources page testing failed: ${error.message}`);
    }

    console.log('\n📋 TEST 5: SETTINGS PAGE TESTING');
    console.log('='.repeat(60));
    
    try {
      await page.goto('http://localhost:5174/settings');
      await page.waitForLoadState('networkidle');
      
      // Look for settings-related elements
      const settingsInputs = page.locator('input, select, textarea');
      const testButtons = page.locator('button:has-text("Test"), button:has-text("Connect"), button:has-text("Verify")');
      const saveButtons = page.locator('button:has-text("Save"), button:has-text("Apply"), button[type="submit"]');
      const sections = page.locator('.section, .card, .panel, fieldset');
      
      const inputCount = await settingsInputs.count();
      const testCount = await testButtons.count();
      const saveCount = await saveButtons.count();
      const sectionCount = await sections.count();
      
      console.log(`⚙️ Settings inputs: ${inputCount}`);
      console.log(`🧪 Test buttons: ${testCount}`);
      console.log(`💾 Save buttons: ${saveCount}`);
      console.log(`📂 Settings sections: ${sectionCount}`);
      
      if (inputCount === 0) {
        testResults.settingsPage.issues.push('No settings inputs found - settings page may be empty');
      }
      
      if (testCount === 0) {
        testResults.settingsPage.issues.push('No test connection buttons found - users cannot verify settings');
      }
      
      if (saveCount === 0) {
        testResults.settingsPage.issues.push('No save buttons found - users cannot persist settings');
      }
      
      // Test AI provider settings if available
      const aiProviderSections = page.locator('text=OpenAI, text=Ollama, text=AI Provider');
      const aiSectionCount = await aiProviderSections.count();
      
      console.log(`🤖 AI provider sections: ${aiSectionCount}`);
      
      if (aiSectionCount === 0) {
        testResults.settingsPage.issues.push('No AI provider settings found - core functionality missing');
      }
      
      // Test connection testing functionality
      if (testCount > 0) {
        console.log('🧪 Testing connection test functionality...');
        try {
          await testButtons.first().click();
          await page.waitForTimeout(3000);
          
          // Look for connection status feedback
          const statusElements = page.locator('text=Connected, text=Disconnected, text=Success, text=Failed, .status, .connection-status');
          const statusCount = await statusElements.count();
          
          if (statusCount === 0) {
            testResults.settingsPage.issues.push('Test connection clicked but no status feedback - poor user experience');
          }
          
        } catch (testError) {
          testResults.settingsPage.issues.push(`Connection test failed: ${testError.message}`);
        }
      }
      
      testResults.settingsPage.passed = testResults.settingsPage.issues.length === 0;
      await page.screenshot({ path: 'test-settings-page.png', fullPage: true });
      
    } catch (error) {
      testResults.settingsPage.issues.push(`Settings page testing failed: ${error.message}`);
    }

    console.log('\n📋 TEST 6: COMPREHENSIVE BUTTON TESTING');
    console.log('='.repeat(60));
    
    try {
      // Test all buttons across all pages
      const pages = [
        { name: 'Chat', url: 'http://localhost:5174/chat' },
        { name: 'Data Sources', url: 'http://localhost:5174/data-sources' },
        { name: 'Settings', url: 'http://localhost:5174/settings' }
      ];
      
      for (const pageInfo of pages) {
        console.log(`🔘 Testing buttons on ${pageInfo.name} page...`);
        await page.goto(pageInfo.url);
        await page.waitForLoadState('networkidle');
        
        const allButtons = page.locator('button');
        const buttonCount = await allButtons.count();
        
        console.log(`  Found ${buttonCount} buttons on ${pageInfo.name} page`);
        
        for (let i = 0; i < Math.min(buttonCount, 10); i++) {
          try {
            const button = allButtons.nth(i);
            const buttonText = await button.textContent() || await button.getAttribute('aria-label') || `Button ${i}`;
            const isDisabled = await button.isDisabled();
            const isVisible = await button.isVisible();
            
            console.log(`    Button: "${buttonText.trim()}" - Disabled: ${isDisabled}, Visible: ${isVisible}`);
            
            if (!isVisible) {
              testResults.buttonTesting.issues.push(`Hidden button on ${pageInfo.name}: "${buttonText.trim()}"`);
            }
            
            if (!isDisabled && isVisible) {
              // Try clicking non-disabled, visible buttons
              try {
                await button.click({ timeout: 1000 });
                await page.waitForTimeout(500);
              } catch (clickError) {
                testResults.buttonTesting.issues.push(`Button click failed on ${pageInfo.name}: "${buttonText.trim()}" - ${clickError.message}`);
              }
            }
            
          } catch (buttonError) {
            testResults.buttonTesting.issues.push(`Button testing error on ${pageInfo.name}: ${buttonError.message}`);
          }
        }
      }
      
      testResults.buttonTesting.passed = testResults.buttonTesting.issues.length === 0;
      
    } catch (error) {
      testResults.buttonTesting.issues.push(`Button testing failed: ${error.message}`);
    }

    console.log('\n📋 TEST 7: FORM TESTING AND INPUT VALIDATION');
    console.log('='.repeat(60));
    
    try {
      // Test forms across all pages
      const pages = [
        { name: 'Chat', url: 'http://localhost:5174/chat' },
        { name: 'Data Sources', url: 'http://localhost:5174/data-sources' },
        { name: 'Settings', url: 'http://localhost:5174/settings' }
      ];
      
      for (const pageInfo of pages) {
        console.log(`📝 Testing forms on ${pageInfo.name} page...`);
        await page.goto(pageInfo.url);
        await page.waitForLoadState('networkidle');
        
        const inputs = page.locator('input, textarea, select');
        const inputCount = await inputs.count();
        
        console.log(`  Found ${inputCount} input fields on ${pageInfo.name} page`);
        
        for (let i = 0; i < Math.min(inputCount, 5); i++) {
          try {
            const input = inputs.nth(i);
            const inputType = await input.getAttribute('type') || 'text';
            const placeholder = await input.getAttribute('placeholder') || '';
            const required = await input.getAttribute('required') !== null;
            
            console.log(`    Input ${i}: type="${inputType}", placeholder="${placeholder}", required=${required}`);
            
            // Test input functionality
            if (inputType === 'text' || inputType === 'email' || inputType === 'password') {
              await input.fill('test input value');
              const value = await input.inputValue();
              
              if (value !== 'test input value') {
                testResults.formTesting.issues.push(`Input field on ${pageInfo.name} not accepting text properly`);
              }
              
              // Clear the input
              await input.fill('');
            }
            
            if (!placeholder && inputType !== 'submit' && inputType !== 'button') {
              testResults.formTesting.issues.push(`Input on ${pageInfo.name} missing placeholder text - poor user guidance`);
            }
            
          } catch (inputError) {
            testResults.formTesting.issues.push(`Input testing error on ${pageInfo.name}: ${inputError.message}`);
          }
        }
      }
      
      testResults.formTesting.passed = testResults.formTesting.issues.length === 0;
      
    } catch (error) {
      testResults.formTesting.issues.push(`Form testing failed: ${error.message}`);
    }

    console.log('\n📋 TEST 8: ERROR STATE TESTING');
    console.log('='.repeat(60));
    
    try {
      // Test various error conditions
      
      // Test invalid chat input
      await page.goto('http://localhost:5174/chat');
      await page.waitForLoadState('networkidle');
      
      const chatInput = page.locator('input[type="text"], textarea').first();
      const sendButton = page.locator('button:has-text("Send"), button[type="submit"]').first();
      
      if (await chatInput.count() > 0 && await sendButton.count() > 0) {
        console.log('🔥 Testing empty message submission...');
        await chatInput.fill('');
        await sendButton.click();
        
        await page.waitForTimeout(2000);
        
        const errorMessages = page.locator('.error, [role="alert"], text=error, text=required');
        const errorCount = await errorMessages.count();
        
        if (errorCount === 0) {
          testResults.errorStates.issues.push('No error message for empty chat submission - poor user feedback');
        }
      }
      
      // Test settings with invalid data
      await page.goto('http://localhost:5174/settings');
      await page.waitForLoadState('networkidle');
      
      const settingsInputs = page.locator('input[type="url"], input[type="email"], input[type="number"]');
      const settingsCount = await settingsInputs.count();
      
      if (settingsCount > 0) {
        console.log('⚠️ Testing invalid settings input...');
        await settingsInputs.first().fill('invalid data');
        
        const testButton = page.locator('button:has-text("Test"), button:has-text("Save")').first();
        if (await testButton.count() > 0) {
          await testButton.click();
          await page.waitForTimeout(2000);
          
          const validationErrors = page.locator('.error, [role="alert"], .invalid, .validation-error');
          const validationCount = await validationErrors.count();
          
          if (validationCount === 0) {
            testResults.errorStates.issues.push('No validation error for invalid settings input');
          }
        }
      }
      
      testResults.errorStates.passed = testResults.errorStates.issues.length === 0;
      
    } catch (error) {
      testResults.errorStates.issues.push(`Error state testing failed: ${error.message}`);
    }

    console.log('\n📋 TEST 9: USER EXPERIENCE ANALYSIS');
    console.log('='.repeat(60));
    
    // Analyze all collected user experience issues
    console.log('🎯 Analyzing user experience pain points...');
    
    // Add specific UX checks
    const pages = [
      { name: 'Chat', url: 'http://localhost:5174/chat' },
      { name: 'Data Sources', url: 'http://localhost:5174/data-sources' },
      { name: 'Settings', url: 'http://localhost:5174/settings' }
    ];
    
    for (const pageInfo of pages) {
      await page.goto(pageInfo.url);
      await page.waitForLoadState('networkidle');
      
      // Check for loading states
      const loadingElements = page.locator('.loading, .spinner, [aria-label*="loading"]');
      const loadingCount = await loadingElements.count();
      
      if (loadingCount === 0) {
        userExperienceIssues.push(`${pageInfo.name} page: No loading indicators found - users won't know when things are processing`);
      }
      
      // Check for help text or tooltips
      const helpElements = page.locator('[title], [aria-describedby], .help-text, .tooltip');
      const helpCount = await helpElements.count();
      
      if (helpCount === 0) {
        userExperienceIssues.push(`${pageInfo.name} page: No help text or tooltips - users may struggle without guidance`);
      }
      
      // Check for responsive design indicators
      await page.setViewportSize({ width: 768, height: 600 });
      await page.waitForTimeout(1000);
      
      const overflowElements = page.locator('*').evaluateAll(elements => {
        return elements.filter(el => {
          const style = window.getComputedStyle(el);
          return style.overflowX === 'scroll' || el.scrollWidth > el.clientWidth;
        }).length;
      });
      
      if (await overflowElements > 3) {
        userExperienceIssues.push(`${pageInfo.name} page: Potential responsive design issues detected`);
      }
      
      // Reset viewport
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    
    testResults.userExperience.issues = [...testResults.userExperience.issues, ...userExperienceIssues];
    testResults.userExperience.passed = testResults.userExperience.issues.length === 0;

    console.log('\n📋 TEST 10: PERFORMANCE ANALYSIS');
    console.log('='.repeat(60));
    
    // Analyze performance metrics
    console.log('⚡ Analyzing performance metrics...');
    
    const slowRequests = performanceMetrics.filter(metric => metric.time > 2000);
    const failedRequests = performanceMetrics.filter(metric => metric.status >= 400);
    
    console.log(`📊 Total API requests monitored: ${performanceMetrics.length}`);
    console.log(`🐌 Slow requests (>2s): ${slowRequests.length}`);
    console.log(`❌ Failed requests: ${failedRequests.length}`);
    
    if (slowRequests.length > 0) {
      testResults.performance.issues.push(`${slowRequests.length} slow API requests detected - will frustrate users`);
    }
    
    if (failedRequests.length > 0) {
      testResults.performance.issues.push(`${failedRequests.length} failed API requests detected - broken functionality`);
    }
    
    testResults.performance.passed = testResults.performance.issues.length === 0;

    // Take final comprehensive screenshot
    await page.goto('http://localhost:5174/chat');
    await page.screenshot({ path: 'comprehensive-ui-test-final.png', fullPage: true });

    console.log('\n📊 COMPREHENSIVE TEST RESULTS');
    console.log('='.repeat(80));
    
    let totalIssues = 0;
    let criticalIssues = 0;
    
    Object.entries(testResults).forEach(([testName, result]) => {
      const status = result.passed ? '✅ PASS' : '❌ FAIL';
      const issueCount = result.issues.length;
      totalIssues += issueCount;
      
      // Count critical issues (those that would cause user abandonment)
      const critical = result.issues.filter(issue => 
        issue.includes('critical') || 
        issue.includes('missing') || 
        issue.includes('failed to load') ||
        issue.includes('broken functionality')
      ).length;
      criticalIssues += critical;
      
      console.log(`${testName.padEnd(20)}: ${status} (${issueCount} issues)`);
      
      if (issueCount > 0) {
        result.issues.forEach(issue => {
          console.log(`  🔸 ${issue}`);
        });
      }
    });
    
    console.log('\n📈 EXECUTIVE SUMMARY');
    console.log('='.repeat(80));
    console.log(`Total Issues Found: ${totalIssues}`);
    console.log(`Critical Issues: ${criticalIssues}`);
    console.log(`Performance Metrics: ${performanceMetrics.length} API calls monitored`);
    
    // Risk assessment
    if (criticalIssues > 5) {
      console.log('🚨 HIGH RISK: Multiple critical issues found - users likely to abandon platform');
    } else if (criticalIssues > 2) {
      console.log('⚠️ MEDIUM RISK: Some critical issues found - user experience will be impacted');
    } else if (totalIssues > 10) {
      console.log('🔸 LOW-MEDIUM RISK: Many minor issues found - polish needed for better UX');
    } else {
      console.log('✅ LOW RISK: Few issues found - good user experience likely');
    }
    
    console.log('\n🎯 TOP PRIORITY FIXES (User Abandonment Prevention):');
    
    // Identify top priority issues
    const allIssues = Object.values(testResults).flatMap(result => result.issues);
    const priorityIssues = allIssues.filter(issue => 
      issue.includes('critical') ||
      issue.includes('missing') ||
      issue.includes('no way to') ||
      issue.includes('broken') ||
      issue.includes('failed to load')
    );
    
    if (priorityIssues.length > 0) {
      priorityIssues.forEach((issue, index) => {
        console.log(`${index + 1}. ${issue}`);
      });
    } else {
      console.log('✅ No critical user-blocking issues identified');
    }
    
    console.log('\n🎨 USER EXPERIENCE IMPROVEMENT RECOMMENDATIONS:');
    
    const uxRecommendations = [
      'Add loading spinners for all async operations',
      'Implement proper error messages with actionable guidance',
      'Add tooltips and help text for complex features',
      'Ensure responsive design works on mobile devices',
      'Optimize API response times (<2 seconds)',
      'Add confirmation dialogs for destructive actions',
      'Implement keyboard navigation support',
      'Add progress indicators for multi-step processes'
    ];
    
    uxRecommendations.forEach((rec, index) => {
      console.log(`${index + 1}. ${rec}`);
    });
    
  } catch (error) {
    console.error('❌ Comprehensive testing failed:', error);
    await page.screenshot({ path: 'comprehensive-test-error.png' });
  } finally {
    await browser.close();
    console.log('\n🏁 MANDATORY UI testing completed as per CLAUDE.md requirements');
    console.log('📸 Screenshots saved for all major test scenarios');
    console.log('📋 Full user experience analysis completed');
  }
})();