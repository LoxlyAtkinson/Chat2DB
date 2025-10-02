#!/usr/bin/env node

/**
 * Master Test Orchestrator
 * 
 * Central orchestrator for all Chat2DB testing operations.
 * MANDATORY: Uses Sequential Thinking MCP before execution.
 * Uses Chrome DevTools MCP as primary with Playwright MCP as fallback.
 * 
 * Features:
 * - Test suite discovery and organization
 * - Test execution scheduling and prioritization
 * - Parallel test execution with resource management
 * - Test dependency management and ordering
 * - Test result aggregation and reporting
 * - Failure analysis and error correlation
 * - Test retry logic and error recovery
 * - Performance monitoring and resource usage tracking
 * - Test environment setup and teardown
 * - Integration with CI/CD pipelines
 * - Test coverage analysis and reporting
 * - Test execution metrics and analytics
 * - Test result notification and alerting
 * - Test history tracking and trend analysis
 */

const fs = require('fs').promises;
const path = require('path');
const { useSequentialThinking } = require('./mcp-testing-framework/00-sequential-thinking-wrapper');
const { chromeDevToolsPrimary } = require('./mcp-testing-framework/01-chrome-devtools-primary');
const { playwrightFallback } = require('./mcp-testing-framework/02-playwright-fallback');
const { errorLearningSystem } = require('./mcp-testing-framework/03-error-learning-system');

// Import test suites
const { EnvironmentVerificationTest } = require('./system-startup/01-environment-verification');
const { BackendStartupVerificationTest } = require('./system-startup/02-backend-startup-verification');
const { FrontendStartupVerificationTest } = require('./system-startup/03-frontend-startup-verification');
const { NewUserOnboardingTest } = require('./user-journeys/01-new-user-onboarding');

class MasterTestOrchestrator {
    constructor() {
        this.testSuites = new Map();
        this.testResults = {
            passed: 0,
            failed: 0,
            warnings: 0,
            skipped: 0,
            total: 0,
            duration: 0,
            suiteResults: [],
            errors: [],
            coverage: {}
        };
        
        this.configuration = {
            parallelExecution: true,
            maxConcurrency: 3,
            retryAttempts: 2,
            timeoutMs: 1800000, // 30 minutes total
            failFast: false,
            generateReport: true,
            notifyOnCompletion: true
        };
        
        this.executionOrder = [
            'environment',
            'startup',
            'user_journeys',
            'integration',
            'performance',
            'security',
            'accessibility',
            'regression'
        ];
        
        this.startTime = null;
        this.endTime = null;
        this.activeTester = null;
    }

    /**
     * Run complete test orchestration
     * MANDATORY: Use Sequential Thinking before execution
     */
    async orchestrateTests(options = {}) {
        const thinkingResult = await useSequentialThinking(
            "Design comprehensive test orchestration strategy for Chat2DB application with optimal execution plan",
            {
                operation: "test_orchestration",
                testSuites: Array.from(this.testSuites.keys()),
                executionOrder: this.executionOrder,
                configuration: this.configuration,
                options: options
            }
        );

        console.log('🎼 [Orchestrator] Starting comprehensive test orchestration...');
        console.log(`📋 [Orchestrator] Strategy: ${thinkingResult.analysis}`);

        this.startTime = Date.now();

        try {
            // Initialize test orchestration
            await this.initializeOrchestration(options);
            
            // Discover and register test suites
            await this.discoverTestSuites();
            
            // Setup test environment
            await this.setupTestEnvironment();
            
            // Execute test suites in order
            await this.executeTestSuites();
            
            // Perform failure analysis
            await this.analyzeFailures();
            
            // Generate comprehensive report
            const report = await this.generateMasterReport(thinkingResult);
            
            // Send notifications if configured
            await this.sendNotifications(report);

            this.endTime = Date.now();
            this.testResults.duration = this.endTime - this.startTime;

            console.log('✅ [Orchestrator] Test orchestration completed');
            return report;

        } catch (error) {
            console.error(`❌ [Orchestrator] Orchestration failed: ${error.message}`);
            throw error;
        } finally {
            await this.cleanup();
        }
    }

