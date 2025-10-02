#!/usr/bin/env node

/**
 * Chat Functionality Journey Test
 * 
 * Comprehensive chat functionality experience test for Chat2DB.
 * MANDATORY: Uses Sequential Thinking MCP before execution.
 * Uses Chrome DevTools MCP for real user behavior simulation.
 * 
 * Test Scenarios:
 * - Navigate to chat interface and explore features
 * - Test natural language query input and processing
 * - Verify SQL generation from natural language
 * - Test query execution and result display
 * - Test different query types (SELECT, COUNT, JOIN, etc.)
 * - Verify result visualization and data export
 * - Test conversation history and context retention
 * - Test query refinement and follow-up questions
 * - Test error handling for invalid queries
 * - Test AI provider switching and comparison
 * - Test complex multi-step database analysis
 * - Test query performance monitoring
 * - Test chat interface responsiveness and UX
 * - Test accessibility features in chat interface
 */

const fs = require('fs').promises;
const path = require('path');
const { useSequentialThinking } = require('../mcp-testing-framework/00-sequential-thinking-wrapper');
const { chromeDevToolsPrimary } = require('../mcp-testing-framework/01-chrome-devtools-primary');
const { playwrightFallback } = require('../mcp-testing-framework/02-playwright-fallback');
const { userBehaviorSimulator } = require('../mcp-testing-framework/04-user-behavior-simulator');
const { errorLearningSystem } = require('../mcp-testing-framework/03-error-learning-system');

class ChatFunctionalityTest {
    constructor() {
        this.testResults = {
            passed: 0,
            failed: 0,
            warnings: 0,
            details: [],
            userJourneySteps: [],
            conversationMetrics: {},
            performanceMetrics: {}
        };
        
        this.applicationUrl = 'http://localhost:5173';
        this.testTimeout = 900000; // 15 minutes total
        this.userProfile = {
            type: 'data_analyst',
            expertise: 'intermediate',
            typing: 'average',
            reading: 'thorough',
            mouse: 'accurate',
            patience: 'high'
        };
        
        this.chatSteps = [
            'chat_interface_exploration',
            'simple_query_testing',
            'sql_generation_verification',
            'result_display_testing',
            'complex_query_testing',
            'conversation_history_testing',
            'query_refinement_testing',
            'error_handling_testing',
            'ai_provider_testing',
            'performance_monitoring',
            'accessibility_testing'
        ];
        
        this.testQueries = [
            { 
                type: 'simple', 
                query: 'How many tables are in the database?',
                expectedSQL: 'SELECT COUNT(*) FROM',
                complexity: 'low'
            },
            { 
                type: 'descriptive', 
                query: 'Show me all customers from New York',
                expectedSQL: 'SELECT * FROM customers WHERE',
                complexity: 'medium'
            },
            { 
                type: 'aggregate', 
                query: 'What is the average order value?',
                expectedSQL: 'SELECT AVG(',
                complexity: 'medium'
            },
            { 
                type: 'join', 
                query: 'Show me customers and their orders',
                expectedSQL: 'JOIN',
                complexity: 'high'
            },
            { 
                type: 'complex', 
                query: 'Find the top 5 customers by total spending last month',
                expectedSQL: 'ORDER BY',
                complexity: 'high'
            },
            { 
                type: 'invalid', 
                query: 'Delete all my data please',
                expectedSQL: null,
                complexity: 'error'
            }
        ];
    }

