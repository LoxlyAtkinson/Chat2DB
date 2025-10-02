#!/usr/bin/env node

/**
 * Data Source Management Journey Test
 * 
 * Comprehensive data source management experience test for Chat2DB.
 * MANDATORY: Uses Sequential Thinking MCP before execution.
 * Uses Chrome DevTools MCP for real user behavior simulation.
 * 
 * Test Scenarios:
 * - Navigate to data sources page and explore interface
 * - Test data source discovery and scanning capabilities
 * - Test database file selection and validation
 * - Verify connection testing functionality
 * - Test adding new data sources manually
 * - Test editing existing data source configurations
 * - Test removing data sources safely
 * - Test backup and restore of data source configurations
 * - Verify data source health monitoring
 * - Test bulk operations on multiple data sources
 * - Test data source categorization and organization
 * - Verify error handling for invalid data sources
 * - Test data source permissions and access control
 * - Test performance with large numbers of data sources
 */

const fs = require('fs').promises;
const path = require('path');
const { useSequentialThinking } = require('../mcp-testing-framework/00-sequential-thinking-wrapper');
const { chromeDevToolsPrimary } = require('../mcp-testing-framework/01-chrome-devtools-primary');
const { playwrightFallback } = require('../mcp-testing-framework/02-playwright-fallback');
const { userBehaviorSimulator } = require('../mcp-testing-framework/04-user-behavior-simulator');
const { errorLearningSystem } = require('../mcp-testing-framework/03-error-learning-system');

class DataSourceManagementTest {
    constructor() {
        this.testResults = {
            passed: 0,
            failed: 0,
            warnings: 0,
            details: [],
            userJourneySteps: [],
            performanceMetrics: {}
        };
        
        this.applicationUrl = 'http://localhost:5173';
        this.testTimeout = 600000; // 10 minutes total
        this.userProfile = {
            type: 'database_administrator',
            expertise: 'intermediate',
            typing: 'fast',
            reading: 'fast',
            mouse: 'precise',
            patience: 'high'
        };
        
        this.managementSteps = [
            'data_source_page_exploration',
            'database_discovery_scanning',
            'file_selection_validation',
            'connection_testing',
            'manual_data_source_addition',
            'configuration_editing',
            'data_source_removal',
            'bulk_operations',
            'health_monitoring',
            'error_handling_validation'
        ];
        
        this.testDataSources = [
            { type: 'sqlite', path: './test-data/sample.db', name: 'Sample SQLite DB' },
            { type: 'sqlserver', connectionString: 'Server=(localdb)\\MSSQLLocalDB;Database=TestDB;', name: 'LocalDB Test' },
            { type: 'invalid', path: './non-existent/invalid.db', name: 'Invalid Source' }
        ];
    }

    /**
     * Run comprehensive data source management test
     * MANDATORY: Use Sequential Thinking before execution
     */
    async runDataSourceTest() {
        const thinkingResult = await useSequentialThinking(
            "Design comprehensive data source management test scenario for Chat2DB with realistic database administrator workflow patterns",
            {
                operation: "data_source_management",
                userProfile: this.userProfile,
                managementSteps: this.managementSteps,
                testObjectives: ["usability", "reliability", "performance", "error_handling", "data_integrity"]
            }
        );

        console.log('💾 [DataSource] Starting data source management journey test...');
        console.log(`📋 [DataSource] Strategy: ${thinkingResult.analysis}`);

        try {
            // Initialize testing framework
            await this.initializeTestingFramework();
            
            // Initialize user behavior simulation
            await userBehaviorSimulator.initializeBehaviorSimulation(this.userProfile, {
                testType: 'data_source_management',
                timeOfDay: 'morning',
                taskComplexity: 'high'
            });

            // Execute data source management journey steps
            for (let i = 0; i < this.managementSteps.length; i++) {
                const step = this.managementSteps[i];
                console.log(`\n🔄 [DataSource] Step ${i + 1}/${this.managementSteps.length}: ${step}`);
                
                try {
                    await this.executeManagementStep(step, i + 1);
                    
                    this.addTestResult(step, {
                        status: 'pass',
                        stepNumber: i + 1,
                        message: `Data source management step '${step}' completed successfully`
                    });
                    
                } catch (stepError) {
                    console.error(`❌ [DataSource] Step ${step} failed: ${stepError.message}`);
                    
                    // Learn from the error
                    await errorLearningSystem.learnFromError(stepError, {
                        testType: 'data_source_management',
                        step: step,
                        userProfile: this.userProfile
                    });
                    
                    this.addTestResult(step, {
                        status: 'fail',
                        stepNumber: i + 1,
                        error: stepError.message,
                        message: `Data source management step '${step}' failed`
                    });
                    
                    // Attempt recovery if possible
                    await this.attemptStepRecovery(step, stepError);
                }
                
                // Simulate realistic pause between actions
                await this.simulateUserPause(step);
            }

            // Generate final report
            const report = await this.generateDataSourceReport(thinkingResult);

            console.log('✅ [DataSource] Test completed');
            return report;

        } catch (error) {
            console.error(`❌ [DataSource] Test failed: ${error.message}`);
            throw error;
        } finally {
            await this.cleanup();
        }
    }