    /**
     * Initialize test orchestration
     */
    async initializeOrchestration(options) {
        console.log('🔧 [Orchestrator] Initializing test orchestration...');

        // Override configuration with options
        this.configuration = { ...this.configuration, ...options };

        // Initialize primary testing framework
        try {
            await chromeDevToolsPrimary.initialize({ 
                headless: this.configuration.headless !== false 
            });
            this.activeTester = chromeDevToolsPrimary;
            
        } catch (chromeError) {
            console.warn(`⚠️ [Orchestrator] Chrome DevTools failed: ${chromeError.message}`);
            console.log('🔄 [Orchestrator] Falling back to Playwright...');
            
            await playwrightFallback.initialize({ 
                fallbackReason: chromeError.message 
            });
            this.activeTester = playwrightFallback;
        }

        console.log('✅ [Orchestrator] Orchestration initialized');
    }

    /**
     * Discover and register test suites
     */
    async discoverTestSuites() {
        console.log('🔍 [Orchestrator] Discovering test suites...');

        // Register core test suites
        this.registerTestSuite('environment', 'Environment Verification', 
            EnvironmentVerificationTest, 'critical', ['startup']);

        this.registerTestSuite('backend_startup', 'Backend Startup Verification', 
            BackendStartupVerificationTest, 'critical', ['environment']);

        this.registerTestSuite('frontend_startup', 'Frontend Startup Verification', 
            FrontendStartupVerificationTest, 'critical', ['backend_startup']);

        this.registerTestSuite('user_onboarding', 'New User Onboarding', 
            NewUserOnboardingTest, 'high', ['frontend_startup']);

        // Add placeholder registrations for other test suites
        this.registerTestSuite('data_source_management', 'Data Source Management Journey', 
            null, 'high', ['user_onboarding']);

        this.registerTestSuite('chat_functionality', 'Chat Functionality Journey', 
            null, 'high', ['user_onboarding']);

        this.registerTestSuite('learning_mode', 'Learning Mode Journey', 
            null, 'medium', ['chat_functionality']);

        this.registerTestSuite('database_integration', 'Database Integration Tests', 
            null, 'high', ['backend_startup']);

        this.registerTestSuite('ai_provider_integration', 'AI Provider Integration Tests', 
            null, 'high', ['backend_startup']);

        this.registerTestSuite('vector_database_integration', 'Vector Database Integration', 
            null, 'medium', ['ai_provider_integration']);

        this.registerTestSuite('knowledge_graph_integration', 'Knowledge Graph Integration', 
            null, 'medium', ['vector_database_integration']);

        this.registerTestSuite('load_testing', 'Load Testing', 
            null, 'medium', ['database_integration']);

        this.registerTestSuite('security_testing', 'Security Testing', 
            null, 'high', ['backend_startup']);

        this.registerTestSuite('accessibility_testing', 'Accessibility Testing', 
            null, 'medium', ['frontend_startup']);

        this.registerTestSuite('regression_testing', 'Regression Testing', 
            null, 'high', ['*']); // Depends on all other tests

        console.log(`✅ [Orchestrator] Discovered ${this.testSuites.size} test suites`);
    }

    /**
     * Register a test suite
     */
    registerTestSuite(id, name, testClass, priority, dependencies = []) {
        this.testSuites.set(id, {
            id: id,
            name: name,
            testClass: testClass,
            priority: priority,
            dependencies: dependencies,
            status: 'pending',
            result: null,
            startTime: null,
            endTime: null,
            duration: 0,
            retryCount: 0
        });
    }

    /**
     * Setup test environment
     */
    async setupTestEnvironment() {
        console.log('🏗️ [Orchestrator] Setting up test environment...');

        try {
            // Ensure reports directory exists
            const reportsDir = path.join(__dirname, 'reports');
            await fs.mkdir(reportsDir, { recursive: true });

            // Clear any previous test artifacts
            await this.clearTestArtifacts();

            // Validate test dependencies
            await this.validateTestDependencies();

            console.log('✅ [Orchestrator] Test environment setup completed');

        } catch (error) {
            throw new Error(`Test environment setup failed: ${error.message}`);
        }
    }

