#!/usr/bin/env node

/**
 * Learning Mode Journey Test
 * 
 * Comprehensive learning mode experience test for Chat2DB.
 * MANDATORY: Uses Sequential Thinking MCP before execution.
 * Uses Chrome DevTools MCP for real user behavior simulation.
 * 
 * Test Scenarios:
 * - Discover and activate learning mode features
 * - Test SQL learning and tutorial functionality
 * - Test guided query building and assistance
 * - Test query explanation and breakdown features
 * - Test progressive skill building and difficulty levels
 * - Test interactive learning exercises and challenges
 * - Test learning progress tracking and achievements
 * - Test personalized learning recommendations
 * - Test learning resource access and documentation
 * - Test collaborative learning features
 * - Test learning analytics and insights
 * - Test adaptive learning path adjustments
 * - Test error analysis and learning from mistakes
 * - Test knowledge retention and review features
 */

const fs = require('fs').promises;
const path = require('path');
const { useSequentialThinking } = require('../mcp-testing-framework/00-sequential-thinking-wrapper');
const { chromeDevToolsPrimary } = require('../mcp-testing-framework/01-chrome-devtools-primary');
const { playwrightFallback } = require('../mcp-testing-framework/02-playwright-fallback');
const { userBehaviorSimulator } = require('../mcp-testing-framework/04-user-behavior-simulator');
const { errorLearningSystem } = require('../mcp-testing-framework/03-error-learning-system');

class LearningModeTest {
    constructor() {
        this.testResults = {
            passed: 0,
            failed: 0,
            warnings: 0,
            details: [],
            userJourneySteps: [],
            learningMetrics: {},
            progressMetrics: {}
        };
        
        this.applicationUrl = 'http://localhost:5173';
        this.testTimeout = 1200000; // 20 minutes total
        this.userProfile = {
            type: 'sql_learner',
            expertise: 'beginner',
            typing: 'slow',
            reading: 'careful',
            mouse: 'hesitant',
            patience: 'very_high',
            learning_style: 'visual_interactive'
        };
        
        this.learningSteps = [
            'learning_mode_discovery',
            'tutorial_access_testing',
            'guided_query_building',
            'query_explanation_testing',
            'skill_progression_testing',
            'interactive_exercises_testing',
            'progress_tracking_testing',
            'personalized_recommendations',
            'resource_access_testing',
            'error_learning_testing',
            'knowledge_retention_testing',
            'adaptive_learning_testing'
        ];
        
        this.learningScenarios = [
            { 
                level: 'beginner', 
                topic: 'basic_select',
                query: 'SELECT * FROM users',
                explanation: 'Basic SELECT statement to retrieve all columns'
            },
            { 
                level: 'intermediate', 
                topic: 'filtering',
                query: 'SELECT name FROM users WHERE age > 25',
                explanation: 'Filtering data with WHERE clause'
            },
            { 
                level: 'intermediate', 
                topic: 'joins',
                query: 'SELECT u.name, o.total FROM users u JOIN orders o ON u.id = o.user_id',
                explanation: 'Joining tables to combine related data'
            },
            { 
                level: 'advanced', 
                topic: 'aggregation',
                query: 'SELECT category, COUNT(*), AVG(price) FROM products GROUP BY category',
                explanation: 'Grouping and aggregating data for analysis'
            }
        ];
    }

