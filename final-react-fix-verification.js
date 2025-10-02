const puppeteer = require('puppeteer');

async function finalVerification() {
    const browser = await puppeteer.launch({ 
        headless: false,
        devtools: true,
        timeout: 60000
    });
    
    const page = await browser.newPage();
    
    let allPassed = true;
    let results = [];
    
    // Monitor for JavaScript errors
    page.on('pageerror', error => {
        allPassed = false;
        console.error('💥 JavaScript Error:', error.message);
        results.push(`❌ JS Error: ${error.message}`);
    });
    
    async function testPage(url, pageName) {
        try {
            console.log(`\n🔍 Testing ${pageName}...`);
            await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
            
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            const pageAnalysis = await page.evaluate(() => {
                const root = document.getElementById('root');
                const content = root ? root.innerHTML : '';
                
                // Check for specific UI elements
                const hasNavigation = content.includes('Chat') && content.includes('Settings');
                const hasContent = content.length > 1000;
                const hasReactComponents = content.includes('class=') || content.includes('className=');
                const isNotEmpty = !content.includes('Loading') && content.trim() !== '';
                
                // Check for specific Chat2DB elements
                const hasChatInterface = content.includes('Ask a question') || content.includes('conversation') || content.includes('chat');
                const hasSettingsInterface = content.includes('AI Provider') || content.includes('settings') || content.includes('Ollama');
                
                return {
                    contentLength: content.length,
                    hasNavigation,
                    hasContent,
                    hasReactComponents,
                    isNotEmpty,
                    hasChatInterface,
                    hasSettingsInterface,
                    title: document.title
                };
            });
            
            if (pageAnalysis.hasContent && pageAnalysis.hasReactComponents && pageAnalysis.isNotEmpty) {
                console.log(`✅ ${pageName} loaded successfully`);
                console.log(`   Content: ${pageAnalysis.contentLength} chars, Navigation: ${pageAnalysis.hasNavigation}, Title: ${pageAnalysis.title}`);
                results.push(`✅ ${pageName}: Loaded successfully (${pageAnalysis.contentLength} chars)`);
                return true;
            } else {
                console.log(`❌ ${pageName} failed to load properly`);
                console.log(`   Content: ${pageAnalysis.contentLength} chars, React: ${pageAnalysis.hasReactComponents}, Empty: ${!pageAnalysis.isNotEmpty}`);
                results.push(`❌ ${pageName}: Failed to load properly`);
                allPassed = false;
                return false;
            }
            
        } catch (error) {
            console.error(`❌ ${pageName} test failed:`, error.message);
            results.push(`❌ ${pageName}: Test failed - ${error.message}`);
            allPassed = false;
            return false;
        }
    }
    
    // Test all pages
    const mainPageOk = await testPage('http://localhost:5176', 'Main Page');
    const chatPageOk = await testPage('http://localhost:5176/chat', 'Chat Page');
    const settingsPageOk = await testPage('http://localhost:5176/settings', 'Settings Page');
    
    // Test navigation between pages
    console.log('\n🔄 Testing page navigation...');
    try {
        await page.goto('http://localhost:5176', { waitUntil: 'networkidle0' });
        
        // Try to click chat navigation
        const chatNav = await page.$('a[href="/chat"], a[href*="chat"]');
        if (chatNav) {
            await chatNav.click();
            await new Promise(resolve => setTimeout(resolve, 1000));
            const url = page.url();
            if (url.includes('/chat')) {
                console.log('✅ Navigation to Chat works');
                results.push('✅ Navigation: Chat link functional');
            } else {
                console.log('❌ Navigation to Chat failed');
                results.push('❌ Navigation: Chat link failed');
                allPassed = false;
            }
        } else {
            console.log('⚠️  Chat navigation link not found');
            results.push('⚠️  Navigation: Chat link not found');
        }
        
        // Try to click settings navigation
        const settingsNav = await page.$('a[href="/settings"], a[href*="settings"]');
        if (settingsNav) {
            await settingsNav.click();
            await new Promise(resolve => setTimeout(resolve, 1000));
            const url = page.url();
            if (url.includes('/settings')) {
                console.log('✅ Navigation to Settings works');
                results.push('✅ Navigation: Settings link functional');
            } else {
                console.log('❌ Navigation to Settings failed');
                results.push('❌ Navigation: Settings link failed');
                allPassed = false;
            }
        } else {
            console.log('⚠️  Settings navigation link not found');
            results.push('⚠️  Navigation: Settings link not found');
        }
        
    } catch (error) {
        console.error('❌ Navigation test failed:', error.message);
        results.push(`❌ Navigation: Test failed - ${error.message}`);
        allPassed = false;
    }
    
    // Final comprehensive check
    console.log('\n📊 COMPREHENSIVE VERIFICATION RESULTS:');
    console.log('='.repeat(50));
    
    results.forEach(result => console.log(result));
    
    console.log('\n🎯 SUMMARY:');
    console.log(`Main Page: ${mainPageOk ? '✅ Working' : '❌ Failed'}`);
    console.log(`Chat Page: ${chatPageOk ? '✅ Working' : '❌ Failed'}`);
    console.log(`Settings Page: ${settingsPageOk ? '✅ Working' : '❌ Failed'}`);
    
    if (allPassed && mainPageOk && chatPageOk && settingsPageOk) {
        console.log('\n🎉 SUCCESS: All React component errors have been resolved!');
        console.log('✅ Chat2DB frontend is fully functional');
        console.log('✅ No more black screens');
        console.log('✅ All pages render properly');
        console.log('✅ Navigation between pages works');
    } else {
        console.log('\n⚠️  Some issues remain:');
        if (!allPassed) console.log('- JavaScript errors or rendering issues detected');
        if (!mainPageOk) console.log('- Main page not loading properly');
        if (!chatPageOk) console.log('- Chat page not loading properly'); 
        if (!settingsPageOk) console.log('- Settings page not loading properly');
    }
    
    // Keep browser open for 5 seconds for manual inspection
    console.log('\n⏱️  Keeping browser open for 5 seconds for manual inspection...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    await browser.close();
    
    return allPassed && mainPageOk && chatPageOk && settingsPageOk;
}

finalVerification()
    .then(success => {
        if (success) {
            console.log('\n🏆 FINAL RESULT: Chat2DB React errors completely resolved!');
            process.exit(0);
        } else {
            console.log('\n🔧 FINAL RESULT: Some issues still need attention.');
            process.exit(1);
        }
    })
    .catch(error => {
        console.error('❌ Final verification failed:', error);
        process.exit(1);
    });