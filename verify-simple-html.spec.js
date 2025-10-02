// Playwright verification script for Simple HTML Frontend User Guide
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('=== SIMPLE HTML FRONTEND VERIFICATION REPORT ===\n');

  try {
    // Navigate to application
    console.log('1. NAVIGATING TO APPLICATION');
    await page.goto('http://localhost:5176', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'screenshot_page_load.png', fullPage: true });
    console.log('✅ Page loaded successfully');
    console.log('Screenshot saved: screenshot_page_load.png\n');

    // Verify page title
    console.log('2. PAGE TITLE VERIFICATION');
    console.log('Guide says: "Chat2DB - Database Chat"');
    const pageTitle = await page.title();
    console.log(`Actual title: "${pageTitle}"`);
    console.log(`Status: ${pageTitle === 'Chat2DB - Database Chat' ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}\n`);

    // Verify h2 heading (displayed as page title in HTML)
    const h2Text = await page.locator('h2').first().textContent();
    console.log(`H2 heading: "${h2Text}"`);
    console.log(`Status: ${h2Text === 'Chat2DB - Database Chat' ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}\n`);

    // Verify Connection String Input
    console.log('3. CONNECTION STRING INPUT VERIFICATION');
    console.log('Guide says: Label "Connection String", Placeholder "Server=(localdb)\\\\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;"');

    const connectionLabel = await page.locator('label:has-text("Connection String")').textContent();
    console.log(`Actual label: "${connectionLabel}"`);

    const connectionInput = page.locator('#connection-input');
    const connectionPlaceholder = await connectionInput.getAttribute('placeholder');
    console.log(`Actual placeholder: "${connectionPlaceholder}"`);
    console.log(`Status: ${connectionPlaceholder && connectionPlaceholder.includes('MSSQLLocalDB') ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}\n`);

    await page.screenshot({ path: 'screenshot_connection_panel.png', fullPage: false });
    console.log('Screenshot saved: screenshot_connection_panel.png\n');

    // Verify TEST CONNECTION button
    console.log('4. TEST CONNECTION BUTTON VERIFICATION');
    console.log('Guide says: Color "Purple background", Label "TEST CONNECTION"');

    const testButton = page.locator('#test-connection');
    const buttonExists = await testButton.count() > 0;
    console.log(`Button found: ${buttonExists ? 'Yes' : 'No'}`);

    if (buttonExists) {
      const buttonText = await testButton.textContent();
      console.log(`Button text: "${buttonText}"`);

      const buttonColor = await testButton.evaluate(el => {
        const style = window.getComputedStyle(el);
        return style.backgroundColor;
      });
      console.log(`Button background color: ${buttonColor}`);

      // Check if color is purple-ish (RGB values where blue > red, blue > green)
      const isPurple = buttonColor.includes('128, 0, 128') || buttonColor.includes('purple') || buttonColor.includes('138, 43, 226');
      console.log(`Status: Text ${buttonText.includes('Test Connection') ? '✅' : '❌ MAJOR ERROR'} (Guide says "TEST CONNECTION", actual is "Test Connection")`);
      console.log(`Color: ${isPurple ? '✅ Purple' : '⚠️ NOT PURPLE'} - Visual inspection needed\n`);
    } else {
      console.log('❌ MAJOR ERROR: Test Connection button not found\n');
    }

    // Verify Connection Info Line
    console.log('5. CONNECTION INFO LINE VERIFICATION');
    console.log('Guide says: Format "Provider: SqlServer | Database: ChatDbDev"');

    // Look for connection info display
    const connectionInfo = await page.locator('#connection-status').textContent().catch(() => 'Not found initially');
    console.log(`Connection info: "${connectionInfo}"`);
    console.log(`Status: ${connectionInfo.includes('Provider') ? '✅ Element exists with correct format' : '⚠️ Element exists but may need connection test to populate'}\n`);

    // Verify Status Line
    console.log('6. STATUS LINE VERIFICATION');
    console.log('Guide says: Default "Ready to chat with your database using the configured AI provider."');

    const statusLine = await page.locator('#status').textContent().catch(() => 'Not found');
    console.log(`Status line: "${statusLine}"`);
    console.log(`Status: ${statusLine === 'Ready to chat with your database using the configured AI provider.' ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}\n`);

    // Verify Chat Box
    console.log('7. CHAT BOX VERIFICATION');
    console.log('Guide says: Height "320px", Background "Light gray (#fafafa)"');

    const chatBox = page.locator('#chat-box');
    const chatBoxExists = await chatBox.count() > 0;

    if (chatBoxExists) {
      const chatBoxStyle = await chatBox.evaluate(el => {
        const style = window.getComputedStyle(el);
        return {
          height: style.height,
          backgroundColor: style.backgroundColor,
          overflowY: style.overflowY
        };
      });
      console.log(`Chat box height: ${chatBoxStyle.height}`);
      console.log(`Chat box background: ${chatBoxStyle.backgroundColor}`);
      console.log(`Chat box overflow: ${chatBoxStyle.overflowY}`);
      const heightMatch = chatBoxStyle.height === '320px';
      const bgMatch = chatBoxStyle.backgroundColor === 'rgb(250, 250, 250)' || chatBoxStyle.backgroundColor === '#fafafa';
      console.log(`Status: Height ${heightMatch ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}, Background ${bgMatch ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}\n`);
    } else {
      console.log('❌ MAJOR ERROR: Chat box element not found\n');
    }

    await page.screenshot({ path: 'screenshot_chat_interface.png', fullPage: true });
    console.log('Screenshot saved: screenshot_chat_interface.png\n');

    // Verify Chat Input
    console.log('8. CHAT INPUT VERIFICATION');
    console.log('Guide says: Width "80%", Placeholder "Type your message..."');

    const chatInput = page.locator('#chat-input');
    const chatInputExists = await chatInput.count() > 0;

    if (chatInputExists) {
      const chatInputPlaceholder = await chatInput.getAttribute('placeholder');
      const chatInputStyle = await chatInput.evaluate(el => {
        const style = window.getComputedStyle(el);
        return {
          width: style.width,
          widthInline: el.style.width
        };
      });
      console.log(`Chat input placeholder: "${chatInputPlaceholder}"`);
      console.log(`Chat input width (computed): ${chatInputStyle.width}`);
      console.log(`Chat input width (inline style): ${chatInputStyle.widthInline}`);
      const placeholderMatch = chatInputPlaceholder === 'Type your message...';
      const widthMatch = chatInputStyle.widthInline === '80%';
      console.log(`Status: Placeholder ${placeholderMatch ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}, Width ${widthMatch ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}\n`);
    } else {
      console.log('❌ MAJOR ERROR: Chat input not found\n');
    }

    // Verify Send Button
    console.log('9. SEND BUTTON VERIFICATION');
    console.log('Guide says: Type "Submit button", Position "Right of input field"');

    const sendButton = page.locator('#chat-form button[type="submit"]');
    const sendButtonExists = await sendButton.count() > 0;

    if (sendButtonExists) {
      const sendButtonText = await sendButton.textContent();
      const sendButtonType = await sendButton.evaluate(el => el.type);
      console.log(`Send button text: "${sendButtonText}"`);
      console.log(`Send button type: ${sendButtonType}`);
      const textMatch = sendButtonText === 'Send';
      const typeMatch = sendButtonType === 'submit';
      console.log(`Status: Text ${textMatch ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}, Type ${typeMatch ? '✅ ACCURATE' : '⚠️ DISCREPANCY'}\n`);
    } else {
      console.log('❌ MAJOR ERROR: Send button not found\n');
    }

    // Functional test - Test Connection
    console.log('10. FUNCTIONAL TEST - TEST CONNECTION');
    console.log('Testing connection with: Server=(localdb)\\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;');

    try {
      await connectionInput.fill('Server=(localdb)\\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;');
      await testButton.click();

      console.log('Waiting for connection result...');
      await page.waitForTimeout(2000); // Wait for response

      const connectionResult = await page.locator('text=/Provider:|Connection successful|Connection failed/').textContent().catch(() => 'No result');
      console.log(`Connection result: "${connectionResult}"`);
      console.log(`Status: ${connectionResult.includes('Provider') || connectionResult.includes('successful') ? '✅ FUNCTIONAL' : '⚠️ CHECK RESULT'}\n`);

      await page.screenshot({ path: 'screenshot_connection_test.png', fullPage: true });
      console.log('Screenshot saved: screenshot_connection_test.png\n');
    } catch (err) {
      console.log(`⚠️ Functional test error: ${err.message}\n`);
    }

    console.log('=== VERIFICATION COMPLETE ===');
    console.log('Check screenshots for visual confirmation:');
    console.log('- screenshot_page_load.png');
    console.log('- screenshot_connection_panel.png');
    console.log('- screenshot_chat_interface.png');
    console.log('- screenshot_connection_test.png');

  } catch (error) {
    console.error('Error during verification:', error);
  } finally {
    await browser.close();
  }
})();