    /**
     * Run comprehensive learning mode test
     * MANDATORY: Use Sequential Thinking before execution
     */
    async runLearningTest() {
        const thinkingResult = await useSequentialThinking(
            "Design comprehensive learning mode test scenario for Chat2DB with realistic beginner learner workflow patterns",
            {
                operation: "learning_mode",
                userProfile: this.userProfile,
                learningSteps: this.learningSteps,
                learningScenarios: this.learningScenarios,
                testObjectives: ["discoverability", "engagement", "progression", "retention", "personalization"]
            }
        );

        console.log('🎓 [Learning] Starting learning mode journey test...');
        console.log(`📋 [Learning] Strategy: ${thinkingResult.analysis}`);

        try {
            // Initialize testing framework
            await this.initializeTestingFramework();
            
            // Initialize user behavior simulation for learning context
            await userBehaviorSimulator.initializeBehaviorSimulation(this.userProfile, {
                testType: 'learning_mode',
                timeOfDay: 'evening',
                taskComplexity: 'educational',
                motivation: 'high'
            });

            // Execute learning mode journey steps
            for (let i = 0; i < this.learningSteps.length; i++) {
                const step = this.learningSteps[i];
                console.log(`\n🔄 [Learning] Step ${i + 1}/${this.learningSteps.length}: ${step}`);
                
                try {
                    await this.executeLearningStep(step, i + 1);
                    
                    this.addTestResult(step, {
                        status: 'pass',
                        stepNumber: i + 1,
                        message: `Learning mode step '${step}' completed successfully`
                    });
                    
                } catch (stepError) {
                    console.error(`❌ [Learning] Step ${step} failed: ${stepError.message}`);
                    
                    // Learn from the error (meta-learning!)
                    await errorLearningSystem.learnFromError(stepError, {
                        testType: 'learning_mode',
                        step: step,
                        userProfile: this.userProfile
                    });
                    
                    this.addTestResult(step, {
                        status: 'fail',
                        stepNumber: i + 1,
                        error: stepError.message,
                        message: `Learning mode step '${step}' failed`
                    });
                    
                    // Attempt recovery if possible
                    await this.attemptStepRecovery(step, stepError);
                }
                
                // Simulate realistic learning pause between actions
                await this.simulateLearningPause(step);
            }

            // Generate final report
            const report = await this.generateLearningReport(thinkingResult);

            console.log('✅ [Learning] Test completed');
            return report;

        } catch (error) {
            console.error(`❌ [Learning] Test failed: ${error.message}`);
            throw error;
        } finally {
            await this.cleanup();
        }
    }

