const { chromium } = require('playwright');

(async () => {
    console.log('🔧 VERIFYING JSX FIX - Quick Test');
    
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();
    
    try {
        await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
        await page.waitForTimeout(3000);
        
        const pageContent = await page.textContent('body');
        const hasCompilationError = pageContent.includes('Unterminated JSX') || 
                                  pageContent.includes('plugin:vite:react-babel');
        
        const title = await page.title();
        const buttons = await page.$$('button');
        const inputs = await page.$$('input');
        const textareas = await page.$$('textarea');
        
        await page.screenshot({ path: 'jsx-fix-verification.png', fullPage: true });
        
        console.log('📊 VERIFICATION RESULTS:');
        console.log(`❌ Compilation Errors: ${hasCompilationError ? 'STILL PRESENT' : 'RESOLVED ✅'}`);
        console.log(`📋 Page Title: "${title}"`);
        console.log(`🎛️  Buttons Found: ${buttons.length}`);
        console.log(`📝 Inputs Found: ${inputs.length}`);
        console.log(`📋 Textareas Found: ${textareas.length}`);
        
        if (!hasCompilationError) {
            console.log('\n🎉 SUCCESS: JSX compilation errors are FIXED!');
            console.log('🚀 Frontend now loads without errors - ready for user interaction!');
        } else {
            console.log('\n❌ STILL BROKEN: JSX compilation errors persist');
            console.log('🔧 Additional syntax issues need investigation');
        }
        
        return !hasCompilationError;
        
    } catch (error) {
        console.error('❌ Verification failed:', error.message);
        return false;
    } finally {
        await browser.close();
    }
})();