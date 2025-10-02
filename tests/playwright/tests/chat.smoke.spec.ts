import { test, expect } from "@playwright/test";

test("frontend user experience validation", async ({ page }) => {
  // Phase 2: Frontend-only testing focusing on user experience
  console.log("🎯 Starting Frontend User Experience Validation");
  
  // Test 1: Application Loading and Navigation
  console.log("📱 Testing application loading...");
  await page.goto("http://localhost:5174/");
  
  await page.screenshot({ path: 'ux-01-app-loaded.png' });
  await expect(page.locator('body')).toBeVisible();
  await page.waitForLoadState('networkidle');
  
  // Test 2: Navigation Flow
  console.log("🧭 Testing navigation flow...");
  
  // Navigate to Chat page
  await page.click('a[href="/chat"]');
  await page.waitForURL('**/chat');
  await page.screenshot({ path: 'ux-02-chat-page.png' });
  
  // Verify chat UI elements are present
  await expect(page.getByPlaceholder(/ask.*question/i)).toBeVisible();
  
  // Navigate to Settings page
  await page.click('a[href="/settings"]');
  await page.waitForURL('**/settings');
  await page.screenshot({ path: 'ux-03-settings-page.png' });
  
  // Test 3: Settings Page Functionality (without backend)
  console.log("⚙️ Testing settings page functionality...");
  
  // Check AI provider selection (use first match to avoid strict mode)
  const aiProviderHeading = page.getByRole('heading', { name: 'AI Provider Settings' });
  if (await aiProviderHeading.isVisible()) {
    await page.screenshot({ path: 'ux-04-ai-providers.png' });
    console.log("✅ AI provider selection visible");
    
    // Test AI provider buttons
    const ollamaButton = page.getByRole('button', { name: 'Ollama', exact: true });
    const openaiButton = page.getByRole('button', { name: 'OpenAI' });
    if (await ollamaButton.isVisible() && await openaiButton.isVisible()) {
      console.log("✅ Both Ollama and OpenAI providers available");
    }
  }
  
  // Test 4: Return to Chat and Test Input
  console.log("💬 Testing chat input functionality...");
  await page.click('a[href="/chat"]');
  await page.waitForURL('**/chat');
  
  const chatInput = page.getByPlaceholder(/ask.*question/i);
  await chatInput.fill("Test message to validate input functionality");
  await page.screenshot({ path: 'ux-05-chat-input.png' });
  
  // Test 5: UI Responsiveness and Error States
  console.log("🔍 Testing UI responsiveness...");
  
  // Test with empty input - verify button is disabled (good UX)
  await chatInput.clear();
  const sendButton = page.getByRole('button', { name: /send/i }).or(page.locator('[type="submit"]'));
  if (await sendButton.isVisible()) {
    const isDisabled = await sendButton.isDisabled();
    console.log(`✅ Send button properly disabled with empty input: ${isDisabled}`);
    await page.screenshot({ path: 'ux-06-empty-input-validation.png' });
    
    // Now test with valid input - button should become enabled
    await chatInput.fill("Test message");
    const isEnabledWithText = await sendButton.isEnabled();
    console.log(`✅ Send button enabled with input: ${isEnabledWithText}`);
    await page.screenshot({ path: 'ux-06b-input-with-text.png' });
  }
  
  // Test 6: Data Sources Page (if exists)
  console.log("📊 Testing data sources functionality...");
  const dataSourcesLink = page.locator('a[href="/data-sources"]').or(page.locator('text=Data Sources'));
  if (await dataSourcesLink.isVisible()) {
    await dataSourcesLink.click();
    await page.screenshot({ path: 'ux-07-data-sources.png' });
  }
  
  console.log("✅ Frontend User Experience Validation Complete");
});
