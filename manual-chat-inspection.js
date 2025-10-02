const { chromium } = require('playwright');
const path = require('path');

(async () => {
  console.log('Starting manual chat inspection...');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000 // Slow down actions for visibility
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });

  const page = await context.newPage();

  // Collect console messages
  const consoleMessages = [];
  page.on('console', msg => {
    consoleMessages.push({
      type: msg.type(),
      text: msg.text(),
      timestamp: new Date().toISOString()
    });
    console.log(`[CONSOLE ${msg.type()}] ${msg.text()}`);
  });

  // Collect page errors
  const pageErrors = [];
  page.on('pageerror', error => {
    pageErrors.push({
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    console.log(`[PAGE ERROR] ${error.message}`);
  });

  try {
    // Step 1: Navigate to application
    console.log('\n=== Step 1: Navigating to application ===');
    await page.goto('http://localhost:5176', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Step 2: Take initial screenshot
    console.log('\n=== Step 2: Capturing initial page state ===');
    await page.screenshot({
      path: path.join(__dirname, 'test-screenshots', 'manual-inspection-initial.png'),
      fullPage: true
    });

    // Get initial DOM structure
    const initialDOM = await page.evaluate(() => {
      return {
        chatContainer: document.querySelector('.chat-container')?.innerHTML || 'Not found',
        messageArea: document.querySelector('.message-area')?.innerHTML || 'Not found',
        allMessages: document.querySelectorAll('.message, .user-message, .ai-message, .chat-message')?.length || 0
      };
    });
    console.log('Initial DOM state:', JSON.stringify(initialDOM, null, 2));

    // Step 3: Locate chat input field
    console.log('\n=== Step 3: Locating chat input field ===');
    const chatInput = page.locator('form input[placeholder*="Ask"], input[type="text"], textarea');
    const inputCount = await chatInput.count();
    console.log(`Found ${inputCount} potential input fields`);

    if (inputCount === 0) {
      throw new Error('No chat input field found!');
    }

    // Get input field details
    const inputDetails = await chatInput.first().evaluate(el => ({
      tagName: el.tagName,
      type: el.type,
      placeholder: el.placeholder,
      name: el.name,
      id: el.id,
      className: el.className,
      disabled: el.disabled
    }));
    console.log('Input field details:', JSON.stringify(inputDetails, null, 2));

    // Step 4: Enter question
    console.log('\n=== Step 4: Entering question ===');
    await chatInput.first().fill('How many users are in the database?');
    await page.waitForTimeout(1000);

    // Step 5: Screenshot with question entered
    console.log('\n=== Step 5: Capturing question entered state ===');
    await page.screenshot({
      path: path.join(__dirname, 'test-screenshots', 'manual-inspection-question-entered.png'),
      fullPage: true
    });

    // Step 6: Locate and click send button
    console.log('\n=== Step 6: Locating send button ===');
    const sendButton = page.locator('button[type="submit"], button:has-text("Send"), form button');
    const buttonCount = await sendButton.count();
    console.log(`Found ${buttonCount} potential send buttons`);

    if (buttonCount === 0) {
      throw new Error('No send button found!');
    }

    // Get button details
    const buttonDetails = await sendButton.first().evaluate(el => ({
      tagName: el.tagName,
      type: el.type,
      textContent: el.textContent?.trim(),
      className: el.className,
      disabled: el.disabled
    }));
    console.log('Send button details:', JSON.stringify(buttonDetails, null, 2));

    // Click send button
    console.log('\n=== Step 6b: Clicking send button ===');
    await sendButton.first().click();

    // Step 7: Immediate screenshot after send
    console.log('\n=== Step 7: Capturing state immediately after send ===');
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(__dirname, 'test-screenshots', 'manual-inspection-after-send.png'),
      fullPage: true
    });

    // Check DOM immediately after send
    const afterSendDOM = await page.evaluate(() => {
      return {
        chatContainer: document.querySelector('.chat-container')?.children.length || 0,
        messageArea: document.querySelector('.message-area')?.children.length || 0,
        allMessages: document.querySelectorAll('.message, .user-message, .ai-message, .chat-message, [class*="message"]').length,
        userMessages: document.querySelectorAll('.user-message, [class*="user"]').length,
        loadingIndicators: document.querySelectorAll('.loading, .spinner, [class*="loading"]').length,
        fullHTML: document.body.innerHTML.substring(0, 5000) // First 5000 chars
      };
    });
    console.log('DOM after send:', JSON.stringify(afterSendDOM, null, 2));

    // Step 8: Wait 5 seconds
    console.log('\n=== Step 8: Waiting 5 seconds ===');
    await page.waitForTimeout(5000);

    // Step 9: Screenshot after 5 seconds
    console.log('\n=== Step 9: Capturing state after 5 seconds ===');
    await page.screenshot({
      path: path.join(__dirname, 'test-screenshots', 'manual-inspection-after-5sec.png'),
      fullPage: true
    });

    // Check DOM after 5 seconds
    const after5secDOM = await page.evaluate(() => {
      const getAllClasses = (selector) => {
        const elements = document.querySelectorAll(selector);
        return Array.from(elements).map(el => ({
          tag: el.tagName,
          classes: el.className,
          text: el.textContent?.substring(0, 100),
          html: el.innerHTML?.substring(0, 200)
        }));
      };

      return {
        chatContainer: document.querySelector('.chat-container')?.children.length || 0,
        messageArea: document.querySelector('.message-area')?.children.length || 0,
        allMessageElements: getAllClasses('[class*="message"]'),
        loadingIndicators: document.querySelectorAll('.loading, .spinner, [class*="loading"]').length,
        inputValue: document.querySelector('form input, input[type="text"], textarea')?.value || '',
        buttonDisabled: document.querySelector('button[type="submit"], form button')?.disabled || false
      };
    });
    console.log('DOM after 5 seconds:', JSON.stringify(after5secDOM, null, 2));

    // Step 10: Check DevTools console
    console.log('\n=== Step 10: Console messages ===');
    console.log(JSON.stringify(consoleMessages, null, 2));

    console.log('\n=== Page errors ===');
    console.log(JSON.stringify(pageErrors, null, 2));

    // Step 11: Check for messages in chat area
    console.log('\n=== Step 11: Checking for messages ===');
    const messageCheck = await page.evaluate(() => {
      const selectors = [
        '.message',
        '.user-message',
        '.ai-message',
        '.chat-message',
        '[class*="message"]',
        '.chat-container > *',
        '.message-area > *'
      ];

      const results = {};
      selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        results[selector] = {
          count: elements.length,
          elements: Array.from(elements).map(el => ({
            tag: el.tagName,
            class: el.className,
            text: el.textContent?.substring(0, 100),
            visible: el.offsetParent !== null
          }))
        };
      });

      return results;
    });
    console.log('Message search results:', JSON.stringify(messageCheck, null, 2));

    // Step 12: Inspect DOM structure
    console.log('\n=== Step 12: Full DOM structure inspection ===');
    const domStructure = await page.evaluate(() => {
      const getStructure = (element, depth = 0) => {
        if (!element || depth > 5) return null;

        return {
          tag: element.tagName,
          id: element.id,
          classes: element.className,
          childCount: element.children.length,
          textContent: element.textContent?.substring(0, 50),
          children: Array.from(element.children).slice(0, 10).map(child =>
            getStructure(child, depth + 1)
          )
        };
      };

      const chatContainer = document.querySelector('.chat-container, [class*="chat"]');
      const mainContainer = document.querySelector('main, #root, .app');

      return {
        chatContainer: chatContainer ? getStructure(chatContainer) : 'Not found',
        mainContainer: mainContainer ? getStructure(mainContainer) : 'Not found',
        bodyStructure: getStructure(document.body)
      };
    });
    console.log('DOM structure:', JSON.stringify(domStructure, null, 2));

    // Final summary
    console.log('\n=== INSPECTION SUMMARY ===');
    console.log(`Console messages: ${consoleMessages.length}`);
    console.log(`Page errors: ${pageErrors.length}`);
    console.log(`Screenshots saved to: test-screenshots/`);
    console.log('- manual-inspection-initial.png');
    console.log('- manual-inspection-question-entered.png');
    console.log('- manual-inspection-after-send.png');
    console.log('- manual-inspection-after-5sec.png');

  } catch (error) {
    console.error('\n=== ERROR DURING INSPECTION ===');
    console.error(error);

    // Take error screenshot
    await page.screenshot({
      path: path.join(__dirname, 'test-screenshots', 'manual-inspection-error.png'),
      fullPage: true
    });
  } finally {
    console.log('\n=== Closing browser ===');
    await browser.close();
  }
})();
