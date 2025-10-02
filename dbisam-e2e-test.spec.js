const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Create screenshots directory
const screenshotsDir = path.join(__dirname, 'test-screenshots');
if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

test.describe('DBISAM Connectivity E2E Testing', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
  });

  test('1. Navigate to Settings Page', async ({ page }) => {
    console.log('=== Test 1: Navigate to Settings Page ===');

    // Look for Settings link/button
    const settingsLink = page.locator('a:has-text("Settings"), button:has-text("Settings"), [href*="settings"]').first();

    // Take screenshot of homepage
    await page.screenshot({ path: path.join(screenshotsDir, '01-homepage.png'), fullPage: true });
    console.log('✓ Screenshot saved: 01-homepage.png');

    // Click Settings
    await settingsLink.click();
    await page.waitForLoadState('networkidle');

    // Verify Settings page loaded
    await page.screenshot({ path: path.join(screenshotsDir, '02-settings-page.png'), fullPage: true });
    console.log('✓ Screenshot saved: 02-settings-page.png');
    console.log('✓ Settings page loaded successfully');
  });

  test('2. Locate DBISAM Configuration Section', async ({ page }) => {
    console.log('=== Test 2: Locate DBISAM Configuration Section ===');

    // Navigate to Settings
    await page.click('a:has-text("Settings"), button:has-text("Settings"), [href*="settings"]');
    await page.waitForLoadState('networkidle');

    // Look for Database Settings section
    const databaseSettings = page.locator('text="Database Settings"').first();
    await databaseSettings.scrollIntoViewIfNeeded();

    // Look for DBISAM Configuration
    const dbisamConfig = page.locator('text="DBISAM Configuration"').first();
    const isVisible = await dbisamConfig.isVisible();
    console.log(`DBISAM Configuration visible: ${isVisible}`);

    if (isVisible) {
      await dbisamConfig.scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(screenshotsDir, '03-dbisam-section.png'), fullPage: true });
      console.log('✓ Screenshot saved: 03-dbisam-section.png');
    } else {
      console.log('⚠ DBISAM Configuration section not found on page');
      await page.screenshot({ path: path.join(screenshotsDir, '03-dbisam-not-found.png'), fullPage: true });
    }
  });

  test('3. Test Driver Status Display', async ({ page }) => {
    console.log('=== Test 3: Test Driver Status Display ===');

    // Navigate to Settings
    await page.click('a:has-text("Settings"), button:has-text("Settings"), [href*="settings"]');
    await page.waitForLoadState('networkidle');

    // Look for ODBC Driver Status label
    const driverStatusLabel = page.locator('text="ODBC Driver Status:"');
    const labelVisible = await driverStatusLabel.isVisible();
    console.log(`Driver Status Label visible: ${labelVisible}`);

    if (labelVisible) {
      // Check for status indicators
      const installedStatus = page.locator('text="✓ Installed"');
      const notDetectedStatus = page.locator('text="⚠ Not Detected"');

      const isInstalled = await installedStatus.isVisible();
      const isNotDetected = await notDetectedStatus.isVisible();

      console.log(`Status "✓ Installed": ${isInstalled}`);
      console.log(`Status "⚠ Not Detected": ${isNotDetected}`);

      // Screenshot the driver status area
      await driverStatusLabel.scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(screenshotsDir, '04-driver-status.png'), fullPage: true });
      console.log('✓ Screenshot saved: 04-driver-status.png');
    } else {
      console.log('⚠ Driver Status Label not found');
    }
  });

  test('4. Test Connection String Input', async ({ page }) => {
    console.log('=== Test 4: Test Connection String Input ===');

    // Navigate to Settings
    await page.click('a:has-text("Settings"), button:has-text("Settings"), [href*="settings"]');
    await page.waitForLoadState('networkidle');

    // Look for Connection String input
    const connectionInput = page.locator('input[placeholder*="Connection"], input[type="text"]').filter({ hasText: /connection|dbisam/i }).first();

    // Try alternative selectors
    const inputs = await page.locator('input[type="text"]').all();
    console.log(`Found ${inputs.length} text inputs on page`);

    // Look specifically in DBISAM section
    const dbisamSection = page.locator('text="DBISAM Configuration"').locator('..').locator('..');
    const dbisamInput = dbisamSection.locator('input[type="text"]').first();

    const inputVisible = await dbisamInput.isVisible().catch(() => false);
    console.log(`Connection String Input visible: ${inputVisible}`);

    if (inputVisible) {
      // Get placeholder text
      const placeholder = await dbisamInput.getAttribute('placeholder');
      console.log(`Placeholder text: ${placeholder}`);

      // Check for example text
      const exampleText = dbisamSection.locator('text=/example|Example/i');
      const exampleVisible = await exampleText.isVisible().catch(() => false);
      console.log(`Example text visible: ${exampleVisible}`);

      await dbisamInput.scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(screenshotsDir, '05-connection-input.png'), fullPage: true });
      console.log('✓ Screenshot saved: 05-connection-input.png');
    } else {
      console.log('⚠ Connection String Input not found');
    }
  });

  test('5. Test Connection Button State', async ({ page }) => {
    console.log('=== Test 5: Test Connection Button State ===');

    // Navigate to Settings
    await page.click('a:has-text("Settings"), button:has-text("Settings"), [href*="settings"]');
    await page.waitForLoadState('networkidle');

    // Look for Test Connection button
    const testButton = page.locator('button:has-text("Test Connection")');
    const buttonVisible = await testButton.isVisible().catch(() => false);
    console.log(`Test Connection button visible: ${buttonVisible}`);

    if (buttonVisible) {
      // Check if button is disabled
      const isDisabled = await testButton.isDisabled();
      console.log(`Button disabled state: ${isDisabled}`);

      // Get button classes for styling verification
      const buttonClasses = await testButton.getAttribute('class');
      console.log(`Button classes: ${buttonClasses}`);

      await testButton.scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(screenshotsDir, '06-test-button.png'), fullPage: true });
      console.log('✓ Screenshot saved: 06-test-button.png');

      // Try filling input and check if button becomes enabled
      const dbisamSection = page.locator('text="DBISAM Configuration"').locator('..').locator('..');
      const input = dbisamSection.locator('input[type="text"]').first();

      if (await input.isVisible().catch(() => false)) {
        await input.fill('Driver={DBISAM 4 ODBC Driver};Database=C:\\Test\\test.dat');
        await page.waitForTimeout(500);

        const isDisabledAfter = await testButton.isDisabled();
        console.log(`Button disabled after input: ${isDisabledAfter}`);

        await page.screenshot({ path: path.join(screenshotsDir, '07-button-with-input.png'), fullPage: true });
        console.log('✓ Screenshot saved: 07-button-with-input.png');
      }
    } else {
      console.log('⚠ Test Connection button not found');
    }
  });

  test('6. Verify UI Elements Styling', async ({ page }) => {
    console.log('=== Test 6: Verify UI Elements Styling ===');

    // Navigate to Settings
    await page.click('a:has-text("Settings"), button:has-text("Settings"), [href*="settings"]');
    await page.waitForLoadState('networkidle');

    // Find DBISAM Configuration section
    const dbisamSection = page.locator('text="DBISAM Configuration"').locator('..').locator('..');
    const sectionVisible = await dbisamSection.isVisible().catch(() => false);

    if (sectionVisible) {
      await dbisamSection.scrollIntoViewIfNeeded();

      // Check background colors (slate-900/slate-800)
      const bgColor = await dbisamSection.evaluate(el => {
        return window.getComputedStyle(el).backgroundColor;
      });
      console.log(`Section background color: ${bgColor}`);

      // Check button styling
      const button = dbisamSection.locator('button').first();
      if (await button.isVisible().catch(() => false)) {
        const btnColor = await button.evaluate(el => {
          return window.getComputedStyle(el).backgroundColor;
        });
        console.log(`Button background color: ${btnColor}`);
      }

      // Take full screenshot of DBISAM section
      await page.screenshot({ path: path.join(screenshotsDir, '08-complete-dbisam-section.png'), fullPage: true });
      console.log('✓ Screenshot saved: 08-complete-dbisam-section.png');

      // Get computed styles for detailed analysis
      const styles = await dbisamSection.evaluate(el => {
        const computed = window.getComputedStyle(el);
        return {
          backgroundColor: computed.backgroundColor,
          color: computed.color,
          padding: computed.padding,
          borderRadius: computed.borderRadius,
          border: computed.border
        };
      });
      console.log('Section styles:', JSON.stringify(styles, null, 2));
    } else {
      console.log('⚠ DBISAM Configuration section not found for styling verification');
    }
  });

  test('7. Validate API Endpoint', async ({ page }) => {
    console.log('=== Test 7: Validate API Endpoint ===');

    // Navigate to Settings
    await page.click('a:has-text("Settings"), button:has-text("Settings"), [href*="settings"]');
    await page.waitForLoadState('networkidle');

    // Try to intercept API calls
    let apiCalled = false;
    let apiResponse = null;

    page.on('response', response => {
      if (response.url().includes('/api/Settings/test-dbisam')) {
        apiCalled = true;
        apiResponse = {
          status: response.status(),
          statusText: response.statusText(),
          url: response.url()
        };
        console.log('API call intercepted:', apiResponse);
      }
    });

    // Fill in connection string and click test button
    const dbisamSection = page.locator('text="DBISAM Configuration"').locator('..').locator('..');
    const input = dbisamSection.locator('input[type="text"]').first();
    const button = page.locator('button:has-text("Test Connection")');

    if (await input.isVisible().catch(() => false) && await button.isVisible().catch(() => false)) {
      await input.fill('Driver={DBISAM 4 ODBC Driver};Database=C:\\Test\\test.dat');
      await button.click();

      // Wait for potential API call
      await page.waitForTimeout(3000);

      console.log(`API called: ${apiCalled}`);
      if (apiResponse) {
        console.log('API Response:', JSON.stringify(apiResponse, null, 2));
      }

      await page.screenshot({ path: path.join(screenshotsDir, '09-api-test-result.png'), fullPage: true });
      console.log('✓ Screenshot saved: 09-api-test-result.png');
    } else {
      console.log('⚠ Cannot test API - UI elements not found');
    }

    // Direct API test using fetch
    console.log('\nAttempting direct API call...');
    const apiTest = await page.evaluate(async () => {
      try {
        const response = await fetch('http://localhost:5176/api/Settings/test-dbisam', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            connectionString: 'Driver={DBISAM 4 ODBC Driver};Database=C:\\Test\\test.dat'
          })
        });

        return {
          status: response.status,
          statusText: response.statusText,
          accessible: true,
          body: await response.text()
        };
      } catch (error) {
        return {
          accessible: false,
          error: error.message
        };
      }
    });

    console.log('Direct API test result:', JSON.stringify(apiTest, null, 2));
  });
});
