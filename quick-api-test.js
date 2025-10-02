const { chromium } = require('playwright');

async function quickApiTest() {
  console.log('⚡ QUICK API DIRECT TEST');
  console.log('========================');

  const browser = await chromium.launch({ headless: false, slowMo: 200 });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:5176');
    await page.waitForTimeout(2000);

    console.log('🧪 Testing all API endpoints directly...');

    const results = await page.evaluate(async () => {
      const endpoints = [
        '/api/health',
        '/api/health/database', 
        '/api/health/ollama',
        '/api/database/info',
        '/api/Settings/ai-providers'
      ];

      const results = {};
      
      for (const endpoint of endpoints) {
        try {
          const response = await fetch(endpoint);
          const data = await response.json();
          results[endpoint] = {
            status: response.status,
            ok: response.ok,
            data: data
          };
        } catch (error) {
          results[endpoint] = {
            error: error.message
          };
        }
      }
      
      return results;
    });

    Object.entries(results).forEach(([endpoint, result]) => {
      console.log(`\n📡 ${endpoint}:`);
      if (result.ok) {
        console.log(`   ✅ Status: ${result.status}`);
        if (result.data.status) {
          console.log(`   📊 Health: ${result.data.status}`);
        }
        if (result.data.database) {
          console.log(`   🗃️ Database: ${result.data.database}`);
        }
        if (result.data.baseUrl) {
          console.log(`   🌐 Ollama URL: ${result.data.baseUrl}`);
        }
        if (result.data.error) {
          console.log(`   ⚠️ Issue: ${result.data.error}`);
        }
      } else {
        console.log(`   ❌ Status: ${result.status || 'Failed'}`);
        console.log(`   Error: ${result.error || 'Unknown error'}`);
      }
    });

    // Test chat input detection
    console.log('\n📝 CHAT INTERFACE ANALYSIS:');
    await page.goto('http://localhost:5176/chat');
    await page.waitForTimeout(2000);

    const chatAnalysis = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input, textarea'));
      const chatInputs = inputs.filter(input => 
        input.placeholder && 
        input.placeholder.toLowerCase().includes('ask')
      );
      
      const buttons = Array.from(document.querySelectorAll('button'));
      const sendButtons = buttons.filter(btn => 
        btn.textContent && (
          btn.textContent.toLowerCase().includes('send') ||
          btn.type === 'submit'
        )
      );

      return {
        totalInputs: inputs.length,
        chatInputs: chatInputs.map(inp => ({
          placeholder: inp.placeholder,
          disabled: inp.disabled,
          type: inp.type
        })),
        totalButtons: buttons.length,
        sendButtons: sendButtons.map(btn => ({
          text: btn.textContent,
          disabled: btn.disabled,
          type: btn.type
        }))
      };
    });

    console.log(`   Total inputs found: ${chatAnalysis.totalInputs}`);
    console.log(`   Chat inputs found: ${chatAnalysis.chatInputs.length}`);
    chatAnalysis.chatInputs.forEach((inp, i) => {
      console.log(`     ${i + 1}. "${inp.placeholder}" (${inp.disabled ? 'disabled' : 'enabled'})`);
    });
    
    console.log(`   Send buttons found: ${chatAnalysis.sendButtons.length}`);
    chatAnalysis.sendButtons.forEach((btn, i) => {
      console.log(`     ${i + 1}. "${btn.text}" (${btn.disabled ? 'disabled' : 'enabled'})`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await browser.close();
  }
}

quickApiTest();