const { chromium } = require('playwright');

async function comprehensiveOllamaTest() {
  console.log('🚀 Starting Comprehensive Ollama Database Chat Workflow Test');
  console.log('📋 Test Requirements:');
  console.log('   - Navigate to Chat2DB platform');
  console.log('   - Configure Ollama connection in Settings');
  console.log('   - Test multiple Ollama models if needed');
  console.log('   - Execute SQL database query');
  console.log('   - Wait 1-3 minutes for actual Ollama response');
  console.log('   - Monitor processing states and capture results\n');

  let browser, context, page;

  try {
    // Launch browser with extended timeouts and debugging
    browser = await chromium.launch({
      headless: false, // Visual monitoring as requested
      slowMo: 500, // Slow down operations for visibility
      timeout: 300000 // 5 minute browser timeout
    });

    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    });

    // Set generous page timeout for Ollama responses
    context.setDefaultTimeout(300000); // 5 minutes

    page = await context.newPage();

    // Enable console logging to capture any errors
    page.on('console', msg => {
      console.log(`📊 Browser Console [${msg.type()}]: ${msg.text()}`);
    });

    // Capture network requests to monitor API calls
    page.on('request', request => {
      if (request.url().includes('/api/')) {
        console.log(`🌐 API Request: ${request.method()} ${request.url()}`);
      }
    });

    page.on('response', response => {
      if (response.url().includes('/api/')) {
        console.log(`📡 API Response: ${response.status()} ${response.url()}`);
      }
    });

    console.log('🔗 Step 1: Navigate to Chat2DB platform at http://localhost:5176');
    await page.goto('http://localhost:5176', { waitUntil: 'networkidle' });
    
    // Take screenshot of initial load
    await page.screenshot({ path: 'screenshots/01-initial-load.png', fullPage: true });
    console.log('✅ Application loaded successfully');

    // Wait for the app to fully initialize
    await page.waitForTimeout(2000);

    console.log('⚙️ Step 2: Navigate to Settings tab');
    
    // Look for Settings tab/link
    const settingsLocators = [
      'a[href="/settings"]',
      'text=Settings',
      '[data-testid="settings"]',
      'button:has-text("Settings")',
      'nav a:has-text("Settings")'
    ];

    let settingsElement = null;
    for (const locator of settingsLocators) {
      try {
        settingsElement = await page.locator(locator).first();
        if (await settingsElement.isVisible()) {
          console.log(`✅ Found Settings element with locator: ${locator}`);
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (settingsElement) {
      await settingsElement.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'screenshots/02-settings-page.png', fullPage: true });
      console.log('✅ Navigated to Settings page');
    } else {
      console.log('⚠️ Could not find Settings navigation, taking screenshot for analysis');
      await page.screenshot({ path: 'screenshots/02-no-settings-found.png', fullPage: true });
    }

    console.log('🤖 Step 3: Configure Ollama connection');

    // Look for Ollama-related configuration fields
    const ollamaFields = await page.locator('input, select').all();
    console.log(`📋 Found ${ollamaFields.length} input fields on settings page`);

    // Models to test in order of preference
    const modelsToTest = ['llama3.1:8b', 'qwen2.5:7b', 'sqlcoder:latest', 'codellama:13b'];
    let successfulModel = null;

    for (const model of modelsToTest) {
      console.log(`🔧 Testing model: ${model}`);

      // Look for model selection field
      const modelSelectors = [
        'select[name="model"]',
        'input[name="model"]',
        'select:has-text("model")',
        '[data-testid="model-select"]'
      ];

      let modelField = null;
      for (const selector of modelSelectors) {
        try {
          modelField = await page.locator(selector).first();
          if (await modelField.isVisible()) break;
        } catch (e) {
          continue;
        }
      }

      if (modelField) {
        const tagName = await modelField.evaluate(el => el.tagName.toLowerCase());
        
        if (tagName === 'select') {
          // Try to select the option
          try {
            await modelField.selectOption({ label: model });
            console.log(`✅ Selected model: ${model}`);
          } catch (e) {
            try {
              await modelField.selectOption({ value: model });
              console.log(`✅ Selected model by value: ${model}`);
            } catch (e2) {
              console.log(`⚠️ Could not select model ${model}: ${e2.message}`);
              continue;
            }
          }
        } else {
          // Input field - clear and type
          await modelField.fill(model);
          console.log(`✅ Set model input to: ${model}`);
        }

        // Look for Save/Apply button
        const saveSelectors = [
          'button:has-text("Save")',
          'button:has-text("Apply")',
          'button[type="submit"]',
          '[data-testid="save-settings"]'
        ];

        let saveButton = null;
        for (const selector of saveSelectors) {
          try {
            saveButton = await page.locator(selector).first();
            if (await saveButton.isVisible()) break;
          } catch (e) {
            continue;
          }
        }

        if (saveButton) {
          await saveButton.click();
          console.log('✅ Clicked save button');
          await page.waitForTimeout(2000);
        }

        // Test connection if there's a test button
        const testSelectors = [
          'button:has-text("Test")',
          'button:has-text("Test Connection")',
          '[data-testid="test-connection"]'
        ];

        let testButton = null;
        for (const selector of testSelectors) {
          try {
            testButton = await page.locator(selector).first();
            if (await testButton.isVisible()) break;
          } catch (e) {
            continue;
          }
        }

        if (testButton) {
          console.log(`🧪 Testing connection with model: ${model}`);
          await testButton.click();
          
          // Wait for test result with generous timeout
          await page.waitForTimeout(10000);
          
          // Check for success indicators
          const successIndicators = [
            'text=Success',
            'text=Connected',
            'text=OK',
            '[class*="success"]',
            '[style*="green"]'
          ];

          let connectionSuccessful = false;
          for (const indicator of successIndicators) {
            try {
              if (await page.locator(indicator).isVisible({ timeout: 2000 })) {
                connectionSuccessful = true;
                break;
              }
            } catch (e) {
              continue;
            }
          }

          if (connectionSuccessful) {
            console.log(`✅ Connection test successful for model: ${model}`);
            successfulModel = model;
            break;
          } else {
            console.log(`❌ Connection test failed for model: ${model}`);
            await page.screenshot({ path: `screenshots/03-model-test-failed-${model.replace(':', '-')}.png`, fullPage: true });
          }
        }
      } else {
        console.log('⚠️ Could not find model configuration field');
      }
    }

    await page.screenshot({ path: 'screenshots/04-settings-configured.png', fullPage: true });

    console.log('💬 Step 4: Navigate to Chat tab');
    
    // Look for Chat tab/link
    const chatLocators = [
      'a[href="/chat"]',
      'a[href="/"]',
      'text=Chat',
      '[data-testid="chat"]',
      'button:has-text("Chat")',
      'nav a:has-text("Chat")'
    ];

    let chatElement = null;
    for (const locator of chatLocators) {
      try {
        chatElement = await page.locator(locator).first();
        if (await chatElement.isVisible()) {
          console.log(`✅ Found Chat element with locator: ${locator}`);
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (chatElement) {
      await chatElement.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'screenshots/05-chat-page.png', fullPage: true });
      console.log('✅ Navigated to Chat page');
    } else {
      console.log('⚠️ Could not find Chat navigation, assuming we\'re on chat page');
    }

    console.log('📝 Step 5: Execute SQL Database Query');

    // Look for chat input field
    const inputSelectors = [
      'input[placeholder*="Ask"]',
      'textarea[placeholder*="Ask"]',
      'input[type="text"]',
      'textarea',
      '[data-testid="chat-input"]',
      'form input',
      'form textarea'
    ];

    let chatInput = null;
    for (const selector of inputSelectors) {
      try {
        chatInput = await page.locator(selector).first();
        if (await chatInput.isVisible()) {
          console.log(`✅ Found chat input with locator: ${selector}`);
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!chatInput) {
      console.log('❌ Could not find chat input field');
      await page.screenshot({ path: 'screenshots/06-no-chat-input.png', fullPage: true });
      return;
    }

    // Test query for database tables
    const testQuery = "Show me all the tables in my database";
    console.log(`🔍 Executing test query: "${testQuery}"`);
    
    await chatInput.fill(testQuery);
    await page.screenshot({ path: 'screenshots/07-query-entered.png', fullPage: true });

    // Look for send button
    const sendSelectors = [
      'button[type="submit"]',
      'button:has-text("Send")',
      'button:has-text("Ask")',
      '[data-testid="send-button"]',
      'form button'
    ];

    let sendButton = null;
    for (const selector of sendSelectors) {
      try {
        sendButton = await page.locator(selector).first();
        if (await sendButton.isVisible() && await sendButton.isEnabled()) {
          console.log(`✅ Found send button with locator: ${selector}`);
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (sendButton) {
      console.log('🚀 Sending query to Ollama...');
      await sendButton.click();
    } else {
      console.log('⚠️ Could not find send button, trying Enter key');
      await chatInput.press('Enter');
    }

    await page.screenshot({ path: 'screenshots/08-query-sent.png', fullPage: true });

    console.log('⏰ Step 6: WAITING 1-3 MINUTES for Ollama response with extended monitoring');
    
    const startTime = Date.now();
    let processingIndicatorFound = false;
    let elapsedTimeVisible = false;
    let actualResponseReceived = false;
    let timeoutWarningShown = false;
    let lastElapsedTime = '';

    // Monitor for processing states for up to 4 minutes
    const monitoringDuration = 4 * 60 * 1000; // 4 minutes
    const checkInterval = 2000; // Check every 2 seconds

    console.log('🔍 Starting monitoring loop...');
    
    while (Date.now() - startTime < monitoringDuration) {
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      console.log(`⏱️  Elapsed time: ${elapsed}s`);

      // Check for processing indicator
      try {
        const processingIndicators = [
          '[class*="loading"]',
          '[class*="spinner"]',
          '[class*="processing"]',
          'text=Processing',
          'text=Thinking',
          '[data-testid="processing"]'
        ];

        for (const indicator of processingIndicators) {
          if (await page.locator(indicator).isVisible({ timeout: 1000 })) {
            if (!processingIndicatorFound) {
              console.log('✅ Processing indicator found and active');
              processingIndicatorFound = true;
            }
            break;
          }
        }
      } catch (e) {
        // Processing indicator not found or no longer visible
      }

      // Check for elapsed time display
      try {
        const timeDisplays = [
          'text*="elapsed"',
          'text*="seconds"',
          'text*="processing for"',
          '[class*="elapsed"]'
        ];

        for (const display of timeDisplays) {
          const element = page.locator(display).first();
          if (await element.isVisible({ timeout: 1000 })) {
            const timeText = await element.textContent();
            if (timeText !== lastElapsedTime) {
              console.log(`⏰ Elapsed time display: ${timeText}`);
              lastElapsedTime = timeText;
              elapsedTimeVisible = true;
            }
            break;
          }
        }
      } catch (e) {
        // Time display not found
      }

      // Check for 30-second timeout warning
      if (elapsed >= 30 && !timeoutWarningShown) {
        try {
          const warningIndicators = [
            'text*="30 seconds"',
            'text*="timeout"',
            'text*="taking longer"',
            '[class*="warning"]'
          ];

          for (const indicator of warningIndicators) {
            if (await page.locator(indicator).isVisible({ timeout: 1000 })) {
              console.log('⚠️  30-second timeout warning displayed');
              timeoutWarningShown = true;
              break;
            }
          }
        } catch (e) {
          // Warning not found
        }
      }

      // Check for actual response
      try {
        const responseIndicators = [
          'article:has-text("tables")',
          'article:has-text("database")',
          'article:has-text("SQL")',
          '[class*="message"]:has-text("table")',
          '[class*="response"]'
        ];

        for (const indicator of responseIndicators) {
          const elements = await page.locator(indicator).all();
          if (elements.length > 0) {
            for (const element of elements) {
              const text = await element.textContent();
              if (text && text.length > 50) { // Substantial response
                console.log('✅ ACTUAL RESPONSE RECEIVED!');
                console.log(`📄 Response preview: ${text.substring(0, 200)}...`);
                actualResponseReceived = true;
                break;
              }
            }
            if (actualResponseReceived) break;
          }
        }
      } catch (e) {
        // Response checking failed
      }

      if (actualResponseReceived) {
        console.log(`🎉 SUCCESS: Received actual Ollama response after ${elapsed} seconds`);
        await page.screenshot({ path: 'screenshots/09-successful-response.png', fullPage: true });
        break;
      }

      // Take periodic screenshots
      if (elapsed % 30 === 0) { // Every 30 seconds
        await page.screenshot({ path: `screenshots/monitoring-${elapsed}s.png`, fullPage: true });
      }

      await page.waitForTimeout(checkInterval);
    }

    const finalElapsed = Math.round((Date.now() - startTime) / 1000);
    console.log(`🏁 Monitoring completed after ${finalElapsed} seconds`);

    // Final screenshot
    await page.screenshot({ path: 'screenshots/10-final-state.png', fullPage: true });

    // Summary report
    console.log('\n📊 COMPREHENSIVE TEST RESULTS:');
    console.log('=====================================');
    console.log(`✅ Application loaded: YES`);
    console.log(`✅ Settings page accessible: ${settingsElement ? 'YES' : 'NO'}`);
    console.log(`✅ Ollama model configured: ${successfulModel || 'NONE'}`);
    console.log(`✅ Chat interface accessible: ${chatInput ? 'YES' : 'NO'}`);
    console.log(`✅ Query sent: ${sendButton || chatInput ? 'YES' : 'NO'}`);
    console.log(`✅ Processing indicator found: ${processingIndicatorFound ? 'YES' : 'NO'}`);
    console.log(`✅ Elapsed time display: ${elapsedTimeVisible ? 'YES' : 'NO'}`);
    console.log(`✅ Timeout warning shown: ${timeoutWarningShown ? 'YES' : 'NO'}`);
    console.log(`✅ ACTUAL OLLAMA RESPONSE: ${actualResponseReceived ? 'YES - SUCCESS!' : 'NO - FAILED'}`);
    console.log(`⏱️  Total monitoring time: ${finalElapsed} seconds`);
    console.log(`🤖 Working Ollama model: ${successfulModel || 'None found'}`);

    if (!actualResponseReceived) {
      console.log('\n❌ FAILURE ANALYSIS:');
      console.log('- Ollama may not be properly connected');
      console.log('- Database connection might be failing');
      console.log('- Model configuration may be incorrect');
      console.log('- Timeout settings might be too aggressive');
      console.log('- Check screenshots for error messages');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error);
    if (page) {
      await page.screenshot({ path: 'screenshots/error-state.png', fullPage: true });
    }
  } finally {
    if (browser) {
      console.log('🔄 Closing browser...');
      await browser.close();
    }
  }
}

// Create screenshots directory
const fs = require('fs');
if (!fs.existsSync('screenshots')) {
  fs.mkdirSync('screenshots');
}

// Run the test
comprehensiveOllamaTest().catch(console.error);