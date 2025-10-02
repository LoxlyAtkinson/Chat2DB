const { chromium } = require('playwright');

(async () => {
  console.log('🎭 USER EXPERIENCE: Testing Data Sources Functionality');
  console.log('===============================================================');
  console.log('Simulating: User wants to scan D:\\IQRetail folder for DBISAM data');
  console.log('');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Track user experience
  let successPoints = [];
  let frustrationPoints = [];
  let barriers = [];

  try {
    // Monitor for user frustrations
    page.on('console', msg => {
      if (msg.type() === 'error') {
        frustrationPoints.push(`Console Error: ${msg.text()}`);
      }
    });
    
    page.on('requestfailed', request => {
      barriers.push(`Failed Request: ${request.url()} - ${request.failure().errorText}`);
    });

    page.on('response', response => {
      if (response.url().includes('/api/DataSources')) {
        if (response.status() === 200) {
          successPoints.push('Data Sources API responded successfully');
        } else {
          frustrationPoints.push(`Data Sources API Error: ${response.status()}`);
        }
      }
    });

    console.log('👤 USER ACTION: Opening Chat2DB application...');
    await page.goto('http://localhost:5174');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    console.log('👤 USER ACTION: Looking for Data Sources page...');
    const dataSourcesLink = page.locator('a[href*="data-sources"], button:has-text("Data Sources")');
    
    if (await dataSourcesLink.count() === 0) {
      barriers.push('Data Sources link not found - user cannot access functionality');
      console.log('❌ BARRIER: User cannot find Data Sources page');
    } else {
      console.log('✅ SUCCESS: Data Sources link is visible');
      successPoints.push('Data Sources is easy to find');
      
      console.log('👤 USER ACTION: Clicking on Data Sources...');
      await dataSourcesLink.first().click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(2000);
    }

    console.log('👤 USER EXPECTATION: Should see scan interface...');
    
    // Check for scan interface
    const scanInput = page.locator('input[placeholder*="Data"], input[placeholder*="C:"]');
    const scanButton = page.locator('button:has-text("Scan")');
    
    if (await scanInput.count() === 0) {
      barriers.push('Scan input field not found');
      console.log('❌ BARRIER: Cannot find where to enter folder path');
    } else {
      console.log('✅ SUCCESS: Scan input field is visible');
      successPoints.push('Scan interface is intuitive');
    }

    if (await scanButton.count() === 0) {
      barriers.push('Scan button not found');
      console.log('❌ BARRIER: Cannot find scan button');
    } else {
      console.log('✅ SUCCESS: Scan button is visible');
      successPoints.push('Scan button is obvious');
    }

    if (await scanInput.count() > 0 && await scanButton.count() > 0) {
      console.log('👤 USER ACTION: Entering D:\\IQRetail path...');
      await scanInput.first().fill('D:\\IQRetail');
      
      console.log('👤 USER ACTION: Clicking Scan button...');
      await scanButton.first().click();
      
      console.log('👤 USER EXPECTATION: Should see scanning progress...');
      
      // Wait for scanning to complete
      try {
        // Wait for "Scanning..." to appear
        await page.waitForSelector('button:has-text("Scanning")', { timeout: 5000 });
        console.log('✅ SUCCESS: Scanning indicator appeared');
        successPoints.push('Clear feedback during scanning');
        
        // Wait for scan to complete (button text changes back)
        await page.waitForSelector('button:has-text("Scan"):not(:has-text("Scanning"))', { timeout: 60000 });
        console.log('✅ SUCCESS: Scan completed');
        successPoints.push('Scan completed successfully');
        
        // Check for scan results
        await page.waitForTimeout(2000);
        const scanResults = page.locator('text=file(s) discovered, .rounded-xl:has-text("IQRetail")');
        
        if (await scanResults.count() > 0) {
          console.log('✅ SUCCESS: Scan results are displayed');
          successPoints.push('Scan results are clearly shown');
          
          // Check for individual files
          const fileItems = page.locator('.rounded-lg:has-text(".dat"), .rounded-lg:has-text("COMPANY"), .rounded-lg:has-text("DEBTORS")');
          if (await fileItems.count() > 0) {
            console.log(`✅ SUCCESS: Found ${await fileItems.count()} DBISAM files displayed`);
            successPoints.push('DBISAM files are properly detected');
            
            // Get details of first few files
            for (let i = 0; i < Math.min(3, await fileItems.count()); i++) {
              const fileName = await fileItems.nth(i).locator('.font-medium').textContent();
              console.log(`📄 Discovered: ${fileName}`);
            }
          } else {
            frustrationPoints.push('Expected DBISAM files not shown in results');
          }
        } else {
          barriers.push('No scan results displayed after completion');
          console.log('❌ BARRIER: Scan completed but no results shown');
        }
        
      } catch (timeoutError) {
        barriers.push('Scan did not complete within reasonable time');
        console.log('❌ BARRIER: Scan took too long or failed');
      }
    }

    // Check for additional functionality mentioned by user
    console.log('👤 USER EXPECTATION: Should be able to select data and add descriptions...');
    
    const selectableItems = page.locator('.rounded-lg:has(input[type="checkbox"]), .rounded-lg[class*="select"]');
    if (await selectableItems.count() === 0) {
      console.log('⚠️  MISSING FEATURE: No data selection functionality found');
      frustrationPoints.push('Cannot select specific data sources');
    } else {
      console.log('✅ SUCCESS: Data selection interface found');
      successPoints.push('Can select data sources');
    }

    // Take comprehensive screenshot
    await page.screenshot({ path: 'data-sources-test-result.png', fullPage: true });
    console.log('📸 Screenshot saved');

    // Analyze user experience
    console.log('');
    console.log('📊 DATA SOURCES USER EXPERIENCE ANALYSIS');
    console.log('===========================================');
    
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
    
    if (totalIssues === 0 && totalPositives > 3) {
      console.log('🎉 EXCELLENT: Data Sources functionality works perfectly');
    } else if (totalIssues <= 2 && totalPositives > totalIssues) {
      console.log('👍 GOOD: Data Sources mostly functional with minor improvements needed');
    } else if (totalIssues > totalPositives) {
      console.log('⚠️  NEEDS WORK: Significant issues with Data Sources functionality');
    } else {
      console.log('❌ CRITICAL: Major problems that need immediate attention');
    }

    console.log('');
    console.log('📋 NEXT STEPS NEEDED:');
    if (frustrationPoints.some(p => p.includes('Cannot select'))) {
      console.log('   • Add data selection checkboxes/interface');
    }
    if (frustrationPoints.some(p => p.includes('descriptions'))) {
      console.log('   • Add description/tagging functionality');
    }
    if (barriers.length === 0 && successPoints.length > 3) {
      console.log('   • Data Sources ready for production use! ✅');
    }

  } catch (error) {
    console.error('❌ CRITICAL FAILURE in Data Sources testing:', error);
    barriers.push('Complete system failure during testing');
    await page.screenshot({ path: 'data-sources-error.png' });
  } finally {
    await browser.close();
    console.log('');
    console.log('🏁 Data Sources user experience test completed');
  }
})();