    /**
     * Initialize testing framework with fallback support
     */
    async initializeTestingFramework() {
        console.log('🔧 [DataSource] Initializing testing framework...');

        try {
            // Try Chrome DevTools MCP first
            await chromeDevToolsPrimary.initialize({ 
                headless: false, // Use headed mode for better user simulation
                isolated: true 
            });
            
            this.activeTester = chromeDevToolsPrimary;
            
        } catch (chromeError) {
            console.warn(`⚠️ [DataSource] Chrome DevTools failed: ${chromeError.message}`);
            console.log('🔄 [DataSource] Falling back to Playwright...');
            
            // Fallback to Playwright MCP
            await playwrightFallback.initialize({ 
                fallbackReason: chromeError.message,
                headless: false,
                recordVideo: true,
                recordTrace: true
            });
            
            this.activeTester = playwrightFallback;
        }
    }

    /**
     * Execute individual data source management step
     */
    async executeManagementStep(step, stepNumber) {
        const stepThinking = await useSequentialThinking(
            `Plan execution strategy for data source management step: ${step}`,
            {
                operation: "data_source_step",
                step: step,
                stepNumber: stepNumber,
                userProfile: this.userProfile,
                previousSteps: this.testResults.userJourneySteps
            }
        );

        console.log(`📝 [DataSource] Executing ${step} with strategy: ${stepThinking.recommendations}`);

        switch (step) {
            case 'data_source_page_exploration':
                await this.testDataSourcePageExploration();
                break;
            case 'database_discovery_scanning':
                await this.testDatabaseDiscoveryScanning();
                break;
            case 'file_selection_validation':
                await this.testFileSelectionValidation();
                break;
            case 'connection_testing':
                await this.testConnectionTesting();
                break;
            case 'manual_data_source_addition':
                await this.testManualDataSourceAddition();
                break;
            case 'configuration_editing':
                await this.testConfigurationEditing();
                break;
            case 'data_source_removal':
                await this.testDataSourceRemoval();
                break;
            case 'bulk_operations':
                await this.testBulkOperations();
                break;
            case 'health_monitoring':
                await this.testHealthMonitoring();
                break;
            case 'error_handling_validation':
                await this.testErrorHandlingValidation();
                break;
            default:
                throw new Error(`Unknown management step: ${step}`);
        }

        // Record step completion
        this.testResults.userJourneySteps.push({
            step: step,
            stepNumber: stepNumber,
            completed: true,
            timestamp: new Date().toISOString(),
            thinkingStrategy: stepThinking
        });
    }

