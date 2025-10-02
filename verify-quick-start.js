const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  const screenshotsDir = path.join(__dirname, 'verification-screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir);
  }

  const report = {
    steps: []
  };

  console.log('='.repeat(80));
  console.log('QUICK START CHECKLIST VERIFICATION');
  console.log('='.repeat(80));

  // STEP 2: Open Application
  console.log('\n[STEP 2] Opening Application at http://localhost:5176');
  const step2 = {
    number: 2,
    instruction: 'Open browser and navigate to: http://localhost:5176',
    expectedOutcome: 'Landing page with "Chat2DB - Database Chat" header and three navigation tabs (Chat, Data Sources, Settings)',
    whatToLookFor: [
      'Header at top with "INSIGHT WORKSPACE" title',
      'Sidebar on left with three menu items',
      'Main content area on right'
    ],
    observations: [],
    status: 'pending',
    issues: []
  };

  try {
    await page.goto('http://localhost:5176', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(screenshotsDir, 'step2-landing-page.png'), fullPage: true });

    // Check for header
    const headerText = await page.textContent('header').catch(() => null);
    step2.observations.push(`Header text found: "${headerText}"`);

    if (!headerText || !headerText.includes('INSIGHT WORKSPACE')) {
      step2.issues.push('Header does not contain "INSIGHT WORKSPACE" as described in guide');
    }

    // Check for sidebar items
    const sidebarItems = await page.locator('nav a, nav button').allTextContents().catch(() => []);
    step2.observations.push(`Sidebar items found: ${JSON.stringify(sidebarItems)}`);

    // Check for navigation tabs
    const hasChat = sidebarItems.some(text => text.toLowerCase().includes('chat'));
    const hasDataSources = sidebarItems.some(text => text.toLowerCase().includes('data') || text.toLowerCase().includes('source'));
    const hasSettings = sidebarItems.some(text => text.toLowerCase().includes('settings'));

    step2.observations.push(`Navigation items: Chat=${hasChat}, Data Sources=${hasDataSources}, Settings=${hasSettings}`);

    if (!hasChat || !hasDataSources || !hasSettings) {
      step2.issues.push('Not all three navigation items (Chat, Data Sources, Settings) found as described');
    }

    step2.status = step2.issues.length === 0 ? '✅ Accurate' : '⚠️ Minor discrepancy';

  } catch (error) {
    step2.status = '❌ Major error';
    step2.issues.push(`Error: ${error.message}`);
  }

  report.steps.push(step2);
  console.log(`Status: ${step2.status}`);
  console.log(`Observations: ${JSON.stringify(step2.observations, null, 2)}`);
  if (step2.issues.length > 0) {
    console.log(`Issues: ${JSON.stringify(step2.issues, null, 2)}`);
  }

  // STEP 3: Configure Settings
  console.log('\n[STEP 3] Navigate to Settings and configure AI Provider');
  const step3 = {
    number: 3,
    instruction: 'Click "Settings" in left sidebar (gear icon, third item from top)',
    expectedOutcome: 'Settings page with "AI Provider Settings" section at top',
    whatToLookFor: [
      'Three buttons: Ollama, OpenAI, Azure',
      'Ollama button in middle (cyan when selected)',
      'Base URL field with default http://localhost:11434',
      'Model dropdown with options',
      'Test Connection button',
      'Save Settings button (emerald green, full width)'
    ],
    observations: [],
    status: 'pending',
    issues: []
  };

  try {
    // Find and click Settings
    const settingsLink = page.locator('nav a, nav button').filter({ hasText: /settings/i }).first();
    await settingsLink.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(screenshotsDir, 'step3-settings-page.png'), fullPage: true });

    step3.observations.push('Navigated to Settings page');

    // Check for AI Provider Settings section
    const pageText = await page.textContent('body');
    const hasAIProviderSettings = pageText.includes('AI Provider Settings') || pageText.includes('Provider Settings');
    step3.observations.push(`AI Provider Settings section found: ${hasAIProviderSettings}`);

    if (!hasAIProviderSettings) {
      step3.issues.push('Could not find "AI Provider Settings" section heading');
    }

    // Check for provider buttons
    const ollamaButton = page.locator('button').filter({ hasText: /^Ollama$/i }).first();
    const openaiButton = page.locator('button').filter({ hasText: /^OpenAI$/i }).first();
    const azureButton = page.locator('button').filter({ hasText: /^Azure$/i }).first();

    const ollamaExists = await ollamaButton.count() > 0;
    const openaiExists = await openaiButton.count() > 0;
    const azureExists = await azureButton.count() > 0;

    step3.observations.push(`Provider buttons: Ollama=${ollamaExists}, OpenAI=${openaiExists}, Azure=${azureExists}`);

    if (!ollamaExists || !openaiExists || !azureExists) {
      step3.issues.push('Not all three provider buttons (Ollama, OpenAI, Azure) found');
    }

    // Click Ollama button
    if (ollamaExists) {
      await ollamaButton.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(screenshotsDir, 'step3-ollama-selected.png'), fullPage: true });
      step3.observations.push('Clicked Ollama button');

      // Check for Base URL field
      const baseUrlInput = page.locator('input[type="text"]').filter({ has: page.locator('text=/Base URL/i') }).first();
      const baseUrlExists = await baseUrlInput.count() > 0;
      step3.observations.push(`Base URL field found: ${baseUrlExists}`);

      if (!baseUrlExists) {
        step3.issues.push('Base URL input field not found after selecting Ollama');
      }

      // Check for Model dropdown
      const modelDropdown = page.locator('select, [role="combobox"]').first();
      const modelExists = await modelDropdown.count() > 0;
      step3.observations.push(`Model dropdown found: ${modelExists}`);

      if (!modelExists) {
        step3.issues.push('Model dropdown not found in Ollama configuration');
      }

      // Check for Test Connection button
      const testConnectionButton = page.locator('button').filter({ hasText: /Test Connection/i }).first();
      const testExists = await testConnectionButton.count() > 0;
      step3.observations.push(`Test Connection button found: ${testExists}`);

      if (!testExists) {
        step3.issues.push('Test Connection button not found');
      }

      // Check for Save Settings button
      const saveButton = page.locator('button').filter({ hasText: /Save Settings/i }).first();
      const saveExists = await saveButton.count() > 0;
      step3.observations.push(`Save Settings button found: ${saveExists}`);

      if (!saveExists) {
        step3.issues.push('Save Settings button not found');
      }
    }

    step3.status = step3.issues.length === 0 ? '✅ Accurate' : (step3.issues.length <= 2 ? '⚠️ Minor discrepancy' : '❌ Major error');

  } catch (error) {
    step3.status = '❌ Major error';
    step3.issues.push(`Error: ${error.message}`);
  }

  report.steps.push(step3);
  console.log(`Status: ${step3.status}`);
  console.log(`Observations: ${JSON.stringify(step3.observations, null, 2)}`);
  if (step3.issues.length > 0) {
    console.log(`Issues: ${JSON.stringify(step3.issues, null, 2)}`);
  }

  // STEP 4: Navigate to Chat Interface
  console.log('\n[STEP 4] Navigate to Chat Interface');
  const step4 = {
    number: 4,
    instruction: 'Click "Chat" in left sidebar (message icon, first item from top)',
    expectedOutcome: 'Chat page with three main sections: Active connection panel (top), Conversation section (middle), Chat input field (bottom)',
    observations: [],
    status: 'pending',
    issues: []
  };

  try {
    const chatLink = page.locator('nav a, nav button').filter({ hasText: /^chat$/i }).first();
    await chatLink.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(screenshotsDir, 'step4-chat-interface.png'), fullPage: true });

    step4.observations.push('Navigated to Chat page');

    // Check for Active connection panel
    const pageText = await page.textContent('body');
    const hasActiveConnection = pageText.includes('Active connection') || pageText.includes('connection');
    step4.observations.push(`Active connection panel indicator: ${hasActiveConnection}`);

    // Check for conversation section
    const hasConversation = pageText.includes('Conversation') || pageText.includes('Ready to explore');
    step4.observations.push(`Conversation section indicator: ${hasConversation}`);

    // Check for chat input
    const chatInput = page.locator('input[type="text"], textarea').filter({ hasText: /Ask a question|database/i }).first();
    const inputExists = await chatInput.count() > 0 || await page.locator('input[placeholder*="Ask"], textarea[placeholder*="Ask"]').count() > 0;
    step4.observations.push(`Chat input field found: ${inputExists}`);

    if (!inputExists) {
      step4.issues.push('Chat input field not found');
    }

    step4.status = step4.issues.length === 0 ? '✅ Accurate' : '⚠️ Minor discrepancy';

  } catch (error) {
    step4.status = '❌ Major error';
    step4.issues.push(`Error: ${error.message}`);
  }

  report.steps.push(step4);
  console.log(`Status: ${step4.status}`);
  console.log(`Observations: ${JSON.stringify(step4.observations, null, 2)}`);
  if (step4.issues.length > 0) {
    console.log(`Issues: ${JSON.stringify(step4.issues, null, 2)}`);
  }

  // STEP 5: Configure Database Connection
  console.log('\n[STEP 5] Configure Database Connection');
  const step5 = {
    number: 5,
    instruction: 'In Active connection panel, select DATABASE PROVIDER dropdown and enter CONNECTION STRING',
    expectedOutcome: 'DATABASE PROVIDER dropdown, CONNECTION STRING textarea, Test connection button',
    observations: [],
    status: 'pending',
    issues: []
  };

  try {
    const pageText = await page.textContent('body');

    // Check for DATABASE PROVIDER
    const hasProviderDropdown = pageText.includes('DATABASE PROVIDER') || pageText.includes('Provider');
    step5.observations.push(`DATABASE PROVIDER label found: ${hasProviderDropdown}`);

    if (!hasProviderDropdown) {
      step5.issues.push('DATABASE PROVIDER label not found as described in guide');
    }

    // Check for CONNECTION STRING
    const hasConnectionString = pageText.includes('CONNECTION STRING');
    step5.observations.push(`CONNECTION STRING label found: ${hasConnectionString}`);

    if (!hasConnectionString) {
      step5.issues.push('CONNECTION STRING label not found as described in guide');
    }

    // Check for Test connection button
    const testConnectionButton = page.locator('button').filter({ hasText: /Test connection/i }).first();
    const testExists = await testConnectionButton.count() > 0;
    step5.observations.push(`Test connection button found: ${testExists}`);

    if (!testExists) {
      step5.issues.push('Test connection button not found');
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'step5-connection-panel.png'), fullPage: true });

    step5.status = step5.issues.length === 0 ? '✅ Accurate' : '⚠️ Minor discrepancy';

  } catch (error) {
    step5.status = '❌ Major error';
    step5.issues.push(`Error: ${error.message}`);
  }

  report.steps.push(step5);
  console.log(`Status: ${step5.status}`);
  console.log(`Observations: ${JSON.stringify(step5.observations, null, 2)}`);
  if (step5.issues.length > 0) {
    console.log(`Issues: ${JSON.stringify(step5.issues, null, 2)}`);
  }

  // STEP 6: Verify System Health
  console.log('\n[STEP 6] Verify System Health');
  const step6 = {
    number: 6,
    instruction: 'Look for three colored dots with text "Systems stable" at top-right of conversation section',
    expectedOutcome: 'Three colored dots, text "Systems stable", expandable health panel',
    observations: [],
    status: 'pending',
    issues: []
  };

  try {
    const pageText = await page.textContent('body');

    // Check for "Systems stable" text
    const hasSystemsStable = pageText.includes('Systems stable') || pageText.includes('System') || pageText.includes('stable');
    step6.observations.push(`"Systems stable" text found: ${hasSystemsStable}`);

    if (!hasSystemsStable) {
      step6.issues.push('"Systems stable" text not found as described in guide');
    }

    // Check for health status button
    const healthButton = page.locator('button').filter({ hasText: /stable|health|system/i }).first();
    const healthExists = await healthButton.count() > 0;
    step6.observations.push(`Health status button found: ${healthExists}`);

    if (!healthExists) {
      step6.issues.push('Health status button not found');
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'step6-health-status.png'), fullPage: true });

    step6.status = step6.issues.length === 0 ? '✅ Accurate' : '⚠️ Minor discrepancy';

  } catch (error) {
    step6.status = '❌ Major error';
    step6.issues.push(`Error: ${error.message}`);
  }

  report.steps.push(step6);
  console.log(`Status: ${step6.status}`);
  console.log(`Observations: ${JSON.stringify(step6.observations, null, 2)}`);
  if (step6.issues.length > 0) {
    console.log(`Issues: ${JSON.stringify(step6.issues, null, 2)}`);
  }

  // STEP 7: Check for chat input placeholder
  console.log('\n[STEP 7] Verify Chat Input Field');
  const step7 = {
    number: 7,
    instruction: 'Type test question in chat input field',
    expectedOutcome: 'Input field with placeholder "Ask a question about your database..."',
    observations: [],
    status: 'pending',
    issues: []
  };

  try {
    // Check for input placeholder
    const inputs = await page.locator('input[placeholder], textarea[placeholder]').all();
    let foundPlaceholder = false;
    let actualPlaceholder = '';

    for (const input of inputs) {
      const placeholder = await input.getAttribute('placeholder');
      if (placeholder && placeholder.toLowerCase().includes('ask')) {
        foundPlaceholder = true;
        actualPlaceholder = placeholder;
        break;
      }
    }

    step7.observations.push(`Chat input placeholder found: ${foundPlaceholder}`);
    step7.observations.push(`Actual placeholder text: "${actualPlaceholder}"`);

    const expectedPlaceholder = 'Ask a question about your database...';
    if (actualPlaceholder !== expectedPlaceholder) {
      step7.issues.push(`Placeholder text differs: Expected "${expectedPlaceholder}", Found "${actualPlaceholder}"`);
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'step7-input-field.png'), fullPage: true });

    step7.status = step7.issues.length === 0 ? '✅ Accurate' : '⚠️ Minor discrepancy';

  } catch (error) {
    step7.status = '❌ Major error';
    step7.issues.push(`Error: ${error.message}`);
  }

  report.steps.push(step7);
  console.log(`Status: ${step7.status}`);
  console.log(`Observations: ${JSON.stringify(step7.observations, null, 2)}`);
  if (step7.issues.length > 0) {
    console.log(`Issues: ${JSON.stringify(step7.issues, null, 2)}`);
  }

  // STEP 9: Check for Manual Verification panel
  console.log('\n[STEP 9] Check for Manual Verification Panel');
  const step9 = {
    number: 9,
    instruction: 'Look for Manual Verification panel in right sidebar',
    expectedOutcome: 'Panel with "Manual Verification" title, sample query cards, "Run verification" buttons',
    observations: [],
    status: 'pending',
    issues: []
  };

  try {
    const pageText = await page.textContent('body');

    // Check for Manual Verification panel
    const hasManualVerification = pageText.includes('Manual Verification') || pageText.includes('Verification');
    step9.observations.push(`Manual Verification panel found: ${hasManualVerification}`);

    if (!hasManualVerification) {
      step9.issues.push('Manual Verification panel not found in right sidebar as described');
    }

    // Check for Run verification button
    const runVerificationButton = page.locator('button').filter({ hasText: /Run verification/i }).first();
    const runExists = await runVerificationButton.count() > 0;
    step9.observations.push(`Run verification button found: ${runExists}`);

    if (!runExists) {
      step9.issues.push('Run verification button not found');
    }

    await page.screenshot({ path: path.join(screenshotsDir, 'step9-verification-panel.png'), fullPage: true });

    step9.status = step9.issues.length === 0 ? '✅ Accurate' : '⚠️ Minor discrepancy';

  } catch (error) {
    step9.status = '❌ Major error';
    step9.issues.push(`Error: ${error.message}`);
  }

  report.steps.push(step9);
  console.log(`Status: ${step9.status}`);
  console.log(`Observations: ${JSON.stringify(step9.observations, null, 2)}`);
  if (step9.issues.length > 0) {
    console.log(`Issues: ${JSON.stringify(step9.issues, null, 2)}`);
  }

  // Save report
  console.log('\n' + '='.repeat(80));
  console.log('VERIFICATION COMPLETE');
  console.log('='.repeat(80));
  console.log('\nSummary:');
  report.steps.forEach(step => {
    console.log(`Step ${step.number}: ${step.status}`);
  });

  fs.writeFileSync(
    path.join(__dirname, 'verification-report.json'),
    JSON.stringify(report, null, 2)
  );
  console.log('\nDetailed report saved to: verification-report.json');
  console.log(`Screenshots saved to: ${screenshotsDir}`);

  await browser.close();
})();