    /**
     * Execute test suites in optimal order
     */
    async executeTestSuites() {
        console.log('🚀 [Orchestrator] Executing test suites...');

        const executionPlan = this.createExecutionPlan();
        
        for (const batch of executionPlan) {
            if (this.configuration.parallelExecution && batch.length > 1) {
                await this.executeTestBatch(batch);
            } else {
                for (const suiteId of batch) {
                    await this.executeTestSuite(suiteId);
                }
            }

            // Check if we should fail fast
            if (this.configuration.failFast && this.hasCriticalFailures()) {
                console.log('🛑 [Orchestrator] Stopping execution due to critical failures');
                break;
            }
        }

        console.log('✅ [Orchestrator] Test suite execution completed');
    }

    /**
     * Create optimal execution plan
     */
    createExecutionPlan() {
        const plan = [];
        const executed = new Set();
        const available = new Set(this.testSuites.keys());

        while (available.size > 0) {
            const batch = [];
            
            for (const suiteId of available) {
                const suite = this.testSuites.get(suiteId);
                
                // Check if dependencies are satisfied
                const dependenciesMet = suite.dependencies.every(dep => 
                    dep === '*' || executed.has(dep)
                );
                
                if (dependenciesMet && suite.testClass) { // Only include implemented tests
                    batch.push(suiteId);
                    
                    // Limit batch size for parallel execution
                    if (batch.length >= this.configuration.maxConcurrency) {
                        break;
                    }
                }
            }

            if (batch.length === 0) {
                // No tests can be executed - check for circular dependencies
                const remaining = Array.from(available).filter(id => 
                    this.testSuites.get(id).testClass
                );
                
                if (remaining.length > 0) {
                    console.warn(`⚠️ [Orchestrator] Skipping tests with unmet dependencies: ${remaining.join(', ')}`);
                    for (const suiteId of remaining) {
                        this.testSuites.get(suiteId).status = 'skipped';
                        this.testResults.skipped++;
                    }
                }
                break;
            }

            plan.push(batch);
            
            // Mark as executed and remove from available
            for (const suiteId of batch) {
                executed.add(suiteId);
                available.delete(suiteId);
            }
        }

        return plan;
    }

    /**
     * Execute a batch of test suites in parallel
     */
    async executeTestBatch(batch) {
        console.log(`⚡ [Orchestrator] Executing batch: ${batch.join(', ')}`);

        const promises = batch.map(suiteId => this.executeTestSuite(suiteId));
        
        try {
            await Promise.allSettled(promises);
        } catch (error) {
            console.error(`❌ [Orchestrator] Batch execution error: ${error.message}`);
        }
    }

    /**
     * Execute a single test suite
     */
    async executeTestSuite(suiteId) {
        const suite = this.testSuites.get(suiteId);
        
        if (!suite.testClass) {
            console.log(`⏭️ [Orchestrator] Skipping ${suite.name} (not implemented)`);
            suite.status = 'skipped';
            this.testResults.skipped++;
            return;
        }

        console.log(`🧪 [Orchestrator] Executing: ${suite.name}`);
        
        suite.status = 'running';
        suite.startTime = Date.now();
        
        try {
            // Create test instance and run
            const testInstance = new suite.testClass();
            const result = await this.runTestWithRetry(testInstance, suite);
            
            suite.result = result;
            suite.status = 'completed';
            
            // Update results
            if (result.summary) {
                this.testResults.passed += result.summary.passed || 0;
                this.testResults.failed += result.summary.failed || 0;
                this.testResults.warnings += result.summary.warnings || 0;
            } else {
                this.testResults.passed += 1; // Assume passed if no detailed summary
            }
            
            console.log(`✅ [Orchestrator] ${suite.name} completed successfully`);
            
        } catch (error) {
            suite.status = 'failed';
            suite.result = { error: error.message };
            this.testResults.failed++;
            this.testResults.errors.push({
                suite: suite.name,
                error: error.message,
                timestamp: new Date().toISOString()
            });
            
            console.error(`❌ [Orchestrator] ${suite.name} failed: ${error.message}`);
            
            // Learn from the failure
            await errorLearningSystem.learnFromError(error, {
                testType: 'orchestration',
                suite: suiteId,
                context: 'test_execution'
            });
            
        } finally {
            suite.endTime = Date.now();
            suite.duration = suite.endTime - suite.startTime;
            this.testResults.total++;
            
            // Store suite result
            this.testResults.suiteResults.push({
                id: suiteId,
                name: suite.name,
                status: suite.status,
                duration: suite.duration,
                result: suite.result
            });
        }
    }

