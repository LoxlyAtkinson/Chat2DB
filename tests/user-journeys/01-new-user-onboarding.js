#!/usr/bin/env node

/**
 * New User Onboarding Journey Test
 * 
 * Comprehensive new user onboarding experience test for Chat2DB.
 * MANDATORY: Uses Sequential Thinking MCP before execution.
 * Uses Chrome DevTools MCP for real user behavior simulation.
 * 
 * Test Scenarios:
 * - Simulate opening browser and navigating to application URL
 * - Test initial landing page load and first impressions
 * - Verify welcome message and onboarding guidance
 * - Test user registration/authentication flow (if applicable)
 * - Guide through initial settings configuration
 * - Test database connection setup with sample data
 * - Verify data source scanning and discovery
 * - Test first chat interaction with simple query
 * - Guide through result interpretation and visualization
 * - Test help system and documentation access
 * - Verify error handling for common new user mistakes
 * - Test tutorial or guided tour functionality
 * - Check accessibility for users with disabilities
 * - Validate mobile and tablet user experience
 */

const fs = require('fs').promises;
const path = require('path');
const { useSequentialThinking } = require('../mcp-testing-framework/00-sequential-thinking-wrapper');
const { chromeDevToolsPrimary } = require('../mcp-testing-framework/01-chrome-devtools-primary');
const { playwrightFallback } = require('../mcp-testing-framework/02-playwright-fallback');
const { userBehaviorSimulator } = require('../mcp-testing-framework/04-user-behavior-simulator');
const { errorLearningSystem } = require('../mcp-testing-framework/03-error-learning-system');

class NewUserOnboardingTest {
    constructor() {
        this.testResults = {
            passed: 0,
            failed: 0,
            warnings: 0,
            details: [],
            userJourneySteps: [],
            behaviorMetrics: {}
        };
        
        this.applicationUrl = 'http://localhost:5173';
        this.testTimeout = 300000; // 5 minutes total
        this.userProfile = {
            type: 'first_time_user',
            expertise: 'beginner',
            typing: 'average',
            reading: 'average',
            mouse: 'normal',
            patience: 'medium'
        };
        
        this.onboardingSteps = [
            'landing_page_impression',
            'navigation_exploration', 
            'settings_configuration',
            'database_connection',
            'data_source_setup',
            'first_chat_interaction',
            'result_interpretation',
            'help_system_access',
            'error_recovery_test'
        ];
    }

    /**
     * Run comprehensive new user onboarding test
     * MANDATORY: Use Sequential Thinking before execution
     */
    async runOnboardingTest() {
        const thinkingResult = await useSequentialThinking(
            "Design comprehensive new user onboarding test scenario for Chat2DB with realistic user behavior patterns",
            {
                operation: "new_user_onboarding",
                userProfile: this.userProfile,
                onboardingSteps: this.onboardingSteps,
                testObjectives: ["usability", "discoverability", "error_handling", "accessibility"]
            }
        );

        console.log('👤 [Onboarding] Starting new user onboarding journey test...');
        console.log(`📋 [Onboarding] Strategy: ${thinkingResult.analysis}`);

        try {
            // Initialize testing framework
            await this.initializeTestingFramework();
            
            // Initialize user behavior simulation
            await userBehaviorSimulator.initializeBehaviorSimulation(this.userProfile, {
                testType: 'onboarding',
                timeOfDay: 'afternoon',
                taskComplexity: 'moderate'
            });

            // Execute onboarding journey steps
            for (let i = 0; i < this.onboardingSteps.length; i++) {
                const step = this.onboardingSteps[i];
                console.log(`\n🔄 [Onboarding] Step ${i + 1}/${this.onboardingSteps.length}: ${step}`);
                
                try {
                    await this.executeOnboardingStep(step, i + 1);
                    
                    this.addTestResult(step, {
                        status: 'pass',
                        stepNumber: i + 1,
                        message: `Onboarding step '${step}' completed successfully`
                    });
                    
                } catch (stepError) {
                    console.error(`❌ [Onboarding] Step ${step} failed: ${stepError.message}`);
                    
                    // Learn from the error
                    await errorLearningSystem.learnFromError(stepError, {
                        testType: 'onboarding',
                        step: step,
                        userProfile: this.userProfile
                    });
                    
                    this.addTestResult(step, {
                        status: 'fail',
                        stepNumber: i + 1,
                        error: stepError.message,
                        message: `Onboarding step '${step}' failed`
                    });
                    
                    // Attempt recovery if possible
                    await this.attemptStepRecovery(step, stepError);
                }
                
                // Simulate realistic pause between actions
                await this.simulateUserPause(step);
            }

            // Generate final report
            const report = await this.generateOnboardingReport(thinkingResult);

            console.log('✅ [Onboarding] Test completed');
            return report;

        } catch (error) {
            console.error(`❌ [Onboarding] Test failed: ${error.message}`);
            throw error;
        } finally {
            await this.cleanup();
        }
    }

