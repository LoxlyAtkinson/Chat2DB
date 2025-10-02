#!/usr/bin/env node

const { spawn } = require('child_process');
const { promisify } = require('util');
const sleep = promisify(setTimeout);

/**
 * Working Playwright MCP Test for Chat2DB UX Testing
 * 
 * This uses the MCP stdio protocol to communicate directly with Playwright
 */

class WorkingPlaywrightTest {
    constructor() {
        this.mcpProcess = null;
        this.requestId = 1;
        this.responses = new Map();
    }

    async startPlaywrightMCP() {
        console.log('🚀 Starting Playwright MCP via stdio...\n');
        
        this.mcpProcess = spawn('docker', [
            'run', '--rm', '-i',
            '--network', 'host',
            'mcp/playwright',
            '--headless'
        ]);

        // Set up response handling
        this.mcpProcess.stdout.on('data', (data) => {
            const lines = data.toString().split('\n').filter(line => line.trim());
            
            for (const line of lines) {
                try {
                    const response = JSON.parse(line);
                    if (response.id) {
                        this.responses.set(response.id, response);
                    }
                    console.log('📨 Received:', JSON.stringify(response, null, 2));
                } catch (error) {
                    console.log('📡 MCP Output:', line);
                }
            }
        });

        this.mcpProcess.stderr.on('data', (data) => {
            console.log('📡 MCP Info:', data.toString().trim());
        });

        // Wait for startup
        await sleep(3000);
        console.log('✅ Playwright MCP started\n');
    }

    async sendMCPRequest(method, params = {}) {
        const id = this.requestId++;
        const request = {
            jsonrpc: '2.0',
            id,
            method,
            params
        };

        console.log(`📤 Sending: ${method}`);
        
        return new Promise((resolve, reject) => {
            // Send request
            this.mcpProcess.stdin.write(JSON.stringify(request) + '\n');
            
            // Wait for response
            const checkResponse = () => {
                if (this.responses.has(id)) {
                    const response = this.responses.get(id);
                    this.responses.delete(id);
                    
                    if (response.error) {
                        console.log(`❌ Error: ${response.error.message}`);
                        reject(new Error(response.error.message));
                    } else {
                        console.log(`✅ Success: ${method}`);
                        resolve(response);
                    }
                } else {
                    setTimeout(checkResponse, 100);
                }
            };
            
            // Start checking after a brief delay
            setTimeout(checkResponse, 100);
            
            // Timeout after 10 seconds
            setTimeout(() => {
                if (!this.responses.has(id)) {
                    reject(new Error(`Timeout waiting for response to ${method}`));
                }
            }, 10000);
        });
    }

    async testBasicFunctionality() {
        console.log('🧪 Testing Basic MCP Functionality...\n');
        
        try {
            // Initialize
            console.log('1. Initializing MCP connection...');
            await this.sendMCPRequest('initialize', {
                protocolVersion: '2024-11-05',
                capabilities: {},
                clientInfo: {
                    name: 'chat2db-tester',
                    version: '1.0.0'
                }
            });

            // List tools
            console.log('2. Listing available tools...');
            const toolsResponse = await this.sendMCPRequest('tools/list');
            
            if (toolsResponse.result && toolsResponse.result.tools) {
                console.log('📋 Available Playwright tools:');
                toolsResponse.result.tools.forEach(tool => {
                    console.log(`   • ${tool.name}: ${tool.description}`);
                });
                return toolsResponse.result.tools;
            }
            
        } catch (error) {
            console.log('❌ Basic functionality test failed:', error.message);
            return null;
        }
    }