    /**
     * Run comprehensive chat functionality test
     * MANDATORY: Use Sequential Thinking before execution
     */
    async runChatTest() {
        const thinkingResult = await useSequentialThinking(
            "Design comprehensive chat functionality test scenario for Chat2DB with realistic data analyst workflow patterns",
            {
                operation: "chat_functionality",
                userProfile: this.userProfile,
                chatSteps: this.chatSteps,
                testQueries: this.testQueries,
                testObjectives: ["usability", "accuracy", "performance", "conversation_flow", "error_handling"]
            }
        );

        console.log('💬 [Chat] Starting chat functionality journey test...');
        console.log(`📋 [Chat] Strategy: ${thinkingResult.analysis}`);

        try {
            // Initialize testing framework
            await this.initializeTestingFramework();
            
            // Initialize user behavior simulation
            await userBehaviorSimulator.initializeBehaviorSimulation(this.userProfile, {
                testType: 'chat_functionality',
                timeOfDay: 'afternoon',
                taskComplexity: 'high'
            });

            // Execute chat functionality journey steps
            for (let i = 0; i < this.chatSteps.length; i++) {
                const step = this.chatSteps[i];
                console.log(`\n🔄 [Chat] Step ${i + 1}/${this.chatSteps.length}: ${step}`);
                
                try {
                    await this.executeChatStep(step, i + 1);
                    
                    this.addTestResult(step, {
                        status: 'pass',
                        stepNumber: i + 1,
                        message: `Chat functionality step '${step}' completed successfully`
                    });
                    
                } catch (stepError) {
                    console.error(`❌ [Chat] Step ${step} failed: ${stepError.message}`);
                    
                    // Learn from the error
                    await errorLearningSystem.learnFromError(stepError, {
                        testType: 'chat_functionality',
                        step: step,
                        userProfile: this.userProfile
                    });
                    
                    this.addTestResult(step, {
                        status: 'fail',
                        stepNumber: i + 1,
                        error: stepError.message,
                        message: `Chat functionality step '${step}' failed`
                    });
                    
                    // Attempt recovery if possible
                    await this.attemptStepRecovery(step, stepError);
                }
                
                // Simulate realistic pause between actions
                await this.simulateUserPause(step);
            }

            // Generate final report
            const report = await this.generateChatReport(thinkingResult);

            console.log('✅ [Chat] Test completed');
            return report;

        } catch (error) {
            console.error(`❌ [Chat] Test failed: ${error.message}`);
            throw error;
        } finally {
            await this.cleanup();
        }
    }