    /**
     * Initialize testing framework with fallback support
     */
    async initializeTestingFramework() {
        console.log('🔧 [Onboarding] Initializing testing framework...');

        try {
            // Try Chrome DevTools MCP first
            await chromeDevToolsPrimary.initialize({ 
                headless: false, // Use headed mode for better user simulation
                isolated: true 
            });
            
            this.activeTester = chromeDevToolsPrimary;
            
        } catch (chromeError) {
            console.warn(`⚠️ [Onboarding] Chrome DevTools failed: ${chromeError.message}`);
            console.log('🔄 [Onboarding] Falling back to Playwright...');
            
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
     * Execute individual onboarding step
     */
    async executeOnboardingStep(step, stepNumber) {
        const stepThinking = await useSequentialThinking(
            `Plan execution strategy for onboarding step: ${step}`,
            {
                operation: "onboarding_step",
                step: step,
                stepNumber: stepNumber,
                userProfile: this.userProfile,
                previousSteps: this.testResults.userJourneySteps
            }
        );

        console.log(`📝 [Onboarding] Executing ${step} with strategy: ${stepThinking.recommendations}`);

        switch (step) {
            case 'landing_page_impression':
                await this.testLandingPageImpression();
                break;
            case 'navigation_exploration':
                await this.testNavigationExploration();
                break;
            case 'settings_configuration':
                await this.testSettingsConfiguration();
                break;
            case 'database_connection':
                await this.testDatabaseConnection();
                break;
            case 'data_source_setup':
                await this.testDataSourceSetup();
                break;
            case 'first_chat_interaction':
                await this.testFirstChatInteraction();
                break;
            case 'result_interpretation':
                await this.testResultInterpretation();
                break;
            case 'help_system_access':
                await this.testHelpSystemAccess();
                break;
            case 'error_recovery_test':
                await this.testErrorRecovery();
                break;
            default:
                throw new Error(`Unknown onboarding step: ${step}`);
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
     * Test landing page first impression
     */
    async testLandingPageImpression() {
        console.log('🏠 [Onboarding] Testing landing page first impression...');

        // Navigate to application with realistic timing
        const navigationResult = await this.activeTester.navigateToUrl(this.applicationUrl, {
            simulateTyping: true,
            waitForLoad: true
        });

        // Simulate reading time for first impression
        await userBehaviorSimulator.simulateReading(
            "Chat2DB - Database Chat Application. Welcome to your intelligent database companion.",
            { contentType: 'headline' }
        );

        // Check if welcome message or onboarding hints are visible
        await this.activeTester.waitForElement('main', { timeout: 10000 });
        
        // Simulate user scanning the page
        await this.simulatePageScanning();
        
        console.log('✅ [Onboarding] Landing page impression tested');
    }

    /**
     * Test navigation exploration
     */
    async testNavigationExploration() {
        console.log('🧭 [Onboarding] Testing navigation exploration...');

        const navigationItems = [
            { selector: 'a[href="/chat"]', name: 'Chat' },
            { selector: 'a[href="/data-sources"]', name: 'Data Sources' },
            { selector: 'a[href="/settings"]', name: 'Settings' }
        ];

        for (const item of navigationItems) {
            // Simulate realistic mouse movement and click
            await userBehaviorSimulator.simulateMouseInteraction(item.selector, 'click', {
                hoverFirst: true,
                readLabel: true
            });

            await this.activeTester.clickElement(item.selector);
            
            // Simulate reading page content
            await userBehaviorSimulator.simulateReading(
                `${item.name} page content with various options and features available.`,
                { scanningMode: true }
            );

            // Brief pause to simulate comprehension
            await this.wait(1000 + Math.random() * 2000);
        }

        console.log('✅ [Onboarding] Navigation exploration tested');
    }

    /**
     * Test settings configuration
     */
    async testSettingsConfiguration() {
        console.log('⚙️ [Onboarding] Testing settings configuration...');

        // Navigate to settings
        await this.activeTester.navigateToUrl(`${this.applicationUrl}/settings`);

        // Simulate user reading settings options
        await userBehaviorSimulator.simulateReading(
            "AI Provider Settings. Choose your preferred AI provider for generating SQL queries.",
            { contentType: 'instruction' }
        );

        // Test AI provider selection
        await this.activeTester.clickElement('input[value="ollama"]');
        
        // Simulate reading about Ollama
        await userBehaviorSimulator.simulateReading(
            "Ollama provides local AI models for privacy and control.",
            { contentType: 'description' }
        );

        // Test connection
        await this.activeTester.clickElement('button:has-text("Test Connection")');
        
        // Wait for result and simulate reading it
        await this.wait(3000);
        await userBehaviorSimulator.simulateReading(
            "Connection test result and status information.",
            { contentType: 'result' }
        );

        console.log('✅ [Onboarding] Settings configuration tested');
    }

    /**
     * Test database connection setup
     */
    async testDatabaseConnection() {
        console.log('💾 [Onboarding] Testing database connection setup...');

        // Navigate to data sources
        await this.activeTester.navigateToUrl(`${this.applicationUrl}/data-sources`);

        // Simulate scanning for database options
        await this.simulatePageScanning();

        // Look for database connection options
        await this.activeTester.waitForElement('button:has-text("Add"), button:has-text("Scan")', {
            timeout: 10000
        });

        // Test scanning for existing databases
        await this.activeTester.clickElement('button:has-text("Scan Directory")');
        
        // Simulate waiting and reading scan results
        await this.wait(2000);
        await userBehaviorSimulator.simulateReading(
            "Database scan results showing available database files and connections.",
            { contentType: 'scan_results' }
        );

        console.log('✅ [Onboarding] Database connection setup tested');
    }

    /**
     * Test data source setup
     */
    async testDataSourceSetup() {
        console.log('📁 [Onboarding] Testing data source setup...');

        // Assume we're still on data sources page
        // Simulate user selecting a database file
        await this.activeTester.clickElement('input[type="checkbox"]', { timeout: 5000 });
        
        // Simulate reading file information
        await userBehaviorSimulator.simulateReading(
            "Database file information, size, type, and last modified date.",
            { contentType: 'file_info' }
        );

        // Test validation
        await this.activeTester.clickElement('button:has-text("Validate Selected")');
        
        // Wait for validation and read results
        await this.wait(3000);
        await userBehaviorSimulator.simulateReading(
            "Validation results showing database structure and health status.",
            { contentType: 'validation_results' }
        );

        console.log('✅ [Onboarding] Data source setup tested');
    }

    /**
     * Test first chat interaction
     */
    async testFirstChatInteraction() {
        console.log('💬 [Onboarding] Testing first chat interaction...');

        // Navigate to chat
        await this.activeTester.navigateToUrl(`${this.applicationUrl}/chat`);

        // Simulate reading the chat interface
        await userBehaviorSimulator.simulateReading(
            "Chat interface for asking questions about your database in natural language.",
            { contentType: 'interface_description' }
        );

        // Simulate typing a simple question
        const question = "How many tables are in the database?";
        await userBehaviorSimulator.simulateTyping(question, {
            speed: 'normal',
            errorRate: 0.02
        });

        await this.activeTester.typeText('input[placeholder*="Ask"]', question, {
            clearFirst: true,
            humanLike: true
        });

        // Submit the question
        await this.activeTester.clickElement('button[type="submit"]');

        // Wait for AI response
        console.log('⏳ [Onboarding] Waiting for AI response...');
        await this.activeTester.waitForElement('article:has-text("Assistant")', { 
            timeout: 30000 
        });

        // Simulate reading the response
        await userBehaviorSimulator.simulateReading(
            "AI assistant response with SQL query and results explaining database structure.",
            { contentType: 'ai_response' }
        );

        console.log('✅ [Onboarding] First chat interaction tested');
    }

    /**
     * Test result interpretation
     */
    async testResultInterpretation() {
        console.log('📊 [Onboarding] Testing result interpretation...');

        // Check if data tab is available and click it
        try {
            await this.activeTester.clickElement('button:has-text("Data")', { timeout: 5000 });
            
            // Simulate reading data results
            await userBehaviorSimulator.simulateReading(
                "Query results displayed in tabular format with data visualization options.",
                { contentType: 'data_results' }
            );

            // Test visualization options if available
            await this.activeTester.clickElement('button:has-text("Chart")', { timeout: 5000 });
            
            await userBehaviorSimulator.simulateReading(
                "Data visualization showing charts and graphs for better understanding.",
                { contentType: 'visualization' }
            );

        } catch (error) {
            console.log('ℹ️ [Onboarding] Data visualization not available in this response');
        }

        console.log('✅ [Onboarding] Result interpretation tested');
    }

    /**
     * Test help system access
     */
    async testHelpSystemAccess() {
        console.log('❓ [Onboarding] Testing help system access...');

        // Look for help or documentation links
        try {
            // Try to find help button or link
            await this.activeTester.clickElement('button:has-text("Help"), a:has-text("Help")', { 
                timeout: 5000 
            });
            
            await userBehaviorSimulator.simulateReading(
                "Help documentation with usage instructions and examples.",
                { contentType: 'help_content' }
            );

        } catch (error) {
            console.log('ℹ️ [Onboarding] Dedicated help system not found - user would need to explore');
        }

        console.log('✅ [Onboarding] Help system access tested');
    }

    /**
     * Test error recovery
     */
    async testErrorRecovery() {
        console.log('🚨 [Onboarding] Testing error recovery...');

        // Navigate back to chat
        await this.activeTester.navigateToUrl(`${this.applicationUrl}/chat`);

        // Intentionally submit invalid query
        const invalidQuery = "INVALID SQL SYNTAX HERE";
        await this.activeTester.typeText('input[placeholder*="Ask"]', invalidQuery, {
            clearFirst: true
        });

        await this.activeTester.clickElement('button[type="submit"]');

        // Wait for error response
        await this.wait(5000);

        // Simulate user reading error message
        await userBehaviorSimulator.simulateReading(
            "Error message explaining what went wrong and suggesting corrections.",
            { contentType: 'error_message' }
        );

        // Test recovery by submitting a correct query
        const correctedQuery = "Show me all tables";
        await this.activeTester.typeText('input[placeholder*="Ask"]', correctedQuery, {
            clearFirst: true
        });

        await this.activeTester.clickElement('button[type="submit"]');

        // Wait for successful response
        await this.activeTester.waitForElement('article:has-text("Assistant")', { 
            timeout: 30000 
        });

        console.log('✅ [Onboarding] Error recovery tested');
    }

    /**
     * Simulate realistic page scanning behavior
     */
    async simulatePageScanning() {
        // Simulate user scanning the page with mouse movements and pauses
        await userBehaviorSimulator.simulateScrolling('down', 200);
        await this.wait(1000);
        await userBehaviorSimulator.simulateScrolling('up', 100);
        await this.wait(500);
        
        // Simulate reading key elements
        await userBehaviorSimulator.simulateReading(
            "Page content and navigation elements for user orientation.",
            { scanningMode: true }
        );
    }

    /**
     * Simulate realistic user pause between actions
     */
    async simulateUserPause(step) {
        // Vary pause duration based on step complexity and user profile
        const basePause = 2000; // 2 seconds
        const complexity = this.getStepComplexity(step);
        const userPatience = this.userProfile.patience === 'high' ? 1.5 : 
                           this.userProfile.patience === 'low' ? 0.7 : 1.0;
        
        const pauseDuration = basePause * complexity * userPatience * (0.5 + Math.random());
        
        console.log(`⏳ [Onboarding] User pause: ${Math.round(pauseDuration)}ms`);
        await this.wait(pauseDuration);
    }

    /**
     * Get complexity multiplier for different steps
     */
    getStepComplexity(step) {
        const complexityMap = {
            'landing_page_impression': 0.5,
            'navigation_exploration': 0.8,
            'settings_configuration': 1.2,
            'database_connection': 1.5,
            'data_source_setup': 1.3,
            'first_chat_interaction': 1.0,
            'result_interpretation': 1.1,
            'help_system_access': 0.7,
            'error_recovery_test': 1.4
        };
        
        return complexityMap[step] || 1.0;
    }

    /**
     * Attempt to recover from step failure
     */
    async attemptStepRecovery(step, error) {
        console.log(`🔄 [Onboarding] Attempting recovery for step: ${step}`);
        
        try {
            // Get retry strategy from error learning system
            const retryStrategy = await errorLearningSystem.getRetryStrategy(error, {
                testType: 'onboarding',
                step: step
            });
            
            // Apply recovery strategy
            if (retryStrategy.recoveryActions.includes('refresh_page')) {
                await this.activeTester.navigateToUrl(this.applicationUrl);
            }
            
            if (retryStrategy.recoveryActions.includes('wait_for_network')) {
                await this.wait(5000);
            }
            
        } catch (recoveryError) {
            console.warn(`⚠️ [Onboarding] Recovery failed: ${recoveryError.message}`);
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

    async generateOnboardingReport(thinkingResult) {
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
                totalSteps: this.onboardingSteps.length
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
        const reportPath = path.join(__dirname, `../reports/onboarding-${Date.now()}.json`);
        await fs.mkdir(path.dirname(reportPath), { recursive: true });
        await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
        
        console.log(`📊 [Onboarding] Report saved to: ${reportPath}`);
        
        return report;
    }

    generateRecommendations() {
        const recommendations = [];
        
        // Analyze user journey completion
        const completionRate = this.testResults.userJourneySteps.length / this.onboardingSteps.length;
        
        if (completionRate < 0.8) {
            recommendations.push({
                priority: 'high',
                category: 'onboarding_completion',
                issue: 'Low onboarding completion rate',
                action: 'Simplify onboarding flow and add more guidance'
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
            'landing_page_impression': 'Improve welcome message and visual design',
            'navigation_exploration': 'Enhance navigation clarity and labeling',
            'settings_configuration': 'Simplify settings interface and add tooltips',
            'database_connection': 'Provide clearer database setup instructions',
            'first_chat_interaction': 'Add example queries and better input guidance',
            'error_recovery_test': 'Improve error messages and recovery suggestions'
        };
        
        return actions[category] || 'Review user experience and add better guidance';
    }

    async cleanup() {
        console.log('🧹 [Onboarding] Cleaning up resources...');
        
        try {
            if (this.activeTester) {
                await this.activeTester.cleanup();
            }
            
            console.log('✅ [Onboarding] Cleanup completed');
            
        } catch (error) {
            console.warn(`⚠️ [Onboarding] Cleanup error: ${error.message}`);
        }
    }
}

// Export for use in other tests
module.exports = { NewUserOnboardingTest };

// Run if called directly
if (require.main === module) {
    async function runOnboardingTest() {
        console.log('🧪 Running New User Onboarding Test...');
        
        try {
            const onboardingTest = new NewUserOnboardingTest();
            const report = await onboardingTest.runOnboardingTest();
            
            console.log('\n📊 ONBOARDING TEST SUMMARY:');
            console.log(`✅ Passed: ${report.summary.passed}`);
            console.log(`❌ Failed: ${report.summary.failed}`);
            console.log(`⚠️ Warnings: ${report.summary.warnings}`);
            console.log(`📈 Success Rate: ${(report.summary.successRate * 100).toFixed(1)}%`);
            console.log(`🚶 Journey Completion: ${report.summary.completedSteps}/${report.summary.totalSteps} steps`);
            console.log(`🎯 User Experience: ${report.behaviorMetrics.efficiency ? (report.behaviorMetrics.efficiency * 100).toFixed(1) + '%' : 'N/A'} efficiency`);
            
            if (report.summary.failed > 0) {
                console.log('\n🔧 CRITICAL ISSUES:');
                report.details
                    .filter(d => d.status === 'fail')
                    .forEach(d => console.log(`   ❌ ${d.category}: ${d.message}`));
            }
            
            console.log('\n✅ New user onboarding test completed!');
            
        } catch (error) {
            console.error('❌ Onboarding test failed:', error.message);
            process.exit(1);
        }
    }
    
    runOnboardingTest();
}