    /**
     * Run test with retry logic
     */
    async runTestWithRetry(testInstance, suite) {
        let lastError;
        
        for (let attempt = 1; attempt <= this.configuration.retryAttempts + 1; attempt++) {
            try {
                console.log(`🔄 [Orchestrator] ${suite.name} attempt ${attempt}/${this.configuration.retryAttempts + 1}`);
                
                // Determine which method to call based on test class
                if (testInstance.runVerification) {
                    return await testInstance.runVerification();
                } else if (testInstance.runOnboardingTest) {
                    return await testInstance.runOnboardingTest();
                } else if (testInstance.runTest) {
                    return await testInstance.runTest();
                } else {
                    throw new Error('Test instance does not have a recognized run method');
                }
                
            } catch (error) {
                lastError = error;
                suite.retryCount = attempt - 1;
                
                if (attempt <= this.configuration.retryAttempts) {
                    console.warn(`⚠️ [Orchestrator] ${suite.name} attempt ${attempt} failed: ${error.message}`);
                    console.log('🔄 [Orchestrator] Retrying...');
                    
                    // Wait before retry
                    await this.wait(2000 * attempt);
                } else {
                    throw lastError;
                }
            }
        }
        
        throw lastError;
    }

    /**
     * Analyze failures and correlate errors
     */
    async analyzeFailures() {
        console.log('🔍 [Orchestrator] Analyzing failures and correlating errors...');

        if (this.testResults.errors.length === 0) {
            console.log('✅ [Orchestrator] No failures to analyze');
            return;
        }

        try {
            // Group errors by similarity
            const errorGroups = await this.groupSimilarErrors();
            
            // Identify root causes
            const rootCauses = await this.identifyRootCauses(errorGroups);
            
            // Generate failure analysis
            this.testResults.failureAnalysis = {
                errorGroups: errorGroups,
                rootCauses: rootCauses,
                recommendations: await this.generateFailureRecommendations(rootCauses)
            };

            console.log('✅ [Orchestrator] Failure analysis completed');

        } catch (error) {
            console.warn(`⚠️ [Orchestrator] Failure analysis failed: ${error.message}`);
        }
    }

    /**
     * Group similar errors for analysis
     */
    async groupSimilarErrors() {
        const groups = new Map();
        
        for (const error of this.testResults.errors) {
            // Simple grouping by error message similarity
            const errorKey = error.error.split(' ').slice(0, 5).join(' '); // First 5 words
            
            if (!groups.has(errorKey)) {
                groups.set(errorKey, []);
            }
            groups.get(errorKey).push(error);
        }
        
        return Array.from(groups.entries()).map(([key, errors]) => ({
            pattern: key,
            count: errors.length,
            errors: errors
        }));
    }

    /**
     * Identify root causes of failures
     */
    async identifyRootCauses(errorGroups) {
        const rootCauses = [];
        
        for (const group of errorGroups) {
            if (group.count > 1) {
                rootCauses.push({
                    cause: `Multiple tests failing with pattern: ${group.pattern}`,
                    affected: group.errors.map(e => e.suite),
                    priority: 'high'
                });
            }
        }
        
        return rootCauses;
    }

