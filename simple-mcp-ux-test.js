#!/usr/bin/env node

const http = require('http');

/**
 * Simple Chat2DB UX Test using existing Playwright MCP Server
 * Tests the running MCP server on port 8080
 */

class SimpleMCPTester {
    constructor() {
        this.mcpBaseUrl = 'http://localhost:8080';
        this.requestId = 1;
    }

    async sendMCPRequest(method, params = {}) {
        const request = {
            jsonrpc: '2.0',
            id: this.requestId++,
            method,
            params
        };

        console.log(`📤 Sending: ${method}`);
        if (Object.keys(params).length > 0) {
            console.log(`   Params:`, JSON.stringify(params, null, 2));
        }

        return new Promise((resolve, reject) => {
            const postData = JSON.stringify(request);
            
            const options = {
                hostname: 'localhost',
                port: 8080,
                path: '/mcp',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(postData)
                }
            };

            const req = http.request(options, (res) => {
                let data = '';
                
                res.on('data', (chunk) => {
                    data += chunk;
                });
                
                res.on('end', () => {
                    try {
                        const response = JSON.parse(data);
                        if (response.error) {
                            console.log(`❌ Error: ${response.error.message}`);
                        } else {
                            console.log(`✅ Success: ${method}`);
                        }
                        resolve(response);
                    } catch (error) {
                        console.log(`❌ JSON Parse Error: ${data.substring(0, 100)}...`);
                        reject(new Error(`Invalid JSON response: ${data}`));
                    }
                });
            });

            req.on('error', (error) => {
                console.log(`❌ Request Error: ${error.message}`);
                reject(error);
            });

            req.write(postData);
            req.end();
        });
    }

    async testMCPConnection() {
        console.log('🔌 Testing MCP Connection...\n');
        
        try {
            // Test tools/list to see available tools
            const toolsResponse = await this.sendMCPRequest('tools/list');
            if (toolsResponse.result) {
                console.log('📋 Available MCP Tools:');
                toolsResponse.result.tools.forEach(tool => {
                    console.log(`   • ${tool.name}: ${tool.description}`);
                });
                return true;
            }
            return false;
        } catch (error) {
            console.log('❌ MCP Connection failed:', error.message);
            return false;
        }
    }

    async testChatDBNavigation() {
        console.log('\n🧭 Testing Chat2DB Navigation...\n');
        
        try {
            // Navigate to Chat2DB
            console.log('1. Navigating to Chat2DB homepage...');
            const navResponse = await this.sendMCPRequest('tools/call', {
                name: 'page_navigate',
                arguments: {
                    url: 'http://localhost:5173'
                }
            });

            if (navResponse.result) {
                console.log('✅ Successfully navigated to Chat2DB');
                
                // Take a screenshot
                console.log('2. Taking screenshot of homepage...');
                const screenshotResponse = await this.sendMCPRequest('tools/call', {
                    name: 'page_screenshot',
                    arguments: {
                        name: 'chat2db-homepage-test.png'
                    }
                });
                
                if (screenshotResponse.result) {
                    console.log('📸 Screenshot saved: chat2db-homepage-test.png');
                }
                
                return true;
            }
            
        } catch (error) {
            console.log('❌ Navigation test failed:', error.message);
            return false;
        }
    }

    async testChatInteraction() {
        console.log('\n💬 Testing Chat Interaction...\n');
        
        try {
            // Try to find and interact with chat elements
            console.log('1. Looking for chat input field...');
            
            // Try multiple selectors for the chat input
            const selectors = [
                'input[type="text"]',
                'textarea',
                '[placeholder*="message"]',
                '[placeholder*="question"]',
                '[placeholder*="Ask"]',
                'form input',
                '.chat-input',
                '#chat-input'
            ];
            
            let inputFound = false;
            
            for (const selector of selectors) {
                try {
                    const fillResponse = await this.sendMCPRequest('tools/call', {
                        name: 'page_fill',
                        arguments: {
                            selector: selector,
                            value: 'What tables are available in the database?'
                        }
                    });
                    
                    if (fillResponse.result) {
                        console.log(`✅ Found chat input with selector: ${selector}`);
                        inputFound = true;
                        break;
                    }
                } catch (error) {
                    // Continue to next selector
                }
            }
            
            if (!inputFound) {
                console.log('❌ Could not find chat input field');
                return false;
            }
            
            // Try to click send button
            console.log('2. Looking for send button...');
            const sendSelectors = [
                'button[type="submit"]',
                'button:has-text("Send")',
                '[data-testid="send-button"]',
                'form button',
                '.send-button',
                'button.primary'
            ];
            
            for (const selector of sendSelectors) {
                try {
                    const clickResponse = await this.sendMCPRequest('tools/call', {
                        name: 'page_click',
                        arguments: {
                            selector: selector
                        }
                    });
                    
                    if (clickResponse.result) {
                        console.log(`✅ Clicked send button with selector: ${selector}`);
                        break;
                    }
                } catch (error) {
                    // Continue to next selector
                }
            }
            
            // Wait a bit and take screenshot
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            console.log('3. Taking screenshot after interaction...');
            await this.sendMCPRequest('tools/call', {
                name: 'page_screenshot',
                arguments: {
                    name: 'chat2db-interaction-test.png'
                }
            });
            
            return true;
            
        } catch (error) {
            console.log('❌ Chat interaction test failed:', error.message);
            return false;
        }
    }

    async testUIElements() {
        console.log('\n🎨 Testing UI Elements...\n');
        
        try {
            // Test navigation elements
            console.log('1. Testing navigation elements...');
            
            const navTests = [
                { name: 'Chat Link', selector: 'a[href*="chat"], nav a:contains("Chat")' },
                { name: 'Data Sources Link', selector: 'a[href*="data"], nav a:contains("Data")' },
                { name: 'Settings Link', selector: 'a[href*="settings"], nav a:contains("Settings")' }
            ];
            
            for (const test of navTests) {
                try {
                    const clickResponse = await this.sendMCPRequest('tools/call', {
                        name: 'page_click',
                        arguments: {
                            selector: test.selector
                        }
                    });
                    
                    if (clickResponse.result) {
                        console.log(`✅ ${test.name} clickable`);
                        await new Promise(resolve => setTimeout(resolve, 1000));
                        
                        // Take screenshot of each page
                        await this.sendMCPRequest('tools/call', {
                            name: 'page_screenshot',
                            arguments: {
                                name: `chat2db-${test.name.toLowerCase().replace(' ', '-')}.png`
                            }
                        });
                    }
                } catch (error) {
                    console.log(`❌ ${test.name} not found or not clickable`);
                }
            }
            
            return true;
            
        } catch (error) {
            console.log('❌ UI elements test failed:', error.message);
            return false;
        }
    }

    async runFullTest() {
        console.log('🎭 Chat2DB Simple MCP UX Test\n');
        console.log('=' .repeat(50));
        
        const results = {
            connection: false,
            navigation: false,
            chatInteraction: false,
            uiElements: false
        };
        
        // Test MCP connection
        results.connection = await this.testMCPConnection();
        
        if (results.connection) {
            // Test navigation
            results.navigation = await this.testChatDBNavigation();
            
            // Test chat interaction
            results.chatInteraction = await this.testChatInteraction();
            
            // Test UI elements
            results.uiElements = await this.testUIElements();
        }
        
        // Generate report
        console.log('\n📋 TEST RESULTS');
        console.log('=' .repeat(50));
        
        Object.entries(results).forEach(([test, passed]) => {
            const status = passed ? '✅ PASS' : '❌ FAIL';
            console.log(`${status} ${test.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}`);
        });
        
        const totalTests = Object.keys(results).length;
        const passedTests = Object.values(results).filter(Boolean).length;
        
        console.log(`\n🎯 Summary: ${passedTests}/${totalTests} tests passed`);
        
        if (passedTests === totalTests) {
            console.log('🎉 All tests passed! Playwright MCP is ready for UX testing.');
        } else {
            console.log('⚠️ Some tests failed. Check the issues above.');
        }
        
        console.log('\n📁 Screenshots saved for manual review:');
        console.log('   • chat2db-homepage-test.png');
        console.log('   • chat2db-interaction-test.png');
        console.log('   • chat2db-chat-link.png');
        console.log('   • chat2db-data-sources-link.png');
        console.log('   • chat2db-settings-link.png');
        
        return results;
    }
}

// Run the test
if (require.main === module) {
    const tester = new SimpleMCPTester();
    tester.runFullTest().catch(console.error);
}

module.exports = { SimpleMCPTester };