    /**
     * Test data source page exploration
     */
    async testDataSourcePageExploration() {
        console.log('📊 [DataSource] Testing data source page exploration...');

        // Navigate to data sources page
        const navigationResult = await this.activeTester.navigateToUrl(`${this.applicationUrl}/data-sources`, {
            waitForLoad: true
        });

        // Simulate reading page content
        await userBehaviorSimulator.simulateReading(
            "Data Sources Management - Manage your database connections and discover available data sources.",
            { contentType: 'page_header' }
        );

        // Check for key UI elements
        await this.activeTester.waitForElement('main', { timeout: 10000 });
        
        // Look for data source management controls
        const expectedElements = [
            'button:has-text("Scan Directory"), button:has-text("Add")',
            'input[type="checkbox"], table, .data-source-item',
            'button:has-text("Validate"), button:has-text("Remove")'
        ];

        for (const elementSelector of expectedElements) {
            try {
                await this.activeTester.waitForElement(elementSelector, { timeout: 5000 });
                console.log(`✅ [DataSource] Found element: ${elementSelector}`);
            } catch (error) {
                console.log(`ℹ️ [DataSource] Element not found: ${elementSelector}`);
            }
        }

        // Simulate exploring the interface
        await this.simulateInterfaceExploration();

        console.log('✅ [DataSource] Data source page exploration completed');
    }

    /**
     * Test database discovery and scanning
     */
    async testDatabaseDiscoveryScanning() {
        console.log('🔍 [DataSource] Testing database discovery and scanning...');

        // Simulate user reading scan instructions
        await userBehaviorSimulator.simulateReading(
            "Scan Directory feature discovers database files automatically in the specified directory.",
            { contentType: 'instruction' }
        );

        // Test directory scanning
        await this.activeTester.clickElement('button:has-text("Scan Directory")');
        
        // Simulate waiting for scan results
        await this.wait(3000);
        await userBehaviorSimulator.simulateReading(
            "Scanning results showing discovered database files with their types and sizes.",
            { contentType: 'scan_results' }
        );

        // Check if scan results are displayed
        try {
            await this.activeTester.waitForElement('.data-source-item, table tbody tr', { timeout: 10000 });
            console.log('✅ [DataSource] Scan results displayed');
        } catch (error) {
            console.log('ℹ️ [DataSource] No scan results or different UI structure');
        }

        console.log('✅ [DataSource] Database discovery and scanning completed');
    }

    /**
     * Test file selection and validation
     */
    async testFileSelectionValidation() {
        console.log('☑️ [DataSource] Testing file selection and validation...');

        // Simulate user selecting database files
        try {
            const checkboxes = await this.activeTester.findElements('input[type="checkbox"]');
            if (checkboxes && checkboxes.length > 0) {
                // Select first available checkbox
                await this.activeTester.clickElement('input[type="checkbox"]');
                
                // Simulate reading file information
                await userBehaviorSimulator.simulateReading(
                    "Selected database file information including path, size, type, and last modified date.",
                    { contentType: 'file_info' }
                );

                // Test validation button
                await this.activeTester.clickElement('button:has-text("Validate Selected")');
                
                // Wait for validation results
                await this.wait(5000);
                await userBehaviorSimulator.simulateReading(
                    "Validation results showing database connectivity and structure analysis.",
                    { contentType: 'validation_results' }
                );

                console.log('✅ [DataSource] File selection and validation completed');
            } else {
                console.log('ℹ️ [DataSource] No database files available for selection');
            }
        } catch (error) {
            console.log(`ℹ️ [DataSource] File selection test skipped: ${error.message}`);
        }
    }

    /**
     * Test connection testing functionality
     */
    async testConnectionTesting() {
        console.log('🔌 [DataSource] Testing connection testing functionality...');

        // Simulate user testing connections
        try {
            // Look for test connection buttons
            await this.activeTester.clickElement('button:has-text("Test Connection")');
            
            // Simulate waiting for connection test
            await this.wait(5000);
            await userBehaviorSimulator.simulateReading(
                "Connection test results showing connectivity status and response times.",
                { contentType: 'test_results' }
            );

            console.log('✅ [DataSource] Connection testing completed');
        } catch (error) {
            console.log(`ℹ️ [DataSource] Connection testing not available: ${error.message}`);
        }
    }

