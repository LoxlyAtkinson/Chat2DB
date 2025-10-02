const { chromium } = require('playwright');

(async () => {
  console.log('🎭 USER EXPERIENCE: Testing Enhanced Data Sources Functionality');
  console.log('=================================================================');
  console.log('Testing: Data selection, tabs, descriptions, and user workflow');
  console.log('');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  let successPoints = [];
  let frustrationPoints = [];
  let barriers = [];

  try {
    // Monitor user experience
    page.on('console', msg => {
      if (msg.type() === 'error') {
        frustrationPoints.push(`Console Error: ${msg.text()}`);
      }
    });

    console.log('👤 USER ACTION: Opening Data Sources page...');
    await page.goto('http://localhost:5174/data-sources');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    console.log('👤 USER EXPECTATION: Should see enhanced interface with tabs...');
    
    // Check for tab navigation
    const dataScanTab = page.locator('button:has-text("Data Scans")');
    const selectedDataTab = page.locator('button:has-text("Selected Data")');
    
    if (await dataScanTab.count() > 0 && await selectedDataTab.count() > 0) {
      console.log('✅ SUCCESS: Tab navigation is present');
      successPoints.push('Tab interface is intuitive');
      
      const scanTabText = await dataScanTab.textContent();
      const selectedTabText = await selectedDataTab.textContent();
      console.log(`📊 Tab counts: ${scanTabText}, ${selectedTabText}`);
      
      // Check if there are existing scans with the D:\IQRetail data
      const existingScans = page.locator('text=D:\\IQRetail, text=IQBlobData');
      if (await existingScans.count() > 0) {
        console.log('✅ SUCCESS: Previous D:\\IQRetail scan data is available');
        successPoints.push('Previous scan data persists');
        
        console.log('👤 USER ACTION: Testing data selection functionality...');
        
        // Find checkboxes for DBISAM files
        const checkboxes = page.locator('input[type="checkbox"]');
        if (await checkboxes.count() > 0) {
          console.log('✅ SUCCESS: Checkboxes for data selection are present');
          successPoints.push('Data selection interface is available');
          
          // Select a few DBISAM files
          console.log('👤 USER ACTION: Selecting DBISAM files...');
          for (let i = 0; i < Math.min(3, await checkboxes.count()); i++) {
            await checkboxes.nth(i).check();
            await page.waitForTimeout(500);
          }
          
          // Check if description fields appear
          const descriptionInputs = page.locator('input[placeholder*="description"], textarea[placeholder*="description"]');
          if (await descriptionInputs.count() > 0) {
            console.log('✅ SUCCESS: Description fields appear when files are selected');
            successPoints.push('Description functionality works');
            
            // Add a description
            console.log('👤 USER ACTION: Adding description to first selected file...');
            await descriptionInputs.first().fill('Main customer data table containing client information and relationships');
            
          } else {
            frustrationPoints.push('Description fields not found when files selected');
          }
          
          console.log('👤 USER ACTION: Switching to Selected Data tab...');
          await selectedDataTab.click();
          await page.waitForTimeout(2000);
          
          // Check Selected Data tab content
          const selectedContent = page.locator('text=Selected Data Sources, text=Manage your selected');
          if (await selectedContent.count() > 0) {
            console.log('✅ SUCCESS: Selected Data tab loads correctly');
            successPoints.push('Selected Data tab is functional');
            
            // Check if selected files are shown
            const selectedFiles = page.locator('.rounded-xl:has(input[type="checkbox"][checked])');
            if (await selectedFiles.count() > 0) {
              console.log(`✅ SUCCESS: ${await selectedFiles.count()} selected files are displayed in tab`);
              successPoints.push('Selected files display correctly');
              
              // Check for description textarea
              const textareas = page.locator('textarea[placeholder*="Describe this data"]');
              if (await textareas.count() > 0) {
                console.log('✅ SUCCESS: Enhanced description interface in Selected Data tab');
                successPoints.push('Enhanced description UI available');
                
                // Add detailed description
                console.log('👤 USER ACTION: Adding detailed business description...');
                await textareas.first().fill('Customer master table - contains all client information including contact details, credit limits, and purchasing history. Critical for sales reports and customer relationship management.');
                
                await page.waitForTimeout(1000);
                
                // Check for confirmation feedback
                const confirmationFeedback = page.locator('text=Description added, .bg-green-500');
                if (await confirmationFeedback.count() > 0) {
                  console.log('✅ SUCCESS: User gets confirmation feedback for descriptions');
                  successPoints.push('Clear feedback for user actions');
                }
                
              } else {
                frustrationPoints.push('Enhanced description interface not found');
              }
              
            } else {
              barriers.push('Selected files not shown in Selected Data tab');
            }
            
            // Check for "Next Steps" guidance
            const nextSteps = page.locator('text=Next Steps, text=DBISAM ODBC driver');
            if (await nextSteps.count() > 0) {
              console.log('✅ SUCCESS: Clear guidance for next steps provided');
              successPoints.push('Helpful next steps guidance');
            }
            
          } else {
            barriers.push('Selected Data tab content not found');
          }
          
        } else {
          barriers.push('No checkboxes found for data selection');
        }
        
      } else {
        console.log('⚠️  No existing scan data - running fresh scan...');
        
        // Perform a scan to test the full workflow
        const scanInput = page.locator('input[placeholder*="Data"], input[placeholder*="C:"]');
        if (await scanInput.count() > 0) {
          await scanInput.fill('D:\\IQRetail');
          
          const scanButton = page.locator('button:has-text("Scan")');
          await scanButton.click();
          
          // Wait for scan to complete
          await page.waitForSelector('button:has-text("Scan"):not(:has-text("Scanning"))', { timeout: 60000 });
          console.log('✅ Fresh scan completed');
        }
      }
      
    } else {
      barriers.push('Tab navigation not found - enhanced interface missing');
    }

    // Take comprehensive screenshot
    await page.screenshot({ path: 'enhanced-data-sources-test.png', fullPage: true });
    console.log('📸 Screenshot saved');

    // Test tab switching functionality
    console.log('👤 USER ACTION: Testing tab switching...');
    if (await dataScanTab.count() > 0) {
      await dataScanTab.click();
      await page.waitForTimeout(1000);
      
      const scanInterface = page.locator('text=Scan a folder');
      if (await scanInterface.count() > 0) {
        console.log('✅ SUCCESS: Can switch back to Data Scans tab');
        successPoints.push('Tab switching works smoothly');
      }
    }

    // Analyze user experience
    console.log('');
    console.log('📊 ENHANCED DATA SOURCES ANALYSIS');
    console.log('====================================');
    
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
    console.log('🎯 FUNCTIONALITY ASSESSMENT:');
    
    const totalIssues = frustrationPoints.length + barriers.length;
    const totalPositives = successPoints.length;
    
    if (totalIssues === 0 && totalPositives >= 5) {
      console.log('🎉 EXCELLENT: Enhanced Data Sources functionality is perfect');
    } else if (totalIssues <= 1 && totalPositives > totalIssues) {
      console.log('👍 GREAT: Enhanced functionality working well');
    } else if (totalIssues > totalPositives) {
      console.log('⚠️  NEEDS WORK: Issues with enhanced functionality');
    } else {
      console.log('❌ CRITICAL: Major problems with enhancements');
    }

    console.log('');
    console.log('🚀 READY FOR /specify TEST:');
    if (successPoints.length >= 5 && barriers.length === 0) {
      console.log('   • Data Sources functionality ready ✅');
      console.log('   • Can proceed to test /specify command ✅');
    } else {
      console.log('   • Need to fix issues before /specify test');
    }

  } catch (error) {
    console.error('❌ CRITICAL FAILURE:', error);
    barriers.push('Complete system failure');
    await page.screenshot({ path: 'enhanced-data-sources-error.png' });
  } finally {
    await browser.close();
    console.log('');
    console.log('🏁 Enhanced Data Sources test completed');
  }
})();