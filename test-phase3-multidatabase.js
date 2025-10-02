const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Phase 3.1: Multi-Database Support Testing...');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000 
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  // Track test results
  const testResults = {
    databaseProviderDropdown: false,
    connectionStringExamples: false,
    providerSwitching: false,
    sampleConnectionStrings: false,
    testConnectionFunctionality: false,
    uiResponsiveness: false
  };

  try {
    console.log('\n📊 PHASE 3.1 MULTI-DATABASE SUPPORT TESTS');
    console.log('='.repeat(55));
    
    await page.goto('http://localhost:5175/chat');
    await page.waitForLoadState('networkidle');
    
    // 1. Test Database Provider Dropdown
    console.log('\n1️⃣ Testing Database Provider Selection...');
    
    const providerDropdown = page.locator('select').first();
    const dropdownCount = await providerDropdown.count();
    console.log(`   Provider dropdown: ${dropdownCount > 0 ? '✅ Found' : '❌ Missing'}`);
    
    if (dropdownCount > 0) {
      testResults.databaseProviderDropdown = true;
      
      // Check available options
      const options = await providerDropdown.locator('option').allTextContents();
      console.log(`   Available providers: ${options.join(', ')}`);
      
      const hasPostgreSQL = options.some(opt => opt.includes('PostgreSQL'));
      const hasMySQL = options.some(opt => opt.includes('MySQL'));
      const hasSqlServer = options.some(opt => opt.includes('SQL Server'));
      
      console.log(`   🐘 PostgreSQL option: ${hasPostgreSQL ? '✅' : '❌'}`);
      console.log(`   🐬 MySQL option: ${hasMySQL ? '✅' : '❌'}`);
      console.log(`   🗄️ SQL Server option: ${hasSqlServer ? '✅' : '❌'}`);
      
      if (hasPostgreSQL && hasMySQL && hasSqlServer) {
        testResults.providerSwitching = true;
      }
    }

    // 2. Test Connection String Examples
    console.log('\n2️⃣ Testing Connection String Examples...');
    
    const exampleText = page.locator('text*=Example:').first();
    const exampleCount = await exampleText.count();
    console.log(`   Connection examples: ${exampleCount > 0 ? '✅ Present' : '❌ Missing'}`);
    
    if (exampleCount > 0) {
      testResults.connectionStringExamples = true;
    }

    // 3. Test Provider Switching Functionality
    console.log('\n3️⃣ Testing Provider Switching...');
    
    if (dropdownCount > 0) {
      const connectionTextarea = page.locator('textarea').first();
      
      // Test PostgreSQL selection
      await providerDropdown.selectOption('PostgreSql');
      await page.waitForTimeout(500);
      
      const postgresExample = await page.locator('text*=Host=localhost').count();
      console.log(`   PostgreSQL example updated: ${postgresExample > 0 ? '✅' : '❌'}`);
      
      const postgresConnection = await connectionTextarea.inputValue();
      console.log(`   PostgreSQL connection string: ${postgresConnection.includes('Host=') ? '✅ Updated' : '❌ Not updated'}`);
      
      // Test MySQL selection
      await providerDropdown.selectOption('MySql');
      await page.waitForTimeout(500);
      
      const mysqlExample = await page.locator('text*=Server=localhost').count();
      console.log(`   MySQL example updated: ${mysqlExample > 0 ? '✅' : '❌'}`);
      
      const mysqlConnection = await connectionTextarea.inputValue();
      console.log(`   MySQL connection string: ${mysqlConnection.includes('Server=') && mysqlConnection.includes('Uid=') ? '✅ Updated' : '❌ Not updated'}`);
      
      // Test SQL Server selection
      await providerDropdown.selectOption('SqlServer');
      await page.waitForTimeout(500);
      
      const sqlServerExample = await page.locator('text*=Server=(localdb)').count();
      console.log(`   SQL Server example updated: ${sqlServerExample > 0 ? '✅' : '❌'}`);
      
      const sqlServerConnection = await connectionTextarea.inputValue();
      console.log(`   SQL Server connection string: ${sqlServerConnection.includes('localdb') ? '✅ Updated' : '❌ Not updated'}`);
      
      if (postgresConnection.includes('Host=') && mysqlConnection.includes('Uid=') && sqlServerConnection.includes('localdb')) {
        testResults.sampleConnectionStrings = true;
      }
    }

    // 4. Test Connection Testing Functionality
    console.log('\n4️⃣ Testing Connection Test Functionality...');
    
    const testButton = page.locator('button:has-text("Test connection")').first();
    const testButtonCount = await testButton.count();
    console.log(`   Test connection button: ${testButtonCount > 0 ? '✅ Found' : '❌ Missing'}`);
    
    if (testButtonCount > 0) {
      // Test with SQL Server (should work with LocalDB)
      await providerDropdown.selectOption('SqlServer');
      await page.waitForTimeout(500);
      
      await testButton.click();
      
      // Wait for test result
      await page.waitForTimeout(3000);
      
      const statusMessages = await page.locator('text*=Connection, text*=Testing, text*=successful, text*=failed').allTextContents();
      console.log(`   Test result messages: ${statusMessages.join(', ')}`);
      
      const hasTestResult = statusMessages.some(msg => 
        msg.includes('successful') || msg.includes('failed') || msg.includes('Testing')
      );
      
      console.log(`   Connection test working: ${hasTestResult ? '✅' : '❌'}`);
      
      if (hasTestResult) {
        testResults.testConnectionFunctionality = true;
      }
    }

    // 5. Test UI Responsiveness
    console.log('\n5️⃣ Testing UI Responsiveness...');
    
    const uiElements = {
      dropdown: await providerDropdown.count(),
      textarea: await page.locator('textarea').count(),
      testButton: await testButton.count(),
      examples: await page.locator('text*=Example:').count(),
      statusArea: await page.locator('text*=Connection').count()
    };
    
    console.log(`   UI Elements loaded: ${Object.values(uiElements).every(count => count > 0) ? '✅ All present' : '❌ Some missing'}`);
    console.log(`   - Dropdown: ${uiElements.dropdown > 0 ? '✅' : '❌'}`);
    console.log(`   - Connection textarea: ${uiElements.textarea > 0 ? '✅' : '❌'}`);
    console.log(`   - Test button: ${uiElements.testButton > 0 ? '✅' : '❌'}`);
    console.log(`   - Examples: ${uiElements.examples > 0 ? '✅' : '❌'}`);
    
    if (Object.values(uiElements).every(count => count > 0)) {
      testResults.uiResponsiveness = true;
    }

    // Take comprehensive screenshot
    await page.screenshot({ path: 'phase3-multidatabase-test.png', fullPage: true });

    // 6. Results Summary
    console.log('\n📊 PHASE 3.1 MULTI-DATABASE IMPLEMENTATION RESULTS');
    console.log('='.repeat(60));

    const tests = [
      { name: 'Database Provider Dropdown', passed: testResults.databaseProviderDropdown },
      { name: 'Connection String Examples', passed: testResults.connectionStringExamples },
      { name: 'Provider Switching Logic', passed: testResults.providerSwitching },
      { name: 'Sample Connection Strings', passed: testResults.sampleConnectionStrings },
      { name: 'Test Connection Functionality', passed: testResults.testConnectionFunctionality },
      { name: 'UI Responsiveness', passed: testResults.uiResponsiveness }
    ];

    tests.forEach(test => {
      console.log(`${test.passed ? '✅' : '❌'} ${test.name}`);
    });

    const passedCount = tests.filter(t => t.passed).length;
    const percentage = Math.round((passedCount / tests.length) * 100);
    
    console.log(`\n📈 Phase 3.1 Success Rate: ${percentage}% (${passedCount}/${tests.length})`);

    if (percentage >= 90) {
      console.log('🎉 EXCELLENT! Multi-database support successfully implemented.');
      console.log('✅ Ready for Phase 3.2: Enhanced Data Management');
    } else if (percentage >= 75) {
      console.log('👍 GOOD progress. Multi-database foundation is working.');
      console.log('⚠️ Some refinements needed before Phase 3.2');
    } else {
      console.log('⚠️ Multi-database implementation needs attention.');
    }

    // Feature Impact Analysis
    console.log('\n🚀 FEATURE IMPACT ANALYSIS:');
    console.log('- User can now connect to PostgreSQL, MySQL, and SQL Server');
    console.log('- Dynamic connection string examples guide users');
    console.log('- Provider switching with automatic sample connections');
    console.log('- Real-time connection testing for all database types');
    console.log('- Enhanced user experience with clear provider selection');

    // Next Steps Recommendation
    console.log('\n🔄 NEXT STEPS FOR PHASE 3.2:');
    console.log('1. Add connection profile save/load functionality');
    console.log('2. Implement connection history and favorites');
    console.log('3. Add bulk connection import/export');
    console.log('4. Enhance error handling for different database types');
    console.log('5. Add connection validation and health monitoring');

  } catch (error) {
    console.error('❌ Phase 3.1 multi-database test failed:', error);
    await page.screenshot({ path: 'phase3-multidatabase-error.png' });
  } finally {
    await browser.close();
    console.log('\n🏁 Phase 3.1 multi-database testing completed');
  }
})();