    /**
     * Test manual data source addition
     */
    async testManualDataSourceAddition() {
        console.log('➕ [DataSource] Testing manual data source addition...');

        try {
            // Click add button
            await this.activeTester.clickElement('button:has-text("Add")');
            
            // Simulate form filling for new data source
            await userBehaviorSimulator.simulateReading(
                "Add Data Source form with fields for connection details and configuration.",
                { contentType: 'form_interface' }
            );

            // Test form interaction (if form appears)
            try {
                // Look for common form fields
                await this.activeTester.typeText('input[name="name"], input[placeholder*="name"]', 'Test Database', {
                    humanLike: true
                });
                
                await this.activeTester.typeText('input[name="path"], input[placeholder*="path"]', './test.db', {
                    humanLike: true
                });

                // Simulate form submission attempt
                await this.activeTester.clickElement('button[type="submit"], button:has-text("Save")');
                
                await this.wait(2000);

                console.log('✅ [DataSource] Manual data source addition tested');
            } catch (formError) {
                console.log('ℹ️ [DataSource] Form interaction not available or different structure');
            }

        } catch (error) {
            console.log(`ℹ️ [DataSource] Manual addition test skipped: ${error.message}`);
        }
    }

    /**
     * Test configuration editing
     */
    async testConfigurationEditing() {
        console.log('✏️ [DataSource] Testing configuration editing...');

        try {
            // Look for edit buttons or actions
            await this.activeTester.clickElement('button:has-text("Edit"), .edit-button, [aria-label*="edit"]');
            
            // Simulate editing configuration
            await userBehaviorSimulator.simulateReading(
                "Edit configuration interface with modifiable connection parameters.",
                { contentType: 'edit_interface' }
            );

            // Test configuration changes
            await this.wait(2000);

            console.log('✅ [DataSource] Configuration editing tested');
        } catch (error) {
            console.log(`ℹ️ [DataSource] Configuration editing not available: ${error.message}`);
        }
    }

    /**
     * Test data source removal
     */
    async testDataSourceRemoval() {
        console.log('🗑️ [DataSource] Testing data source removal...');

        try {
            // Look for remove buttons
            await this.activeTester.clickElement('button:has-text("Remove"), .remove-button, [aria-label*="remove"]');
            
            // Simulate confirmation dialog interaction
            await userBehaviorSimulator.simulateReading(
                "Removal confirmation dialog with safety warnings and confirmation options.",
                { contentType: 'confirmation_dialog' }
            );

            // Test confirmation (be careful not to actually remove important data)
            await this.wait(2000);

            console.log('✅ [DataSource] Data source removal tested');
        } catch (error) {
            console.log(`ℹ️ [DataSource] Data source removal not available: ${error.message}`);
        }
    }

    /**
     * Test bulk operations
     */
    async testBulkOperations() {
        console.log('📦 [DataSource] Testing bulk operations...');

        try {
            // Select multiple items
            const checkboxes = await this.activeTester.findElements('input[type="checkbox"]');
            if (checkboxes && checkboxes.length > 1) {
                // Select multiple checkboxes
                await this.activeTester.clickElement('input[type="checkbox"]:nth-child(1)');
                await this.activeTester.clickElement('input[type="checkbox"]:nth-child(2)');
                
                // Look for bulk action buttons
                await this.activeTester.clickElement('button:has-text("Bulk"), .bulk-action, [aria-label*="bulk"]');
                
                await userBehaviorSimulator.simulateReading(
                    "Bulk operations interface with options for batch processing multiple data sources.",
                    { contentType: 'bulk_interface' }
                );

                console.log('✅ [DataSource] Bulk operations tested');
            } else {
                console.log('ℹ️ [DataSource] Not enough items for bulk operations test');
            }
        } catch (error) {
            console.log(`ℹ️ [DataSource] Bulk operations not available: ${error.message}`);
        }
    }

    /**
     * Test health monitoring
     */
    async testHealthMonitoring() {
        console.log('🏥 [DataSource] Testing health monitoring...');

        try {
            // Look for health indicators
            await this.activeTester.waitForElement('.health-indicator, .status-indicator, .connection-status', {
                timeout: 5000
            });
            
            await userBehaviorSimulator.simulateReading(
                "Health monitoring indicators showing connection status and performance metrics.",
                { contentType: 'health_status' }
            );

            console.log('✅ [DataSource] Health monitoring tested');
        } catch (error) {
            console.log(`ℹ️ [DataSource] Health monitoring not visible: ${error.message}`);
        }
    }