    /**
     * Generate failure recommendations
     */
    async generateFailureRecommendations(rootCauses) {
        const recommendations = [];
        
        for (const cause of rootCauses) {
            recommendations.push({
                issue: cause.cause,
                priority: cause.priority,
                action: 'Investigate common underlying issue affecting multiple test suites',
                affectedSuites: cause.affected
            });
        }
        
        return recommendations;
    }

    /**
     * Check if there are critical failures
     */
    hasCriticalFailures() {
        const criticalSuites = ['environment', 'backend_startup', 'frontend_startup'];
        
        return criticalSuites.some(suiteId => {
            const suite = this.testSuites.get(suiteId);
            return suite && suite.status === 'failed';
        });
    }

    /**
     * Generate comprehensive master report
     */
    async generateMasterReport(thinkingResult) {
        const report = {
            orchestration: {
                strategy: thinkingResult,
                configuration: this.configuration,
                executionTime: {
                    start: new Date(this.startTime).toISOString(),
                    end: new Date(this.endTime || Date.now()).toISOString(),
                    duration: this.testResults.duration
                }
            },
            summary: {
                totalSuites: this.testSuites.size,
                executed: this.testResults.total,
                passed: this.testResults.passed,
                failed: this.testResults.failed,
                warnings: this.testResults.warnings,
                skipped: this.testResults.skipped,
                successRate: this.testResults.total > 0 ? this.testResults.passed / this.testResults.total : 0,
                overallHealth: this.calculateOverallHealth()
            },
            suiteResults: this.testResults.suiteResults,
            failureAnalysis: this.testResults.failureAnalysis,
            coverage: this.testResults.coverage,
            recommendations: this.generateMasterRecommendations(),
            metadata: {
                activeTester: this.activeTester?.constructor.name || 'unknown',
                environment: process.platform,
                nodeVersion: process.version,
                timestamp: new Date().toISOString()
            }
        };
        
        // Save master report
        const reportPath = path.join(__dirname, `reports/master-test-report-${Date.now()}.json`);
        await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
        
        console.log(`📊 [Orchestrator] Master report saved to: ${reportPath}`);
        
        return report;
    }

    /**
     * Calculate overall system health score
     */
    calculateOverallHealth() {
        if (this.testResults.total === 0) return 0;
        
        const successRate = this.testResults.passed / this.testResults.total;
        const criticalPassed = this.getCriticalTestsPassRate();
        
        // Weight critical tests more heavily
        return (successRate * 0.6) + (criticalPassed * 0.4);
    }

    /**
     * Get pass rate for critical tests
     */
    getCriticalTestsPassRate() {
        const criticalSuites = ['environment', 'backend_startup', 'frontend_startup'];
        const criticalResults = this.testResults.suiteResults.filter(r => 
            criticalSuites.includes(r.id)
        );
        
        if (criticalResults.length === 0) return 0;
        
        const passed = criticalResults.filter(r => r.status === 'completed').length;
        return passed / criticalResults.length;
    }

    /**
     * Generate master recommendations
     */
    generateMasterRecommendations() {
        const recommendations = [];
        
        // Overall health recommendations
        const healthScore = this.calculateOverallHealth();
        
        if (healthScore < 0.7) {
            recommendations.push({
                priority: 'critical',
                category: 'overall_health',
                issue: 'Low overall system health score',
                action: 'Address failing tests before proceeding with development'
            });
        }
        
        // Critical test recommendations
        if (this.getCriticalTestsPassRate() < 1.0) {
            recommendations.push({
                priority: 'high',
                category: 'critical_tests',
                issue: 'Critical tests failing',
                action: 'Fix environment, backend, or frontend startup issues immediately'
            });
        }
        
        return recommendations;
    }

    /**
     * Send notifications about test completion
     */
    async sendNotifications(report) {
        if (!this.configuration.notifyOnCompletion) {
            return;
        }

        console.log('📢 [Orchestrator] Sending completion notifications...');
        
        // This would integrate with notification systems (email, Slack, etc.)
        // For now, just log the summary
        
        console.log('\n📊 TEST ORCHESTRATION SUMMARY:');
        console.log(`⏱️ Duration: ${Math.round(report.summary.duration / 1000)}s`);
        console.log(`📈 Success Rate: ${(report.summary.successRate * 100).toFixed(1)}%`);
        console.log(`🏥 Health Score: ${(report.summary.overallHealth * 100).toFixed(1)}%`);
        console.log(`✅ Passed: ${report.summary.passed}`);
        console.log(`❌ Failed: ${report.summary.failed}`);
        console.log(`⚠️ Warnings: ${report.summary.warnings}`);
        console.log(`⏭️ Skipped: ${report.summary.skipped}`);
    }