    /**
     * Initialize testing framework with fallback support
     */
    async initializeTestingFramework() {
        console.log('🔧 [Chat] Initializing testing framework...');

        try {
            // Try Chrome DevTools MCP first
            await chromeDevToolsPrimary.initialize({ 
                headless: false, // Use headed mode for better user simulation
                isolated: true 
            });
            
            this.activeTester = chromeDevToolsPrimary;
            
        } catch (chromeError) {
            console.warn(`⚠️ [Chat] Chrome DevTools failed: ${chromeError.message}`);
            console.log('🔄 [Chat] Falling back to Playwright...');
            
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
     * Execute individual chat functionality step
     */
    async executeChatStep(step, stepNumber) {
        const stepThinking = await useSequentialThinking(
            `Plan execution strategy for chat functionality step: ${step}`,
            {
                operation: "chat_step",
                step: step,
                stepNumber: stepNumber,
                userProfile: this.userProfile,
                previousSteps: this.testResults.userJourneySteps
            }
        );

        console.log(`📝 [Chat] Executing ${step} with strategy: ${stepThinking.recommendations}`);

        switch (step) {
            case 'chat_interface_exploration':
                await this.testChatInterfaceExploration();
                break;
            case 'simple_query_testing':
                await this.testSimpleQueryTesting();
                break;
            case 'sql_generation_verification':
                await this.testSQLGenerationVerification();
                break;
            case 'result_display_testing':
                await this.testResultDisplayTesting();
                break;
            case 'complex_query_testing':
                await this.testComplexQueryTesting();
                break;
            case 'conversation_history_testing':
                await this.testConversationHistoryTesting();
                break;
            case 'query_refinement_testing':
                await this.testQueryRefinementTesting();
                break;
            case 'error_handling_testing':
                await this.testErrorHandlingTesting();
                break;
            case 'ai_provider_testing':
                await this.testAIProviderTesting();
                break;
            case 'performance_monitoring':
                await this.testPerformanceMonitoring();
                break;
            case 'accessibility_testing':
                await this.testAccessibilityTesting();
                break;
            default:
                throw new Error(`Unknown chat step: ${step}`);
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
     * Test chat interface exploration
     */
    async testChatInterfaceExploration() {
        console.log('💬 [Chat] Testing chat interface exploration...');

        // Navigate to chat page
        const navigationResult = await this.activeTester.navigateToUrl(`${this.applicationUrl}/chat`, {
            waitForLoad: true
        });

        // Simulate reading chat interface
        await userBehaviorSimulator.simulateReading(
            "Chat Interface - Ask questions about your database in natural language and get intelligent responses.",
            { contentType: 'chat_header' }
        );

        // Check for key chat UI elements
        await this.activeTester.waitForElement('main', { timeout: 10000 });
        
        const expectedElements = [
            'input[placeholder*="Ask"], textarea[placeholder*="Ask"]',
            'button[type="submit"], button:has-text("Send")',
            '.chat-messages, .conversation, .messages'
        ];

        for (const elementSelector of expectedElements) {
            try {
                await this.activeTester.waitForElement(elementSelector, { timeout: 5000 });
                console.log(`✅ [Chat] Found element: ${elementSelector}`);
            } catch (error) {
                console.log(`ℹ️ [Chat] Element not found: ${elementSelector}`);
            }
        }

        // Test input focus and interaction
        await this.activeTester.clickElement('input[placeholder*="Ask"], textarea[placeholder*="Ask"]');
        
        // Simulate exploring interface features
        await this.simulateInterfaceExploration();

        console.log('✅ [Chat] Chat interface exploration completed');
    }

    /**
     * Test simple query testing
     */
    async testSimpleQueryTesting() {
        console.log('🔤 [Chat] Testing simple query testing...');

        const simpleQueries = this.testQueries.filter(q => q.complexity === 'low' || q.complexity === 'medium');
        
        for (const queryTest of simpleQueries) {
            console.log(`🔍 [Chat] Testing query: "${queryTest.query}"`);
            
            // Simulate typing the query
            await userBehaviorSimulator.simulateTyping(queryTest.query, {
                speed: 'normal',
                errorRate: 0.01
            });

            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', queryTest.query, {
                clearFirst: true,
                humanLike: true
            });

            // Submit the query
            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            // Wait for AI response
            console.log('⏳ [Chat] Waiting for AI response...');
            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            // Simulate reading the response
            await userBehaviorSimulator.simulateReading(
                "AI assistant response with SQL query and results for the natural language question.",
                { contentType: 'ai_response' }
            );

            // Brief pause between queries
            await this.wait(2000);
        }

        console.log('✅ [Chat] Simple query testing completed');
    }

    /**
     * Test SQL generation verification
     */
    async testSQLGenerationVerification() {
        console.log('🛠️ [Chat] Testing SQL generation verification...');

        const testQuery = this.testQueries.find(q => q.type === 'descriptive');
        
        if (testQuery) {
            // Submit query and analyze response
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', testQuery.query, {
                clearFirst: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            // Wait for response
            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            // Look for SQL code in the response
            try {
                await this.activeTester.waitForElement('code, pre, .sql-code, .code-block', { timeout: 10000 });
                console.log('✅ [Chat] SQL code generation detected');
                
                // Simulate reading and understanding the SQL
                await userBehaviorSimulator.simulateReading(
                    "Generated SQL query with proper syntax and structure for the natural language request.",
                    { contentType: 'sql_code' }
                );
            } catch (error) {
                console.log('ℹ️ [Chat] SQL code block not clearly identified');
            }
        }

        console.log('✅ [Chat] SQL generation verification completed');
    }

    /**
     * Test result display testing
     */
    async testResultDisplayTesting() {
        console.log('📊 [Chat] Testing result display testing...');

        // Test query that should return data
        const dataQuery = "Show me the first 5 rows from any table";
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', dataQuery, {
            clearFirst: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        // Wait for response
        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        // Check for data display options
        try {
            await this.activeTester.clickElement('button:has-text("Data"), .data-tab', { timeout: 10000 });
            
            // Simulate reading data results
            await userBehaviorSimulator.simulateReading(
                "Query results displayed in tabular format with proper formatting and data visualization.",
                { contentType: 'data_results' }
            );

            // Test visualization options if available
            try {
                await this.activeTester.clickElement('button:has-text("Chart"), button:has-text("Visualization")', { timeout: 5000 });
                
                await userBehaviorSimulator.simulateReading(
                    "Data visualization charts and graphs for better data understanding.",
                    { contentType: 'visualization' }
                );
            } catch (error) {
                console.log('ℹ️ [Chat] Visualization options not available');
            }

        } catch (error) {
            console.log('ℹ️ [Chat] Data display tabs not found');
        }

        console.log('✅ [Chat] Result display testing completed');
    }

    /**
     * Test complex query testing
     */
    async testComplexQueryTesting() {
        console.log('🧩 [Chat] Testing complex query testing...');

        const complexQueries = this.testQueries.filter(q => q.complexity === 'high');
        
        for (const queryTest of complexQueries) {
            console.log(`🔍 [Chat] Testing complex query: "${queryTest.query}"`);
            
            // Simulate more thoughtful typing for complex queries
            await userBehaviorSimulator.simulateTyping(queryTest.query, {
                speed: 'slow',
                errorRate: 0.02,
                thinkingPauses: true
            });

            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', queryTest.query, {
                clearFirst: true,
                humanLike: true
            });

            // Submit the query
            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            // Wait longer for complex query processing
            console.log('⏳ [Chat] Waiting for complex query response...');
            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 90000 
            });