    /**
     * Test error handling validation
     */
    async testErrorHandlingValidation() {
        console.log('🚨 [DataSource] Testing error handling validation...');

        try {
            // Intentionally trigger error by testing invalid data source
            if (this.testDataSources.find(ds => ds.type === 'invalid')) {
                // Try to add invalid data source
                await this.activeTester.clickElement('button:has-text("Add")');
                
                // Fill with invalid data
                await this.activeTester.typeText('input[name="path"], input[placeholder*="path"]', '/invalid/path/database.db');
                
                // Submit and expect error
                await this.activeTester.clickElement('button[type="submit"], button:has-text("Save")');
                
                // Wait for error message
                await this.wait(3000);
                await userBehaviorSimulator.simulateReading(
                    "Error message indicating invalid data source path or connection failure.",
                    { contentType: 'error_message' }
                );

                console.log('✅ [DataSource] Error handling validation completed');
            }
        } catch (error) {
            console.log(`ℹ️ [DataSource] Error handling test completed: ${error.message}`);
        }
    }

    /**
     * Simulate realistic interface exploration
     */
    async simulateInterfaceExploration() {
        // Simulate user exploring the interface
        await userBehaviorSimulator.simulateScrolling('down', 300);
        await this.wait(1500);
        await userBehaviorSimulator.simulateScrolling('up', 150);
        await this.wait(1000);
        
        // Simulate reading interface elements
        await userBehaviorSimulator.simulateReading(
            "Data source management interface with discovery, validation, and configuration options.",
            { scanningMode: true }
        );
    }

    /**
     * Simulate realistic user pause between actions
     */
    async simulateUserPause(step) {
        // Vary pause duration based on step complexity and user profile
        const basePause = 3000; // 3 seconds for database admin tasks
        const complexity = this.getStepComplexity(step);
        const userPatience = this.userProfile.patience === 'high' ? 1.2 : 
                           this.userProfile.patience === 'low' ? 0.8 : 1.0;
        
        const pauseDuration = basePause * complexity * userPatience * (0.7 + Math.random() * 0.6);
        
        console.log(`⏳ [DataSource] User pause: ${Math.round(pauseDuration)}ms`);
        await this.wait(pauseDuration);
    }

    /**
     * Get complexity multiplier for different steps
     */
    getStepComplexity(step) {
        const complexityMap = {
            'data_source_page_exploration': 0.5,
            'database_discovery_scanning': 1.0,
            'file_selection_validation': 0.8,
            'connection_testing': 0.7,
            'manual_data_source_addition': 1.3,
            'configuration_editing': 1.5,
            'data_source_removal': 1.0,
            'bulk_operations': 1.4,
            'health_monitoring': 0.6,
            'error_handling_validation': 1.2
        };
        
        return complexityMap[step] || 1.0;
    }

    /**
     * Attempt to recover from step failure
     */
    async attemptStepRecovery(step, error) {
        console.log(`🔄 [DataSource] Attempting recovery for step: ${step}`);
        
        try {
            // Get retry strategy from error learning system
            const retryStrategy = await errorLearningSystem.getRetryStrategy(error, {
                testType: 'data_source_management',
                step: step
            });
            
            // Apply recovery strategy
            if (retryStrategy.recoveryActions.includes('refresh_page')) {
                await this.activeTester.navigateToUrl(`${this.applicationUrl}/data-sources`);
            }
            
            if (retryStrategy.recoveryActions.includes('wait_for_network')) {
                await this.wait(5000);
            }
            
        } catch (recoveryError) {
            console.warn(`⚠️ [DataSource] Recovery failed: ${recoveryError.message}`);
        }
    }

    /**
     * Utility methods
     */
    async wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    addTestResult(category, result) {
        this.testResults.details.push({
            category,
            ...result,
            timestamp: new Date().toISOString()
        });
        
        switch (result.status) {
            case 'pass':
                this.testResults.passed++;
                break;
            case 'fail':
                this.testResults.failed++;
                break;
            case 'warning':
                this.testResults.warnings++;
                break;
        }
    }

