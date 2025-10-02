const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('\n=== SELECTOR VERIFICATION TEST ===\n');

  try {
    // Test 1: Navigate to chat page
    console.log('1. Navigating to http://localhost:5176...');
    await page.goto('http://localhost:5176');
    await page.waitForLoadState('networkidle');
    console.log('   ✓ Page loaded successfully');

    // Test 2: Verify #chat-input selector
    console.log('\n2. Testing selector: #chat-input');
    const chatInput = await page.locator('#chat-input');
    const inputCount = await chatInput.count();
    console.log(`   Found ${inputCount} element(s) with #chat-input`);

    if (inputCount > 0) {
      const isVisible = await chatInput.isVisible();
      const isEnabled = await chatInput.isEnabled();
      console.log(`   Visible: ${isVisible}, Enabled: ${isEnabled}`);

      if (isVisible && isEnabled) {
        await chatInput.fill('test message');
        console.log('   ✓ Successfully entered text: "test message"');
        await page.screenshot({
          path: 'test-screenshots/verify-chat-input.png',
          fullPage: true
        });
        console.log('   ✓ Screenshot saved: verify-chat-input.png');
      }
    } else {
      console.log('   ✗ FAILED: #chat-input not found!');
      await page.screenshot({
        path: 'test-screenshots/verify-chat-input-FAILED.png',
        fullPage: true
      });
    }

    // Test 3: Verify button[type='submit'] selector
    console.log('\n3. Testing selector: button[type="submit"]');
    const submitButton = await page.locator('button[type="submit"]');
    const buttonCount = await submitButton.count();
    console.log(`   Found ${buttonCount} element(s) with button[type="submit"]`);

    if (buttonCount > 0) {
      const buttonText = await submitButton.first().textContent();
      const isVisible = await submitButton.first().isVisible();
      console.log(`   Button text: "${buttonText}", Visible: ${isVisible}`);

      if (isVisible) {
        console.log('   ✓ Send button found and visible');

        // Test 4: Click Send button
        console.log('\n4. Clicking Send button...');
        await submitButton.first().click();
        await page.waitForTimeout(2000);
        console.log('   ✓ Button clicked, waited 2 seconds');

        await page.screenshot({
          path: 'test-screenshots/verify-after-send.png',
          fullPage: true
        });
        console.log('   ✓ Screenshot saved: verify-after-send.png');
      }
    } else {
      console.log('   ✗ FAILED: button[type="submit"] not found!');
    }

    // Test 5: Check #chat-box contents
    console.log('\n5. Testing selector: #chat-box');
    const chatBox = await page.locator('#chat-box');
    const chatBoxExists = await chatBox.count() > 0;
    console.log(`   #chat-box exists: ${chatBoxExists}`);

    if (chatBoxExists) {
      const children = await page.locator('#chat-box > *');
      const childCount = await children.count();
      console.log(`   Number of children in #chat-box: ${childCount}`);

      await page.screenshot({
        path: 'test-screenshots/verify-chat-box-contents.png',
        fullPage: true
      });
      console.log('   ✓ Screenshot saved: verify-chat-box-contents.png');

      if (childCount > 0) {
        console.log('   ✓ Messages found in chat box');
      } else {
        console.log('   ⚠ WARNING: No messages in chat box');
      }
    } else {
      console.log('   ✗ FAILED: #chat-box not found!');
    }

    // Test 6: Navigate to settings page
    console.log('\n6. Navigating to http://localhost:5176/settings...');
    await page.goto('http://localhost:5176/settings');
    await page.waitForLoadState('networkidle');
    console.log('   ✓ Settings page loaded');

    await page.screenshot({
      path: 'test-screenshots/verify-settings-page.png',
      fullPage: true
    });
    console.log('   ✓ Screenshot saved: verify-settings-page.png');

    // Check for Ollama configuration form
    const ollamaForm = await page.locator('form').count();
    console.log(`   Found ${ollamaForm} form(s) on settings page`);

    console.log('\n=== VERIFICATION COMPLETE ===\n');

  } catch (error) {
    console.error('\n✗ ERROR:', error.message);
    await page.screenshot({
      path: 'test-screenshots/verify-ERROR.png',
      fullPage: true
    });
  } finally {
    await browser.close();
  }
})();
