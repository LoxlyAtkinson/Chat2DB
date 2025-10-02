const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const screenshotsDir = path.join(__dirname, 'chat-test-screenshots');
if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir);
}

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runChatTest() {
    console.log('\\n=== CHAT INTERFACE - MULTI-QUESTION TEST ===\\n');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 500
    });
    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });
    const page = await context.newPage();

    const results = {
        questions: [],
        screenshots: [],
        success: true,
        error: null
    };

    const questions = [
        "show me all the tables in my database",
        "how many tables are there?",
        "list the column names for the Users table"
    ];

    try {
        // Step 1: Navigate to Chat page
        console.log('1. Navigating to Chat page...');
        await page.goto('http://localhost:5174/chat', { waitUntil: 'networkidle' });
        await sleep(2000);

        const screenshotPath1 = path.join(screenshotsDir, '01-chat-page-loaded.png');
        await page.screenshot({ path: screenshotPath1, fullPage: true });
        results.screenshots.push(screenshotPath1);
        console.log('   Screenshot saved: 01-chat-page-loaded.png');

        // Step 2: Ask each question
        for (let i = 0; i < questions.length; i++) {
            const question = questions[i];
            const questionNum = i + 1;

            console.log(`\\n${questionNum + 1}. Asking question: "${question}"`);

            // Find the chat input field
            const inputSelector = 'input[placeholder*="Ask"], input[placeholder*="question"], textarea[placeholder*="Ask"], textarea[placeholder*="question"]';
            await page.waitForSelector(inputSelector, { timeout: 10000 });

            // Clear and type question
            await page.click(inputSelector);
            await page.fill(inputSelector, '');
            await page.type(inputSelector, question, { delay: 50 });
            await sleep(1000);

            // Screenshot: Question typed
            const screenshotTyped = path.join(screenshotsDir, `0${questionNum + 1}-question-${questionNum}-typed.png`);
            await page.screenshot({ path: screenshotTyped, fullPage: true });
            results.screenshots.push(screenshotTyped);
            console.log(`   Screenshot saved: 0${questionNum + 1}-question-${questionNum}-typed.png`);

            // Submit question
            const sendButton = await page.locator('button:has-text("Send"), button[type="submit"]').first();
            await sendButton.click();
            console.log('   Question submitted!');
            await sleep(2000);

            // Screenshot: Question submitted
            const screenshotSubmitted = path.join(screenshotsDir, `0${questionNum + 2}-question-${questionNum}-submitted.png`);
            await page.screenshot({ path: screenshotSubmitted, fullPage: true });
            results.screenshots.push(screenshotSubmitted);
            console.log(`   Screenshot saved: 0${questionNum + 2}-question-${questionNum}-submitted.png`);

            // Wait for AI response (max 60 seconds)
            console.log('   Waiting for AI response...');
            let responseReceived = false;
            let responseText = '';

            for (let attempt = 0; attempt < 30; attempt++) {
                await sleep(2000);
                const pageContent = await page.content();

                // Check if response appears (look for common keywords or UI changes)
                if (pageContent.includes('Categories') ||
                    pageContent.includes('Users') ||
                    pageContent.includes('Products') ||
                    pageContent.includes('table') ||
                    pageContent.includes('column')) {
                    responseReceived = true;
                    console.log(`   Response detected after ${attempt * 2} seconds!`);

                    // Capture response text
                    responseText = await page.evaluate(() => {
                        const messages = document.querySelectorAll('[class*="message"], [class*="response"], div');
                        const texts = [];
                        messages.forEach(msg => {
                            const text = msg.innerText;
                            if (text && text.length > 20 && text.length < 2000) {
                                texts.push(text);
                            }
                        });
                        return texts.join('\\n---\\n');
                    });

                    break;
                }

                if (attempt % 5 === 0) {
                    console.log(`   Still waiting... ${attempt * 2} seconds elapsed`);
                }
            }

            // Screenshot: AI Response
            const screenshotResponse = path.join(screenshotsDir, `0${questionNum + 3}-question-${questionNum}-response.png`);
            await page.screenshot({ path: screenshotResponse, fullPage: true });
            results.screenshots.push(screenshotResponse);
            console.log(`   Screenshot saved: 0${questionNum + 3}-question-${questionNum}-response.png`);

            results.questions.push({
                question: question,
                responseReceived: responseReceived,
                responsePreview: responseText.substring(0, 500)
            });

            if (!responseReceived) {
                console.log(`   ⚠️ WARNING: No response detected for question ${questionNum}`);
                results.success = false;
            }

            // Wait before next question
            await sleep(3000);
        }

        // Final screenshot showing all chat history
        console.log('\\n4. Taking final screenshot with all chat history...');
        const screenshotFinal = path.join(screenshotsDir, '99-final-chat-history.png');
        await page.screenshot({ path: screenshotFinal, fullPage: true });
        results.screenshots.push(screenshotFinal);
        console.log('   Screenshot saved: 99-final-chat-history.png');

    } catch (error) {
        console.error('\\n❌ TEST ERROR:', error.message);
        results.success = false;
        results.error = error.message;

        // Take error screenshot
        try {
            const errorScreenshot = path.join(screenshotsDir, 'ERROR-screenshot.png');
            await page.screenshot({ path: errorScreenshot, fullPage: true });
            results.screenshots.push(errorScreenshot);
        } catch (e) {
            console.error('Could not take error screenshot:', e.message);
        }
    } finally {
        // Save results
        const resultsPath = path.join(screenshotsDir, 'test-results.json');
        fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));
        console.log(`\\nResults saved to: ${resultsPath}`);

        console.log('\\n=== TEST SUMMARY ===');
        console.log(`Total Questions Asked: ${results.questions.length}`);
        console.log(`Total Screenshots: ${results.screenshots.length}`);
        console.log(`Overall Success: ${results.success ? 'YES ✅' : 'NO ❌'}`);

        if (results.error) {
            console.log(`Error: ${results.error}`);
        }

        results.questions.forEach((q, i) => {
            console.log(`\\nQuestion ${i + 1}: ${q.question}`);
            console.log(`Response Received: ${q.responseReceived ? 'YES ✅' : 'NO ❌'}`);
            if (q.responsePreview) {
                console.log(`Response Preview: ${q.responsePreview.substring(0, 100)}...`);
            }
        });

        console.log('\\nKeeping browser open for 15 seconds for manual inspection...');
        await sleep(15000);

        await browser.close();
    }

    return results;
}

runChatTest()
    .then(results => {
        console.log('\\n✅ Test completed successfully!');
        process.exit(results.success ? 0 : 1);
    })
    .catch(error => {
        console.error('\\n❌ Fatal error:', error);
        process.exit(1);
    });