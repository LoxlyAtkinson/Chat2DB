const puppeteer = require('puppeteer');

async function testReactFix() {
    const browser = await puppeteer.launch({ 
        headless: false,
        devtools: false,
        timeout: 60000
    });
    
    const page = await browser.newPage();
    
    let jsErrors = [];
    let consoleErrors = [];
    
    // Capture JavaScript errors
    page.on('pageerror', error => {
        jsErrors.push({
            message: error.message,
            stack: error.stack
        });
        console.error('❌ JavaScript Error:', error.message);
    });
    
    // Capture console errors
    page.on('console', msg => {
        if (msg.type() === 'error') {
            consoleErrors.push(msg.text());
            console.error('❌ Console Error:', msg.text());
        }
    });
    
    try {
        console.log('🔍 Testing React fix - navigating to Chat2DB frontend...');
        
        // Test main page
        await page.goto('http://localhost:5176', { 
            waitUntil: 'networkidle0',
            timeout: 30000 
        });
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log('✅ Main page loaded');
        
        // Test chat page
        await page.goto('http://localhost:5176/chat', { 
            waitUntil: 'networkidle0',
            timeout: 30000 
        });
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log('✅ Chat page loaded');
        
        // Test settings page
        await page.goto('http://localhost:5176/settings', { 
            waitUntil: 'networkidle0',
            timeout: 30000 
        });
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log('✅ Settings page loaded');
        
        // Check if content is properly rendered
        const contentCheck = await page.evaluate(() => {
            const root = document.getElementById('root');
            const content = root ? root.innerHTML : '';
            
            return {
                hasRoot: !!root,
                contentLength: content.length,
                hasReactContent: content.includes('class=') || content.includes('className='),
                isBlackScreen: content.length < 100
            };
        });
        
        console.log('\n📊 FINAL RESULTS:');
        console.log('Root element exists:', contentCheck.hasRoot);
        console.log('Content length:', contentCheck.contentLength);
        console.log('Has React content:', contentCheck.hasReactContent);
        console.log('Is black screen:', contentCheck.isBlackScreen);
        console.log('JavaScript errors:', jsErrors.length);
        console.log('Console errors:', consoleErrors.length);
        
        // Check specifically for the sampleQueryResults.map error
        const hasMapError = jsErrors.some(error => 
            error.message.includes('sampleQueryResults.map is not a function')
        );
        
        console.log('Has sampleQueryResults.map error:', hasMapError);
        
        if (jsErrors.length === 0 && !contentCheck.isBlackScreen && contentCheck.hasReactContent) {
            console.log('\n🎉 SUCCESS: React errors fixed! UI is rendering properly.');
        } else {
            console.log('\n⚠️  Issues still present:');
            if (jsErrors.length > 0) {
                console.log('- JavaScript errors detected:', jsErrors.length);
                jsErrors.forEach((error, i) => {
                    console.log(`  ${i + 1}. ${error.message}`);
                });
            }
            if (contentCheck.isBlackScreen) {
                console.log('- Still showing black screen');
            }
            if (!contentCheck.hasReactContent) {
                console.log('- No React content detected');
            }
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
    } finally {
        await browser.close();
    }
}

testReactFix().catch(console.error);