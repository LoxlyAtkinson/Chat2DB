#!/usr/bin/env node

/**
 * Simplified Environment Check
 * Basic environment verification without Chrome DevTools MCP dependency
 */

const { spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');

class SimplifiedEnvironmentCheck {
    constructor() {
        this.results = {
            passed: 0,
            failed: 0,
            warnings: 0,
            details: []
        };
    }

    async runCheck() {
        console.log('🔍 [Environment] Starting simplified environment check...');

        try {
            // Check Sequential Thinking MCP
            await this.checkSequentialThinking();
            
            // Check .NET Core
            await this.checkDotNet();
            
            // Check Node.js
            await this.checkNode();
            
            // Check Playwright MCP
            await this.checkPlaywrightMCP();
            
            // Check project structure
            await this.checkProjectStructure();
            
            // Generate report
            const report = this.generateReport();
            console.log('\n📊 ENVIRONMENT CHECK SUMMARY:');
            console.log(`✅ Passed: ${report.summary.passed}`);
            console.log(`❌ Failed: ${report.summary.failed}`);
            console.log(`⚠️ Warnings: ${report.summary.warnings}`);
            console.log(`📈 Success Rate: ${(report.summary.successRate * 100).toFixed(1)}%`);
            
            return report;

        } catch (error) {
            console.error(`❌ [Environment] Check failed: ${error.message}`);
            throw error;
        }
    }

    async checkSequentialThinking() {
        console.log('🧠 [Environment] Checking Sequential Thinking MCP...');
        
        try {
            const result = await this.runCommand('docker', ['run', '--rm', '-i', 'vonwig/mcp-sequential-thinking'], '', 5000);
            
            this.addResult('sequential_thinking_mcp', {
                status: 'pass',
                message: 'Sequential Thinking MCP accessible via Docker'
            });
            
            console.log('✅ [Environment] Sequential Thinking MCP available');
            
        } catch (error) {
            this.addResult('sequential_thinking_mcp', {
                status: 'fail',
                error: error.message,
                message: 'Sequential Thinking MCP not accessible'
            });
        }
    }

    async checkDotNet() {
        console.log('🔧 [Environment] Checking .NET Core...');
        
        try {
            const version = await this.runCommand('dotnet', ['--version']);
            
            this.addResult('dotnet', {
                status: 'pass',
                version: version.trim(),
                message: `.NET Core ${version.trim()} available`
            });
            
            console.log(`✅ [Environment] .NET Core ${version.trim()}`);
            
        } catch (error) {
            this.addResult('dotnet', {
                status: 'fail',
                error: error.message,
                message: '.NET Core not available'
            });
        }
    }

    async checkNode() {
        console.log('📦 [Environment] Checking Node.js...');
        
        try {
            const version = await this.runCommand('node', ['--version']);
            
            this.addResult('nodejs', {
                status: 'pass',
                version: version.trim(),
                message: `Node.js ${version.trim()} available`
            });
            
            console.log(`✅ [Environment] Node.js ${version.trim()}`);
            
        } catch (error) {
            this.addResult('nodejs', {
                status: 'fail',
                error: error.message,
                message: 'Node.js not available'
            });
        }
    }

    async checkPlaywrightMCP() {
        console.log('🎭 [Environment] Checking Playwright MCP...');
        
        try {
            const help = await this.runCommand('npx', ['@playwright/mcp', '--help'], '', 10000);
            
            this.addResult('playwright_mcp', {
                status: 'pass',
                message: 'Playwright MCP available'
            });
            
            console.log('✅ [Environment] Playwright MCP available');
            
        } catch (error) {
            this.addResult('playwright_mcp', {
                status: 'warning',
                error: error.message,
                message: 'Playwright MCP not available'
            });
        }
    }

    async checkProjectStructure() {
        console.log('📁 [Environment] Checking project structure...');
        
        const requiredPaths = [
            '../src/DatabaseChatApp.Api/DatabaseChatApp.Api.csproj',
            '../src/DatabaseChatApp.Web/package.json',
            './mcp-testing-framework',
            './system-startup',
            './user-journeys',
            './integration'
        ];

        let foundPaths = 0;
        
        for (const relativePath of requiredPaths) {
            try {
                const fullPath = path.resolve(__dirname, relativePath);
                await fs.access(fullPath);
                foundPaths++;
                console.log(`✅ [Environment] Found: ${relativePath}`);
            } catch (error) {
                console.log(`⚠️ [Environment] Missing: ${relativePath}`);
            }
        }

        this.addResult('project_structure', {
            status: foundPaths >= 4 ? 'pass' : 'warning',
            foundPaths: foundPaths,
            totalPaths: requiredPaths.length,
            message: `Project structure: ${foundPaths}/${requiredPaths.length} required paths found`
        });
    }

    async runCommand(command, args, input = '', timeout = 5000) {
        return new Promise((resolve, reject) => {
            const process = spawn(command, args, { shell: true });
            let output = '';
            let errorOutput = '';

            if (input) {
                process.stdin.write(input);
                process.stdin.end();
            }

            process.stdout.on('data', (data) => {
                output += data.toString();
            });

            process.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });

            process.on('close', (code) => {
                if (code === 0) {
                    resolve(output);
                } else {
                    reject(new Error(`Command failed with code ${code}: ${errorOutput}`));
                }
            });

            process.on('error', (error) => {
                reject(error);
            });

            // Timeout handling
            setTimeout(() => {
                process.kill('SIGTERM');
                reject(new Error(`Command timeout after ${timeout}ms`));
            }, timeout);
        });
    }

    addResult(category, result) {
        this.results.details.push({
            category,
            ...result,
            timestamp: new Date().toISOString()
        });
        
        switch (result.status) {
            case 'pass':
                this.results.passed++;
                break;
            case 'fail':
                this.results.failed++;
                break;
            case 'warning':
                this.results.warnings++;
                break;
        }
    }

    generateReport() {
        return {
            summary: {
                total: this.results.details.length,
                passed: this.results.passed,
                failed: this.results.failed,
                warnings: this.results.warnings,
                successRate: this.results.passed / this.results.details.length
            },
            details: this.results.details,
            timestamp: new Date().toISOString()
        };
    }
}

// Run if called directly
if (require.main === module) {
    async function runEnvironmentCheck() {
        try {
            const check = new SimplifiedEnvironmentCheck();
            const report = await check.runCheck();
            
            if (report.summary.failed > 0) {
                console.log('\n🔧 CRITICAL ISSUES:');
                report.details
                    .filter(d => d.status === 'fail')
                    .forEach(d => console.log(`   ❌ ${d.category}: ${d.message}`));
            }
            
            console.log('\n✅ Environment check completed!');
            process.exit(report.summary.failed > 0 ? 1 : 0);
            
        } catch (error) {
            console.error('❌ Environment check failed:', error.message);
            process.exit(1);
        }
    }
    
    runEnvironmentCheck();
}

module.exports = { SimplifiedEnvironmentCheck };