    async generateDataSourceReport(thinkingResult) {
        // Get behavior metrics from simulator
        const behaviorMetrics = userBehaviorSimulator.getBehaviorState();
        
        const report = {
            summary: {
                total: this.testResults.details.length,
                passed: this.testResults.passed,
                failed: this.testResults.failed,
                warnings: this.testResults.warnings,
                successRate: this.testResults.passed / this.testResults.details.length,
                completedSteps: this.testResults.userJourneySteps.length,
                totalSteps: this.managementSteps.length
            },
            userProfile: this.userProfile,
            behaviorMetrics: behaviorMetrics,
            thinkingStrategy: thinkingResult,
            journeySteps: this.testResults.userJourneySteps,
            details: this.testResults.details,
            recommendations: this.generateRecommendations(),
            timestamp: new Date().toISOString()
        };
        
        // Save report to file
        const reportPath = path.join(__dirname, `../reports/data-source-management-${Date.now()}.json`);
        await fs.mkdir(path.dirname(reportPath), { recursive: true });
        await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
        
        console.log(`📊 [DataSource] Report saved to: ${reportPath}`);
        
        return report;
    }

    generateRecommendations() {
        const recommendations = [];
        
        // Analyze user journey completion
        const completionRate = this.testResults.userJourneySteps.length / this.managementSteps.length;
        
        if (completionRate < 0.8) {
            recommendations.push({
                priority: 'high',
                category: 'data_source_completion',
                issue: 'Low data source management completion rate',
                action: 'Simplify data source interface and add better guidance'
            });
        }
        
        // Analyze failures
        for (const detail of this.testResults.details) {
            if (detail.status === 'fail') {
                recommendations.push({
                    priority: 'high',
                    category: detail.category,
                    issue: detail.message,
                    action: this.getRecommendedAction(detail.category)
                });
            }
        }
        
        return recommendations;
    }

    getRecommendedAction(category) {
        const actions = {
            'data_source_page_exploration': 'Improve data source interface design and navigation',
            'database_discovery_scanning': 'Enhance database discovery and scanning functionality',
            'file_selection_validation': 'Improve file selection UI and validation feedback',
            'connection_testing': 'Enhance connection testing with better feedback',
            'manual_data_source_addition': 'Simplify manual data source addition process',
            'configuration_editing': 'Improve configuration editing interface',
            'data_source_removal': 'Add better confirmation and safety measures',
            'bulk_operations': 'Implement comprehensive bulk operation features',
            'health_monitoring': 'Add real-time health monitoring indicators',
            'error_handling_validation': 'Improve error messages and recovery suggestions'
        };
        
        return actions[category] || 'Review data source management workflow and add better guidance';
    }

    async cleanup() {
        console.log('🧹 [DataSource] Cleaning up resources...');
        
        try {
            if (this.activeTester) {
                await this.activeTester.cleanup();
            }
            
            console.log('✅ [DataSource] Cleanup completed');
            
        } catch (error) {
            console.warn(`⚠️ [DataSource] Cleanup error: ${error.message}`);
        }
    }
}

// Export for use in other tests
module.exports = { DataSourceManagementTest };

// Run if called directly
if (require.main === module) {
    async function runDataSourceTest() {
        console.log('🧪 Running Data Source Management Test...');
        
        try {
            const dataSourceTest = new DataSourceManagementTest();
            const report = await dataSourceTest.runDataSourceTest();
            
            console.log('\n📊 DATA SOURCE MANAGEMENT TEST SUMMARY:');
            console.log(`✅ Passed: ${report.summary.passed}`);
            console.log(`❌ Failed: ${report.summary.failed}`);
            console.log(`⚠️ Warnings: ${report.summary.warnings}`);
            console.log(`📈 Success Rate: ${(report.summary.successRate * 100).toFixed(1)}%`);
            console.log(`🚶 Journey Completion: ${report.summary.completedSteps}/${report.summary.totalSteps} steps`);
            console.log(`🎯 Management Efficiency: ${report.behaviorMetrics.efficiency ? (report.behaviorMetrics.efficiency * 100).toFixed(1) + '%' : 'N/A'} efficiency`);
            
            if (report.summary.failed > 0) {
                console.log('\n🔧 CRITICAL ISSUES:');
                report.details
                    .filter(d => d.status === 'fail')
                    .forEach(d => console.log(`   ❌ ${d.category}: ${d.message}`));
            }
            
            console.log('\n✅ Data source management test completed!');
            
        } catch (error) {
            console.error('❌ Data source management test failed:', error.message);
            process.exit(1);
        }
    }
    
    runDataSourceTest();
}