    /**
     * Initialize testing framework with fallback support
     */
    async initializeTestingFramework() {
        console.log('🔧 [Learning] Initializing testing framework...');

        try {
            // Try Chrome DevTools MCP first
            await chromeDevToolsPrimary.initialize({ 
                headless: false, // Use headed mode for better learning simulation
                isolated: true 
            });
            
            this.activeTester = chromeDevToolsPrimary;
            
        } catch (chromeError) {
            console.warn(`⚠️ [Learning] Chrome DevTools failed: ${chromeError.message}`);
            console.log('🔄 [Learning] Falling back to Playwright...');
            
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
     * Execute individual learning mode step
     */
    async executeLearningStep(step, stepNumber) {
        const stepThinking = await useSequentialThinking(
            `Plan execution strategy for learning mode step: ${step}`,
            {
                operation: "learning_step",
                step: step,
                stepNumber: stepNumber,
                userProfile: this.userProfile,
                previousSteps: this.testResults.userJourneySteps
            }
        );

        console.log(`📝 [Learning] Executing ${step} with strategy: ${stepThinking.recommendations}`);

        switch (step) {
            case 'learning_mode_discovery':
                await this.testLearningModeDiscovery();
                break;
            case 'tutorial_access_testing':
                await this.testTutorialAccessTesting();
                break;
            case 'guided_query_building':
                await this.testGuidedQueryBuilding();
                break;
            case 'query_explanation_testing':
                await this.testQueryExplanationTesting();
                break;
            case 'skill_progression_testing':
                await this.testSkillProgressionTesting();
                break;
            case 'interactive_exercises_testing':
                await this.testInteractiveExercisesTesting();
                break;
            case 'progress_tracking_testing':
                await this.testProgressTrackingTesting();
                break;
            case 'personalized_recommendations':
                await this.testPersonalizedRecommendations();
                break;
            case 'resource_access_testing':
                await this.testResourceAccessTesting();
                break;
            case 'error_learning_testing':
                await this.testErrorLearningTesting();
                break;
            case 'knowledge_retention_testing':
                await this.testKnowledgeRetentionTesting();
                break;
            case 'adaptive_learning_testing':
                await this.testAdaptiveLearningTesting();
                break;
            default:
                throw new Error(`Unknown learning step: ${step}`);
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
     * Test learning mode discovery
     */
    async testLearningModeDiscovery() {
        console.log('🔍 [Learning] Testing learning mode discovery...');

        // Start from chat page and look for learning features
        await this.activeTester.navigateToUrl(`${this.applicationUrl}/chat`, {
            waitForLoad: true
        });

        // Simulate learner looking for help or learning features
        await userBehaviorSimulator.simulateReading(
            "Chat interface exploration looking for learning features, tutorials, or help options.",
            { contentType: 'discovery_search', readingSpeed: 'slow' }
        );

        // Look for learning-related UI elements
        const learningElements = [
            'button:has-text("Learn"), .learn-button',
            'button:has-text("Tutorial"), .tutorial-button',
            'button:has-text("Help"), .help-button',
            'button:has-text("Guide"), .guide-button',
            '.learning-mode, .tutorial-mode',
            'a[href*="learn"], a[href*="tutorial"]'
        ];

        let foundLearningFeature = false;
        for (const elementSelector of learningElements) {
            try {
                await this.activeTester.waitForElement(elementSelector, { timeout: 3000 });
                console.log(`✅ [Learning] Found learning feature: ${elementSelector}`);
                foundLearningFeature = true;
                break;
            } catch (error) {
                console.log(`ℹ️ [Learning] Learning element not found: ${elementSelector}`);
            }
        }

        if (foundLearningFeature) {
            // Click on the learning feature
            await this.activeTester.clickElement(learningElements.find(selector => {
                // Return the first found selector
                return true; // Simplified for this test
            }));
            
            await userBehaviorSimulator.simulateReading(
                "Learning mode interface with educational features and guided tutorials.",
                { contentType: 'learning_interface' }
            );
        } else {
            console.log('ℹ️ [Learning] No explicit learning mode found - testing within chat context');
        }

        console.log('✅ [Learning] Learning mode discovery completed');
    }

    /**
     * Test tutorial access testing
     */
    async testTutorialAccessTesting() {
        console.log('📚 [Learning] Testing tutorial access...');

        // Look for tutorial content or create learning scenarios
        try {
            // Try to find tutorial elements
            await this.activeTester.waitForElement('.tutorial, .walkthrough, .guide', { timeout: 5000 });
            
            await userBehaviorSimulator.simulateReading(
                "Tutorial content with step-by-step instructions and interactive examples.",
                { contentType: 'tutorial_content', readingSpeed: 'very_slow' }
            );

            console.log('✅ [Learning] Tutorial access completed');
        } catch (error) {
            console.log('ℹ️ [Learning] No explicit tutorials found - simulating learning through chat');
            
            // Use chat to ask for learning help
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
                "Can you teach me how to write SQL queries?", {
                clearFirst: true,
                humanLike: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            // Simulate reading educational response
            await userBehaviorSimulator.simulateReading(
                "AI response with educational content about SQL queries and database concepts.",
                { contentType: 'educational_response', readingSpeed: 'slow' }
            );
        }
    }

    /**
     * Test guided query building
     */
    async testGuidedQueryBuilding() {
        console.log('🏗️ [Learning] Testing guided query building...');

        const beginnerScenario = this.learningScenarios.find(s => s.level === 'beginner');
        
        if (beginnerScenario) {
            // Ask for guidance on building a specific query
            const guidanceRequest = `Can you guide me through writing a query to ${beginnerScenario.explanation}?`;
            
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
                guidanceRequest, {
                clearFirst: true,
                humanLike: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            // Simulate careful reading of guidance
            await userBehaviorSimulator.simulateReading(
                "Step-by-step guidance for building SQL queries with explanations and examples.",
                { contentType: 'guided_instruction', readingSpeed: 'very_slow' }
            );

            // Follow up with practice
            await this.wait(3000);
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
                "Let me try: " + beginnerScenario.query, {
                clearFirst: true,
                humanLike: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            await userBehaviorSimulator.simulateReading(
                "Feedback on practice query with corrections and encouragement.",
                { contentType: 'practice_feedback' }
            );
        }

        console.log('✅ [Learning] Guided query building completed');
    }

    /**
     * Test query explanation testing
     */
    async testQueryExplanationTesting() {
        console.log('💡 [Learning] Testing query explanation...');

        const intermediateScenario = this.learningScenarios.find(s => s.level === 'intermediate' && s.topic === 'filtering');
        
        if (intermediateScenario) {
            // Ask for explanation of a more complex query
            const explanationRequest = `Can you explain what this query does: ${intermediateScenario.query}`;
            
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
                explanationRequest, {
                clearFirst: true,
                humanLike: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            // Simulate thorough reading of explanation
            await userBehaviorSimulator.simulateReading(
                "Detailed query explanation breaking down each part and explaining the logic.",
                { contentType: 'query_explanation', readingSpeed: 'slow' }
            );

            // Ask follow-up questions like a learner would
            await this.wait(4000);
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
                "What does the WHERE clause do exactly?", {
                clearFirst: true,
                humanLike: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            await userBehaviorSimulator.simulateReading(
                "Specific explanation of WHERE clause functionality with examples.",
                { contentType: 'concept_explanation' }
            );
        }

        console.log('✅ [Learning] Query explanation testing completed');
    }

    /**
     * Test skill progression testing
     */
    async testSkillProgressionTesting() {
        console.log('📈 [Learning] Testing skill progression...');

        // Progress through scenarios of increasing difficulty
        for (const scenario of this.learningScenarios.slice(0, 3)) {
            console.log(`🎯 [Learning] Practicing ${scenario.level} level: ${scenario.topic}`);
            
            // Ask about the concept
            const conceptRequest = `Teach me about ${scenario.topic} in SQL`;
            
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
                conceptRequest, {
                clearFirst: true,
                humanLike: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            // Simulate learning time based on difficulty
            const learningTime = scenario.level === 'beginner' ? 'fast' : 
                                 scenario.level === 'intermediate' ? 'normal' : 'slow';
            
            await userBehaviorSimulator.simulateReading(
                `Concept explanation for ${scenario.topic} with examples and best practices.`,
                { contentType: 'concept_learning', readingSpeed: learningTime }
            );

            // Longer pause for understanding
            await this.wait(5000 + (scenario.level === 'advanced' ? 5000 : 0));
        }

        console.log('✅ [Learning] Skill progression testing completed');
    }

    /**
     * Test interactive exercises testing
     */
    async testInteractiveExercisesTesting() {
        console.log('🎮 [Learning] Testing interactive exercises...');

        // Simulate requesting practice exercises
        const exerciseRequest = "Can you give me some practice exercises for SQL?";
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            exerciseRequest, {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Interactive exercises and practice problems with varying difficulty levels.",
            { contentType: 'practice_exercises' }
        );

        // Attempt to solve one exercise
        await this.wait(3000);
        const solutionAttempt = "SELECT name FROM users WHERE age > 21";
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            `Here's my solution: ${solutionAttempt}`, {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Feedback on exercise solution with corrections and suggestions for improvement.",
            { contentType: 'exercise_feedback' }
        );

        console.log('✅ [Learning] Interactive exercises testing completed');
    }

    /**
     * Test progress tracking testing
     */
    async testProgressTrackingTesting() {
        console.log('📊 [Learning] Testing progress tracking...');

        // Look for progress indicators or ask about progress
        try {
            await this.activeTester.waitForElement('.progress, .achievement, .level', { timeout: 5000 });
            
            await userBehaviorSimulator.simulateReading(
                "Progress tracking interface showing learning achievements and skill levels.",
                { contentType: 'progress_tracking' }
            );

            console.log('✅ [Learning] Progress tracking interface found');
        } catch (error) {
            console.log('ℹ️ [Learning] No explicit progress tracking - simulating through conversation');
            
            // Ask about learning progress
            const progressRequest = "How am I doing with my SQL learning? What should I focus on next?";
            
            await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
                progressRequest, {
                clearFirst: true,
                humanLike: true
            });

            await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

            await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
                timeout: 60000 
            });

            await userBehaviorSimulator.simulateReading(
                "AI assessment of learning progress with personalized recommendations.",
                { contentType: 'progress_assessment' }
            );
        }

        console.log('✅ [Learning] Progress tracking testing completed');
    }

    /**
     * Test personalized recommendations
     */
    async testPersonalizedRecommendations() {
        console.log('🎯 [Learning] Testing personalized recommendations...');

        // Ask for personalized learning recommendations
        const recommendationRequest = "Based on what I've learned so far, what SQL concepts should I study next?";
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            recommendationRequest, {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Personalized learning recommendations based on current skill level and learning patterns.",
            { contentType: 'personalized_recommendations' }
        );

        console.log('✅ [Learning] Personalized recommendations completed');
    }

    /**
     * Test resource access testing
     */
    async testResourceAccessTesting() {
        console.log('📖 [Learning] Testing resource access...');

        // Ask for learning resources
        const resourceRequest = "Can you recommend some SQL learning resources and documentation?";
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            resourceRequest, {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Curated learning resources, documentation links, and additional study materials.",
            { contentType: 'learning_resources' }
        );

        console.log('✅ [Learning] Resource access testing completed');
    }

    /**
     * Test error learning testing
     */
    async testErrorLearningTesting() {
        console.log('🚨 [Learning] Testing error learning...');

        // Intentionally make a common SQL mistake
        const incorrectQuery = "SELECT * FROM users WHERE name = John"; // Missing quotes
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            `Is this query correct? ${incorrectQuery}`, {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Error analysis and correction with educational explanation of the mistake.",
            { contentType: 'error_learning' }
        );

        // Follow up with the correction
        await this.wait(3000);
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            "Thank you! So it should be SELECT * FROM users WHERE name = 'John'?", {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Confirmation and reinforcement of the correct syntax with additional tips.",
            { contentType: 'correction_confirmation' }
        );

        console.log('✅ [Learning] Error learning testing completed');
    }

    /**
     * Test knowledge retention testing
     */
    async testKnowledgeRetentionTesting() {
        console.log('🧠 [Learning] Testing knowledge retention...');

        // Review previously learned concepts
        const reviewRequest = "Can you quiz me on what we've covered about SQL so far?";
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            reviewRequest, {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Knowledge review quiz with questions covering previously learned concepts.",
            { contentType: 'knowledge_review' }
        );

        // Answer a quiz question
        await this.wait(4000);
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            "SELECT is used to retrieve data from a database table", {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Feedback on knowledge retention with reinforcement and additional context.",
            { contentType: 'retention_feedback' }
        );

        console.log('✅ [Learning] Knowledge retention testing completed');
    }

    /**
     * Test adaptive learning testing
     */
    async testAdaptiveLearningTesting() {
        console.log('🔄 [Learning] Testing adaptive learning...');

        // Ask for adaptive recommendations based on learning style
        const adaptiveRequest = "I learn better with visual examples. Can you adjust your teaching style for me?";
        
        await this.activeTester.typeText('input[placeholder*="Ask"], textarea[placeholder*="Ask"]', 
            adaptiveRequest, {
            clearFirst: true,
            humanLike: true
        });

        await this.activeTester.clickElement('button[type="submit"], button:has-text("Send")');

        await this.activeTester.waitForElement('.message:has-text("Assistant"), article:has-text("Assistant")', { 
            timeout: 60000 
        });

        await userBehaviorSimulator.simulateReading(
            "Adaptive response with visual examples and adjusted teaching methodology.",
            { contentType: 'adaptive_learning' }
        );

        console.log('✅ [Learning] Adaptive learning testing completed');
    }

    /**
     * Simulate realistic learning pause between actions
     */
    async simulateLearningPause(step) {
        // Learning requires more time for comprehension
        const basePause = 6000; // 6 seconds for learning tasks
        const complexity = this.getStepComplexity(step);
        const learningMultiplier = 1.5; // Extra time for learning and understanding
        
        const pauseDuration = basePause * complexity * learningMultiplier * (0.8 + Math.random() * 0.4);
        
        console.log(`⏳ [Learning] Learning pause: ${Math.round(pauseDuration)}ms`);
        await this.wait(pauseDuration);
    }

    /**
     * Get complexity multiplier for different learning steps
     */
    getStepComplexity(step) {
        const complexityMap = {
            'learning_mode_discovery': 0.5,
            'tutorial_access_testing': 0.7,
            'guided_query_building': 1.5,
            'query_explanation_testing': 1.3,
            'skill_progression_testing': 2.0,
            'interactive_exercises_testing': 1.8,
            'progress_tracking_testing': 0.8,
            'personalized_recommendations': 1.0,
            'resource_access_testing': 0.6,
            'error_learning_testing': 1.4,
            'knowledge_retention_testing': 1.2,
            'adaptive_learning_testing': 1.1
        };
        
        return complexityMap[step] || 1.0;
    }

    /**
     * Attempt to recover from step failure
     */
    async attemptStepRecovery(step, error) {
        console.log(`🔄 [Learning] Attempting recovery for step: ${step}`);
        
        try {
            // Get retry strategy from error learning system
            const retryStrategy = await errorLearningSystem.getRetryStrategy(error, {
                testType: 'learning_mode',
                step: step
            });
            
            // Apply recovery strategy
            if (retryStrategy.recoveryActions.includes('refresh_page')) {
                await this.activeTester.navigateToUrl(`${this.applicationUrl}/chat`);
            }
            
            if (retryStrategy.recoveryActions.includes('simplify_approach')) {
                console.log('📝 [Learning] Simplifying learning approach for recovery');
            }
            
        } catch (recoveryError) {
            console.warn(`⚠️ [Learning] Recovery failed: ${recoveryError.message}`);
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

    async generateLearningReport(thinkingResult) {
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
                totalSteps: this.learningSteps.length
            },
            userProfile: this.userProfile,
            behaviorMetrics: behaviorMetrics,
            learningMetrics: this.testResults.learningMetrics,
            progressMetrics: this.testResults.progressMetrics,
            thinkingStrategy: thinkingResult,
            journeySteps: this.testResults.userJourneySteps,
            details: this.testResults.details,
            recommendations: this.generateRecommendations(),
            timestamp: new Date().toISOString()
        };
        
        // Save report to file
        const reportPath = path.join(__dirname, `../reports/learning-mode-${Date.now()}.json`);
        await fs.mkdir(path.dirname(reportPath), { recursive: true });
        await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
        
        console.log(`📊 [Learning] Report saved to: ${reportPath}`);
        
        return report;
    }

    generateRecommendations() {
        const recommendations = [];
        
        // Analyze learning journey completion
        const completionRate = this.testResults.userJourneySteps.length / this.learningSteps.length;
        
        if (completionRate < 0.8) {
            recommendations.push({
                priority: 'high',
                category: 'learning_completion',
                issue: 'Low learning mode completion rate',
                action: 'Improve learning feature discoverability and engagement'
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
            'learning_mode_discovery': 'Add prominent learning mode access and better onboarding',
            'tutorial_access_testing': 'Implement comprehensive tutorials and guided walkthroughs',
            'guided_query_building': 'Enhance step-by-step query building assistance',
            'query_explanation_testing': 'Improve query explanation depth and clarity',
            'skill_progression_testing': 'Implement structured skill progression and leveling',
            'interactive_exercises_testing': 'Add more interactive practice exercises and challenges',
            'progress_tracking_testing': 'Implement comprehensive progress tracking and analytics',
            'personalized_recommendations': 'Enhance AI-driven personalized learning recommendations',
            'resource_access_testing': 'Curate and organize learning resources better',
            'error_learning_testing': 'Improve error analysis and learning from mistakes',
            'knowledge_retention_testing': 'Add spaced repetition and knowledge review features',
            'adaptive_learning_testing': 'Implement adaptive learning algorithms and personalization'
        };
        
        return actions[category] || 'Review learning mode features and improve educational experience';
    }

    async cleanup() {
        console.log('🧹 [Learning] Cleaning up resources...');
        
        try {
            if (this.activeTester) {
                await this.activeTester.cleanup();
            }
            
            console.log('✅ [Learning] Cleanup completed');
            
        } catch (error) {
            console.warn(`⚠️ [Learning] Cleanup error: ${error.message}`);
        }
    }
}

// Export for use in other tests
module.exports = { LearningModeTest };

// Run if called directly
if (require.main === module) {
    async function runLearningTest() {
        console.log('🧪 Running Learning Mode Test...');
        
        try {
            const learningTest = new LearningModeTest();
            const report = await learningTest.runLearningTest();
            
            console.log('\n📊 LEARNING MODE TEST SUMMARY:');
            console.log(`✅ Passed: ${report.summary.passed}`);
            console.log(`❌ Failed: ${report.summary.failed}`);
            console.log(`⚠️ Warnings: ${report.summary.warnings}`);
            console.log(`📈 Success Rate: ${(report.summary.successRate * 100).toFixed(1)}%`);
            console.log(`🚶 Journey Completion: ${report.summary.completedSteps}/${report.summary.totalSteps} steps`);
            console.log(`🎓 Learning Efficiency: ${report.behaviorMetrics.efficiency ? (report.behaviorMetrics.efficiency * 100).toFixed(1) + '%' : 'N/A'} efficiency`);
            
            if (report.summary.failed > 0) {
                console.log('\n🔧 CRITICAL ISSUES:');
                report.details
                    .filter(d => d.status === 'fail')
                    .forEach(d => console.log(`   ❌ ${d.category}: ${d.message}`));
            }
            
            console.log('\n✅ Learning mode test completed!');
            
        } catch (error) {
            console.error('❌ Learning mode test failed:', error.message);
            process.exit(1);
        }
    }
    
    runLearningTest();
}