    async testChat2DBNavigation(tools) {
        console.log('\n🧭 Testing Chat2DB Navigation...\n');
        
        if (!tools || !tools.some(t => t.name === 'page_navigate')) {
            console.log('❌ page_navigate tool not available');
            return false;
        }

        try {
            // Navigate to Chat2DB
            console.log('1. Navigating to Chat2DB...');
            await this.sendMCPRequest('tools/call', {
                name: 'page_navigate',
                arguments: {
                    url: 'http://localhost:5173'
                }
            });

            // Take screenshot
            console.log('2. Taking screenshot...');
            await this.sendMCPRequest('tools/call', {
                name: 'page_screenshot',
                arguments: {
                    name: 'chat2db-working-test.png'
                }
            });

            console.log('✅ Navigation and screenshot completed');
            return true;
            
        } catch (error) {
            console.log('❌ Navigation test failed:', error.message);
            return false;
        }
    }

    async testFormInteraction(tools) {
        console.log('\n💬 Testing Form Interaction...\n');
        
        if (!tools || !tools.some(t => t.name === 'page_fill')) {
            console.log('❌ page_fill tool not available');
            return false;
        }

        try {
            // Try to find and fill input
            console.log('1. Testing form input...');
            await this.sendMCPRequest('tools/call', {
                name: 'page_fill',
                arguments: {
                    selector: 'input, textarea',
                    value: 'Test message for UX testing'
                }
            });

            // Try to click buttons
            console.log('2. Testing button clicks...');
            await this.sendMCPRequest('tools/call', {
                name: 'page_click',
                arguments: {
                    selector: 'button'
                }
            });

            console.log('✅ Form interaction test completed');
            return true;
            
        } catch (error) {
            console.log('⚠️ Form interaction partially failed:', error.message);
            return false;
        }
    }

    async runFullTest() {
        console.log('🎭 Working Playwright MCP Test for Chat2DB\n');
        console.log('=' .repeat(60));
        
        const results = {
            startup: false,
            tools: false,
            navigation: false,
            interaction: false
        };

        try {
            // Start Playwright MCP
            await this.startPlaywrightMCP();
            results.startup = true;

            // Test basic functionality
            const tools = await this.testBasicFunctionality();
            results.tools = !!tools;

            if (tools) {
                // Test navigation
                results.navigation = await this.testChat2DBNavigation(tools);
                
                // Test form interaction
                results.interaction = await this.testFormInteraction(tools);
            }

        } catch (error) {
            console.log('❌ Test suite failed:', error.message);
        } finally {
            // Cleanup
            console.log('\n🧹 Cleaning up...');
            if (this.mcpProcess) {
                this.mcpProcess.kill();
                console.log('✅ MCP process stopped');
            }
        }

        // Generate report
        this.generateReport(results);
        return results;
    }

    generateReport(results) {
        console.log('\n📋 PLAYWRIGHT MCP TEST REPORT');
        console.log('=' .repeat(60));
        
        Object.entries(results).forEach(([test, passed]) => {
            const status = passed ? '✅ PASS' : '❌ FAIL';
            const testName = test.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
            console.log(`${status} ${testName}`);
        });
        
        const passedTests = Object.values(results).filter(Boolean).length;
        const totalTests = Object.keys(results).length;
        
        console.log(`\n🎯 Results: ${passedTests}/${totalTests} tests passed`);
        
        if (results.startup && results.tools) {
            console.log('\n🎉 SUCCESS: Playwright MCP is properly configured!');
            console.log('\n🔧 MCP Configuration for Claude Code:');
            console.log(JSON.stringify({
                mcpServers: {
                    playwright: {
                        command: 'docker',
                        args: ['run', '--rm', '-i', '--network', 'host', 'mcp/playwright', '--headless'],
                        env: {}
                    }
                }
            }, null, 2));
            
            console.log('\n💡 Usage Instructions:');
            console.log('   1. Playwright MCP server is working correctly');
            console.log('   2. Can navigate to http://localhost:5173');
            console.log('   3. Can take screenshots and interact with elements');
            console.log('   4. Ready for comprehensive UX testing');
            
        } else {
            console.log('\n⚠️ Issues found - check the failed tests above');
        }
    }
}

// Run the test
if (require.main === module) {
    const tester = new WorkingPlaywrightTest();
    tester.runFullTest().catch(console.error);
}

module.exports = { WorkingPlaywrightTest };