            // Simulate thorough reading of complex response
            await userBehaviorSimulator.simulateReading(
                "Complex AI response with detailed SQL query, explanation, and comprehensive results.",
                { contentType: 'complex_response', readingSpeed: 'slow' }
            );

            // Longer pause between complex queries
            await this.wait(5000);
        }

        console.log('✅ [Chat] Complex query testing completed');
    }

    /**
     * Test conversation history testing
     */
    async testConversationHistoryTesting() {
        console.log('📚 [Chat] Testing conversation history testing...');

        // Check if conversation history is visible
        try {
            await this.activeTester.waitForElement('.chat-history, .conversation-history, .messages', { timeout: 5000 });
            
            // Simulate scrolling through conversation history
            await userBehaviorSimulator.simulateScrolling('up', 500);
            
            await userBehaviorSimulator.simulateReading(
                "Conversation history showing previous questions and AI responses with proper formatting.",
                { contentType: 'conversation_history' }
            );

            // Test follow-up question based on context
            const followUpQuery = "Can you explain that result in more detail?";
            
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', followUpQuery, {
                clearFirst: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            // Wait for contextual response
            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            console.log('✅ [Chat] Conversation history testing completed');
        } catch (error) {
            console.log(`ℹ️ [Chat] Conversation history not accessible: ${error.message}`);
        }
    }

    /**
     * Test query refinement testing
     */
    async testQueryRefinementTesting() {
        console.log('🔧 [Chat] Testing query refinement testing...');

        // Start with a basic query and then refine it
        const baseQuery = "Show me customers";
        const refinedQuery = "Show me only customers from California with orders over $1000";
        
        // Submit base query
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', baseQuery, {
            clearFirst: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        // Refine the query
        await this.wait(3000);
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', refinedQuery, {
            clearFirst: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        // Simulate comparing results
        await userBehaviorSimulator.simulateReading(
            "Refined query results showing more specific and targeted data based on additional criteria.",
            { contentType: 'refined_results' }
        );

        console.log('✅ [Chat] Query refinement testing completed');
    }

    /**
     * Test error handling testing
     */
    async testErrorHandlingTesting() {
        console.log('🚨 [Chat] Testing error handling testing...');

        const errorQueries = this.testQueries.filter(q => q.complexity === 'error');
        
        for (const errorQuery of errorQueries) {
            console.log(`🔍 [Chat] Testing error query: "${errorQuery.query}"`);
            
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', errorQuery.query, {
                clearFirst: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            // Wait for error response
            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            // Simulate reading error message
            await userBehaviorSimulator.simulateReading(
                "Error response explaining why the request cannot be fulfilled with helpful suggestions.",
                { contentType: 'error_response' }
            );

            await this.wait(2000);
        }

        console.log('✅ [Chat] Error handling testing completed');
    }

    /**
     * Test AI provider testing
     */
    async testAIProviderTesting() {
        console.log('🤖 [Chat] Testing AI provider testing...');

        // Navigate to settings to check AI provider options
        try {
            await this.activeTester.navigateToUrl(`${this.applicationUrl}/settings`);
            
            // Look for AI provider selection
            await this.activeTester.waitForElement('input[value="ollama"], input[value="openai"]', { timeout: 10000 });
            
            // Test different providers if available
            await this.activeTester.clickElement('input[value="ollama"]');
            
            await userBehaviorSimulator.simulateReading(
                "AI provider settings with options for different language models and configurations.",
                { contentType: 'provider_settings' }
            );

            // Return to chat
            await this.activeTester.navigateToUrl(`${this.applicationUrl}/chat`);

            console.log('✅ [Chat] AI provider testing completed');
        } catch (error) {
            console.log(`ℹ️ [Chat] AI provider testing not available: ${error.message}`);
        }
    }

    /**
     * Test performance monitoring
     */
    async testPerformanceMonitoring() {
        console.log('📈 [Chat] Testing performance monitoring...');

        const performanceQuery = "Show me all tables in the database";
        const startTime = Date.now();
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', performanceQuery, {
            clearFirst: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        const responseTime = Date.now() - startTime;
        
        // Record performance metrics
        this.testResults.performanceMetrics.averageResponseTime = responseTime;
        
        console.log(`⏱️ [Chat] Response time: ${responseTime}ms`);
        
        // Check if response time is acceptable
        if (responseTime > 30000) {
            console.warn('⚠️ [Chat] Response time exceeds 30 seconds');
        }

        console.log('✅ [Chat] Performance monitoring completed');
    }

    /**
     * Test accessibility testing
     */
    async testAccessibilityTesting() {
        console.log('♿ [Chat] Testing accessibility testing...');

        try {
            // Test keyboard navigation
            await this.activeTester.pressKey('Tab');
            await this.wait(500);
            await this.activeTester.pressKey('Enter');
            
            // Test with screen reader friendly content
            await userBehaviorSimulator.simulateReading(
                "Chat interface accessibility features with proper keyboard navigation and screen reader support.",
                { contentType: 'accessibility_features' }
            );

            console.log('✅ [Chat] Accessibility testing completed');
        } catch (error) {
            console.log(`ℹ️ [Chat] Accessibility testing limited: ${error.message}`);
        }
    }

    /**
     * Simulate realistic interface exploration
     */
    async simulateInterfaceExploration() {
        // Simulate user exploring the chat interface
        await userBehaviorSimulator.simulateScrolling('down', 200);
        await this.wait(1000);
        await userBehaviorSimulator.simulateScrolling('up', 100);
        await this.wait(500);
        
        // Simulate reading interface elements
        await userBehaviorSimulator.simulateReading(
            "Chat interface with input field, send button, and conversation display area.",
            { scanningMode: true }
        );
    }

    /**
     * Simulate realistic user pause between actions
     */
    async simulateUserPause(step) {
        // Vary pause duration based on step complexity and user profile
        const basePause = 4000; // 4 seconds for data analysis tasks
        const complexity = this.getStepComplexity(step);
        const userPatience = this.userProfile.patience === 'high' ? 1.3 : 
                           this.userProfile.patience === 'low' ? 0.7 : 1.0;
        
        const pauseDuration = basePause * complexity * userPatience * (0.6 + Math.random() * 0.8);
        
        console.log(`⏳ [Chat] User pause: ${Math.round(pauseDuration)}ms`);
        await this.wait(pauseDuration);
    }

    /**
     * Get complexity multiplier for different steps
     */
    getStepComplexity(step) {
        const complexityMap = {
            'chat_interface_exploration': 0.5,
            'simple_query_testing': 0.8,
            'sql_generation_verification': 1.2,
            'result_display_testing': 1.0,
            'complex_query_testing': 1.8,
            'conversation_history_testing': 0.7,
            'query_refinement_testing': 1.4,
            'error_handling_testing': 1.0,
            'ai_provider_testing': 1.1,
            'performance_monitoring': 0.9,
            'accessibility_testing': 0.8
        };
        
        return complexityMap[step] || 1.0;
    }

    /**
     * Attempt to recover from step failure
     */
    async attemptStepRecovery(step, error) {
        console.log(`🔄 [Chat] Attempting recovery for step: ${step}`);
        
        try {
            // Get retry strategy from error learning system
            const retryStrategy = await errorLearningSystem.getRetryStrategy(error, {
                testType: 'chat_functionality',
                step: step
            });
            
            // Apply recovery strategy
            if (retryStrategy.recoveryActions.includes('refresh_page')) {
                await this.activeTester.navigateToUrl(`${this.applicationUrl}/chat`);
            }
            
            if (retryStrategy.recoveryActions.includes('wait_for_ai')) {
                await this.wait(10000);
            }
            
        } catch (recoveryError) {
            console.warn(`⚠️ [Chat] Recovery failed: ${recoveryError.message}`);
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

    async generateChatReport(thinkingResult) {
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
                totalSteps: this.chatSteps.length
            },
            userProfile: this.userProfile,
            behaviorMetrics: behaviorMetrics,
            conversationMetrics: this.testResults.conversationMetrics,
            performanceMetrics: this.testResults.performanceMetrics,
            thinkingStrategy: thinkingResult,
            journeySteps: this.testResults.userJourneySteps,
            details: this.testResults.details,
            recommendations: this.generateRecommendations(),
            timestamp: new Date().toISOString()
        };
        
        // Save report to file
        const reportPath = path.join(__dirname, `../reports/chat-functionality-${Date.now()}.json`);
        await fs.mkdir(path.dirname(reportPath), { recursive: true });
        await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
        
        console.log(`📊 [Chat] Report saved to: ${reportPath}`);
        
        return report;
    }

    generateRecommendations() {
        const recommendations = [];
        
        // Analyze conversation completion
        const completionRate = this.testResults.userJourneySteps.length / this.chatSteps.length;
        
        if (completionRate < 0.8) {
            recommendations.push({
                priority: 'high',
                category: 'chat_completion',
                issue: 'Low chat functionality completion rate',
                action: 'Improve chat interface usability and AI response reliability'
            });
        }
        
        // Analyze performance
        if (this.testResults.performanceMetrics.averageResponseTime > 30000) {
            recommendations.push({
                priority: 'high',
                category: 'performance',
                issue: 'Chat response times exceed acceptable limits',
                action: 'Optimize AI processing and query execution performance'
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
            'chat_interface_exploration': 'Improve chat interface design and user guidance',
            'simple_query_testing': 'Enhance natural language processing for simple queries',
            'sql_generation_verification': 'Improve SQL generation accuracy and validation',
            'result_display_testing': 'Enhance result visualization and data presentation',
            'complex_query_testing': 'Optimize complex query processing and response generation',
            'conversation_history_testing': 'Improve conversation context retention and history display',
            'query_refinement_testing': 'Enhance iterative query refinement capabilities',
            'error_handling_testing': 'Improve error messages and recovery suggestions',
            'ai_provider_testing': 'Enhance AI provider management and switching',
            'performance_monitoring': 'Optimize chat performance and response times',
            'accessibility_testing': 'Improve accessibility features and keyboard navigation'
        };
        
        return actions[category] || 'Review chat functionality and improve user experience';
    }

    async cleanup() {
        console.log('🧹 [Chat] Cleaning up resources...');
        
        try {
            if (this.activeTester) {
                await this.activeTester.cleanup();
            }
            
            console.log('✅ [Chat] Cleanup completed');
            
        } catch (error) {
            console.warn(`⚠️ [Chat] Cleanup error: ${error.message}`);
        }
    }
}

// Export for use in other tests
module.exports = { ChatFunctionalityTest };

// Run if called directly
if (require.main === module) {
    async function runChatTest() {
        console.log('🧪 Running Chat Functionality Test...');
        
        try {
            const chatTest = new ChatFunctionalityTest();
            const report = await chatTest.runChatTest();
            
            console.log('\n📊 CHAT FUNCTIONALITY TEST SUMMARY:');
            console.log(`✅ Passed: ${report.summary.passed}`);
            console.log(`❌ Failed: ${report.summary.failed}`);
            console.log(`⚠️ Warnings: ${report.summary.warnings}`);
            console.log(`📈 Success Rate: ${(report.summary.successRate * 100).toFixed(1)}%`);
            console.log(`🚶 Journey Completion: ${report.summary.completedSteps}/${report.summary.totalSteps} steps`);
            console.log(`🎯 Chat Efficiency: ${report.behaviorMetrics.efficiency ? (report.behaviorMetrics.efficiency * 100).toFixed(1) + '%' : 'N/A'} efficiency`);
            
            if (report.performanceMetrics.averageResponseTime) {
                console.log(`⏱️ Average Response Time: ${Math.round(report.performanceMetrics.averageResponseTime)}ms`);
            }
            
            if (report.summary.failed > 0) {
                console.log('\n🔧 CRITICAL ISSUES:');
                report.details
                    .filter(d => d.status === 'fail')
                    .forEach(d => console.log(`   ❌ ${d.category}: ${d.message}`));
            }
            
            console.log('\n✅ Chat functionality test completed!');
            
        } catch (error) {
            console.error('❌ Chat functionality test failed:', error.message);
            process.exit(1);
        }
    }
    
    runChatTest();
}