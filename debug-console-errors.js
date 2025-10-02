const puppeteer = require('puppeteer');

async function debugConsoleErrors() {
    const browser = await puppeteer.launch({ 
        headless: false,
        devtools: true 
    });
    
    const page = await browser.newPage();
    
    // Capture console messages
    const consoleMessages = [];
    page.on('console', msg => {
        consoleMessages.push({
            type: msg.type(),
            text: msg.text(),
            location: msg.location()
        });
        console.log(`Console ${msg.type()}: ${msg.text()}`);
    });
    
    // Capture JavaScript errors
    const jsErrors = [];
    page.on('pageerror', error => {
        jsErrors.push({
            message: error.message,
            stack: error.stack
        });
        console.error('JavaScript Error:', error.message);
        console.error('Stack:', error.stack);
    });
    
    // Capture failed requests
    const failedRequests = [];
    page.on('requestfailed', request => {
        failedRequests.push({
            url: request.url(),
            failure: request.failure()
        });
        console.log(`Failed request: ${request.url()} - ${request.failure().errorText}`);
    });
    
    try {
        console.log('Navigating to http://localhost:5176...');
        await page.goto('http://localhost:5176', { 
            waitUntil: 'networkidle2',
            timeout: 30000 
        });
        
        console.log('Page loaded. Waiting for potential React errors...');
        await page.waitForTimeout(3000);
        
        // Check if React is loaded
        const reactVersion = await page.evaluate(() => {
            return window.React ? window.React.version : 'React not found';
        });
        console.log('React version:', reactVersion);
        
        // Check for root element
        const rootExists = await page.evaluate(() => {
            return document.getElementById('root') !== null;
        });
        console.log('Root element exists:', rootExists);
        
        // Check if content is rendered
        const rootContent = await page.evaluate(() => {
            const root = document.getElementById('root');
            return root ? root.innerHTML.length : 0;
        });
        console.log('Root content length:', rootContent);
        
        // Navigate to chat page
        console.log('\nNavigating to chat page...');
        await page.goto('http://localhost:5176/chat', { 
            waitUntil: 'networkidle2',
            timeout: 30000 
        });
        await page.waitForTimeout(2000);
        
        // Navigate to settings page
        console.log('\nNavigating to settings page...');
        await page.goto('http://localhost:5176/settings', { 
            waitUntil: 'networkidle2',
            timeout: 30000 
        });
        await page.waitForTimeout(2000);
        
        console.log('\n=== SUMMARY ===');
        console.log('Console messages:', consoleMessages.length);
        console.log('JavaScript errors:', jsErrors.length);
        console.log('Failed requests:', failedRequests.length);
        
        if (jsErrors.length > 0) {
            console.log('\n=== JAVASCRIPT ERRORS ===');
            jsErrors.forEach((error, index) => {
                console.log(`Error ${index + 1}:`);
                console.log('Message:', error.message);
                console.log('Stack:', error.stack);
                console.log('---');
            });
        }
        
        if (failedRequests.length > 0) {
            console.log('\n=== FAILED REQUESTS ===');
            failedRequests.forEach((req, index) => {
                console.log(`Request ${index + 1}:`);
                console.log('URL:', req.url);
                console.log('Error:', req.failure.errorText);
                console.log('---');
            });
        }
        
    } catch (error) {
        console.error('Error during debugging:', error);
    }
    
    // Keep browser open for manual inspection
    console.log('\nBrowser kept open for manual inspection. Close manually when done.');
}

debugConsoleErrors().catch(console.error);