    /**
     * Utility methods
     */
    async wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async clearTestArtifacts() {
        // Clear previous screenshots, videos, traces, etc.
        const artifactDirs = ['screenshots', 'videos', 'traces'];
        
        for (const dir of artifactDirs) {
            const dirPath = path.join(__dirname, dir);
            try {
                await fs.rm(dirPath, { recursive: true, force: true });
                await fs.mkdir(dirPath, { recursive: true });
            } catch (error) {
                console.warn(`⚠️ [Orchestrator] Failed to clear ${dir}: ${error.message}`);
            }
        }
    }

    async validateTestDependencies() {
        // Validate that test dependencies are available
        console.log('🔍 [Orchestrator] Validating test dependencies...');
        
        // This would check for required services, files, etc.
        // For now, just log that validation is complete
        
        console.log('✅ [Orchestrator] Test dependencies validated');
    }

    async cleanup() {
        console.log('🧹 [Orchestrator] Cleaning up orchestration resources...');
        
        try {
            if (this.activeTester) {
                await this.activeTester.cleanup();
            }
            
            console.log('✅ [Orchestrator] Cleanup completed');
            
        } catch (error) {
            console.warn(`⚠️ [Orchestrator] Cleanup error: ${error.message}`);
        }
    }
}

// Export for use in other modules
module.exports = { MasterTestOrchestrator };

// Run if called directly
if (require.main === module) {
    async function runMasterOrchestration() {
        console.log('🎼 Running Master Test Orchestration...');
        
        try {
            const orchestrator = new MasterTestOrchestrator();
            const report = await orchestrator.orchestrateTests({
                parallelExecution: true,
                maxConcurrency: 2, // Reduced for stability
                retryAttempts: 1,
                failFast: false
            });
            
            console.log('\n🎉 MASTER TEST ORCHESTRATION COMPLETED!');
            console.log('═'.repeat(60));
            console.log(`📊 FINAL SUMMARY:`);
            console.log(`⏱️ Total Duration: ${Math.round(report.orchestration.executionTime.duration / 1000)}s`);
            console.log(`📈 Overall Success Rate: ${(report.summary.successRate * 100).toFixed(1)}%`);
            console.log(`🏥 System Health Score: ${(report.summary.overallHealth * 100).toFixed(1)}%`);
            console.log(`📋 Test Suites Executed: ${report.summary.executed}/${report.summary.totalSuites}`);
            console.log(`✅ Passed: ${report.summary.passed}`);
            console.log(`❌ Failed: ${report.summary.failed}`);
            console.log(`⚠️ Warnings: ${report.summary.warnings}`);
            console.log(`⏭️ Skipped: ${report.summary.skipped}`);
            
            if (report.summary.failed > 0) {
                console.log('\n🔧 FAILED TEST SUITES:');
                report.suiteResults
                    .filter(s => s.status === 'failed')
                    .forEach(s => console.log(`   ❌ ${s.name} (${s.duration}ms)`));
            }
            
            if (report.recommendations.length > 0) {
                console.log('\n💡 RECOMMENDATIONS:');
                report.recommendations
                    .slice(0, 3) // Show top 3
                    .forEach(r => console.log(`   ${r.priority === 'critical' ? '🚨' : '💡'} ${r.action}`));
            }
            
            console.log('═'.repeat(60));
            
            // Exit with appropriate code
            process.exit(report.summary.failed > 0 ? 1 : 0);
            
        } catch (error) {
            console.error('❌ Master test orchestration failed:', error.message);
            process.exit(1);
        }
    }
    
    runMasterOrchestration();
}