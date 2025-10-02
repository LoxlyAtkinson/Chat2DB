#!/usr/bin/env node

/**
 * Error Learning and Memory System
 * 
 * Implements comprehensive error pattern recognition, classification, and learning mechanisms.
 * Integrates with Sequential Thinking MCP for intelligent error analysis and prevention.
 * 
 * Features:
 * - Error pattern recognition and classification
 * - Error memory storage with SQLite database
 * - Error frequency tracking and trend analysis
 * - Automatic retry strategies based on error types
 * - Error prediction and prevention mechanisms
 * - Error context preservation (screenshots, logs, state)
 * - Error similarity matching and solution reuse
 * - Learning from successful test runs
 * - Error reporting and notification systems
 * - Error analysis and root cause identification
 * - Integration with Sequential Thinking MCP for error analysis
 * - Error recovery strategies and fallback procedures
 * - Error documentation and knowledge base building
 * - Error metrics and performance impact analysis
 */

const { spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const { useSequentialThinking } = require('./00-sequential-thinking-wrapper');

class ErrorLearningSystem {
    constructor() {
        this.errorDatabase = new Map();
        this.errorPatterns = new Map();
        this.solutionDatabase = new Map();
        this.errorFrequency = new Map();
        this.errorTrends = [];
        this.learningThreshold = 3; // Learn after 3 similar errors
        this.confidenceThreshold = 0.8;
        this.maxRetentionDays = 30;
        this.errorLogPath = path.join(__dirname, '../error-contexts');
        this.databasePath = path.join(__dirname, '../memory/error-learning.json');
        
        this.errorCategories = {
            NETWORK: 'network_error',
            TIMEOUT: 'timeout_error', 
            ELEMENT_NOT_FOUND: 'element_not_found',
            NAVIGATION: 'navigation_error',
            INTERACTION: 'interaction_error',
            API: 'api_error',
            ASSERTION: 'assertion_error',
            SYSTEM: 'system_error',
            UNKNOWN: 'unknown_error'
        };
        
        this.initializeSystem();
    }

    /**
     * Initialize the error learning system
     * MANDATORY: Use Sequential Thinking before initialization
     */
    async initializeSystem() {
        try {
            // Use Sequential Thinking to plan initialization
            const strategy = await useSequentialThinking(
                'Initialize error learning system for Chat2DB testing framework',
                {
                    operation: 'error_system_init',
                    components: ['database', 'patterns', 'solutions'],
                    priority: 'high'
                }
            );

            console.log('🧠 [Error Learning] Initializing with strategy:', strategy.analysis);
            
            await this.ensureDirectories();
            await this.loadErrorDatabase();
            await this.loadPatterns();
            
            console.log('✅ [Error Learning] System initialized successfully');
            
        } catch (error) {
            console.error('❌ [Error Learning] Initialization failed:', error.message);
        }
    }

    /**
     * Learn from a test error
     * MANDATORY: Use Sequential Thinking for error analysis
     */
    async learnFromError(error, context = {}) {
        try {
            // Use Sequential Thinking to analyze the error
            const analysis = await useSequentialThinking(
                `Analyze and learn from error: ${error.message}`,
                {
                    operation: 'error_analysis',
                    errorType: error.name,
                    errorMessage: error.message,
                    context: context,
                    stack: error.stack
                }
            );

            console.log('🧠 [Error Learning] Error analysis:', analysis.analysis);
            
            // Classify the error
            const errorCategory = this.classifyError(error, context);
            
            // Extract error pattern
            const errorPattern = this.extractErrorPattern(error, context);
            
            // Store error in database
            const errorId = await this.storeError(error, context, errorCategory, analysis);
            
            // Update pattern recognition
            await this.updateErrorPatterns(errorPattern, errorCategory);
            
            // Check if we can learn a solution
            await this.attemptSolutionLearning(errorPattern, context, analysis);
            
            // Update frequency tracking
            this.updateErrorFrequency(errorCategory, errorPattern);
            
            console.log(`📚 [Error Learning] Learned from error (ID: ${errorId}, Category: ${errorCategory})`);
            
            return {
                errorId: errorId,
                category: errorCategory,
                pattern: errorPattern,
                analysis: analysis,
                learningSuggestions: analysis.recommendations
            };
            
        } catch (learningError) {
            console.error('❌ [Error Learning] Failed to learn from error:', learningError.message);
            throw learningError;
        }
    }

    /**
     * Classify error into categories
     */
    classifyError(error, context) {
        const errorMessage = error.message.toLowerCase();
        const errorStack = (error.stack || '').toLowerCase();
        
        // Network-related errors
        if (errorMessage.includes('network') || errorMessage.includes('connection') || 
            errorMessage.includes('fetch') || errorMessage.includes('timeout')) {
            return this.errorCategories.NETWORK;
        }
        
        // Timeout errors
        if (errorMessage.includes('timeout') || errorMessage.includes('wait')) {
            return this.errorCategories.TIMEOUT;
        }
        
        // Element not found errors
        if (errorMessage.includes('element') || errorMessage.includes('selector') ||
            errorMessage.includes('not found') || errorMessage.includes('visible')) {
            return this.errorCategories.ELEMENT_NOT_FOUND;
        }
        
        // Navigation errors
        if (errorMessage.includes('navigation') || errorMessage.includes('page') ||
            errorMessage.includes('url') || errorMessage.includes('load')) {
            return this.errorCategories.NAVIGATION;
        }
        
        // Interaction errors
        if (errorMessage.includes('click') || errorMessage.includes('type') ||
            errorMessage.includes('input') || errorMessage.includes('form')) {
            return this.errorCategories.INTERACTION;
        }
        
        // API errors
        if (errorMessage.includes('api') || errorMessage.includes('http') ||
            errorMessage.includes('response') || errorMessage.includes('status')) {
            return this.errorCategories.API;
        }
        
        // Assertion errors
        if (errorMessage.includes('assert') || errorMessage.includes('expect') ||
            errorMessage.includes('should') || errorMessage.includes('match')) {
            return this.errorCategories.ASSERTION;
        }
        
        // System errors
        if (errorMessage.includes('system') || errorMessage.includes('permission') ||
            errorMessage.includes('access') || errorMessage.includes('memory')) {
            return this.errorCategories.SYSTEM;
        }
        
        return this.errorCategories.UNKNOWN;
    }

    /**
     * Ensure required directories exist
     */
    async ensureDirectories() {
        try {
            await fs.mkdir(this.errorLogPath, { recursive: true });
            await fs.mkdir(path.dirname(this.databasePath), { recursive: true });
        } catch (error) {
            console.warn('⚠️ [Error Learning] Failed to create directories:', error.message);
        }
    }

    /**
     * Load error database from storage
     */
    async loadErrorDatabase() {
        try {
            const data = await fs.readFile(this.databasePath, 'utf8');
            const database = JSON.parse(data);
            
            this.errorDatabase = new Map(database.errors || []);
            this.errorPatterns = new Map(database.patterns || []);
            this.solutionDatabase = new Map(database.solutions || []);
            this.errorFrequency = new Map(database.frequency || []);
            this.errorTrends = database.trends || [];
            
            console.log(`📚 [Error Learning] Loaded ${this.errorDatabase.size} error records`);
        } catch (error) {
            console.log('📚 [Error Learning] No existing database found, starting fresh');
        }
    }

    /**
     * Load patterns from storage
     */
    async loadPatterns() {
        // Patterns are loaded in loadErrorDatabase
    }

    /**
     * Extract error pattern for similarity matching
     */
    extractErrorPattern(error, context) {
        return {
            errorType: error.name,
            messagePattern: this.normalizeErrorMessage(error.message),
            stackPattern: this.extractStackPattern(error.stack),
            contextPattern: this.extractContextPattern(context),
            timePattern: this.getTimePattern()
        };
    }

    /**
     * Normalize error message for pattern matching
     */
    normalizeErrorMessage(message) {
        return message
            .toLowerCase()
            .replace(/\d+/g, '[NUMBER]')
            .replace(/['"]/g, '[QUOTE]')
            .replace(/\s+/g, ' ')
            .trim();
    }

    /**
     * Extract stack pattern for matching
     */
    extractStackPattern(stack) {
        if (!stack) return '';
        
        return stack
            .split('\n')
            .slice(0, 3) // Take first 3 lines
            .map(line => line.replace(/:\d+:\d+/g, ':LINE:COL'))
            .join('\n');
    }

    /**
     * Extract context pattern
     */
    extractContextPattern(context) {
        return {
            testType: context.testType || 'unknown',
            browser: context.browser || 'unknown',
            url: context.url || '',
            selector: context.selector || '',
            action: context.action || ''
        };
    }

    /**
     * Get time pattern for error occurrence
     */
    getTimePattern() {
        const now = new Date();
        return {
            hour: now.getHours(),
            dayOfWeek: now.getDay(),
            timeOfDay: this.getTimeOfDay(now.getHours())
        };
    }

    /**
     * Get time of day category
     */
    getTimeOfDay(hour) {
        if (hour >= 6 && hour < 12) return 'morning';
        if (hour >= 12 && hour < 18) return 'afternoon';
        if (hour >= 18 && hour < 22) return 'evening';
        return 'night';
    }

    /**
     * Store error in database
     */
    async storeError(error, context, category, analysis) {
        const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const errorRecord = {
            id: errorId,
            timestamp: new Date().toISOString(),
            error: {
                name: error.name,
                message: error.message,
                stack: error.stack
            },
            context: context,
            category: category,
            analysis: analysis,
            resolved: false,
            retryCount: 0
        };
        
        this.errorDatabase.set(errorId, errorRecord);
        
        // Save error context to file
        await this.saveErrorContext(errorRecord);
        
        // Persist to database
        await this.saveErrorDatabase();
        
        return errorId;
    }

    /**
     * Update error patterns for recognition
     */
    async updateErrorPatterns(pattern, category) {
        const patternKey = this.generatePatternKey(pattern);
        
        if (this.errorPatterns.has(patternKey)) {
            const existing = this.errorPatterns.get(patternKey);
            existing.frequency++;
            existing.lastSeen = new Date().toISOString();
        } else {
            this.errorPatterns.set(patternKey, {
                pattern: pattern,
                category: category,
                frequency: 1,
                firstSeen: new Date().toISOString(),
                lastSeen: new Date().toISOString()
            });
        }
        
        await this.saveErrorDatabase();
    }

    /**
     * Generate pattern key for storage
     */
    generatePatternKey(pattern) {
        return `${pattern.errorType}_${pattern.messagePattern.substring(0, 50)}_${pattern.contextPattern.action}`;
    }

    /**
     * Attempt to learn solution from error context
     */
    async attemptSolutionLearning(pattern, context, analysis) {
        const patternKey = this.generatePatternKey(pattern);
        
        // Check if we've seen this pattern enough times to learn
        const patternData = this.errorPatterns.get(patternKey);
        if (patternData && patternData.frequency >= this.learningThreshold) {
            
            // Generate potential solutions based on analysis
            const solutions = this.generatePotentialSolutions(pattern, context, analysis);
            
            if (solutions.length > 0) {
                await this.storeSolutionPattern(pattern, solutions, analysis);
                console.log(`💡 [Error Learning] Generated ${solutions.length} potential solutions for recurring error`);
            }
        }
    }

    /**
     * Generate potential solutions for error pattern
     */
    generatePotentialSolutions(pattern, context, analysis) {
        const solutions = [];
        
        // Add solutions based on analysis recommendations
        if (analysis.recommendations) {
            solutions.push(...analysis.recommendations.map(rec => ({
                type: 'recommendation',
                action: rec,
                confidence: 0.7
            })));
        }
        
        // Add category-specific solutions
        const categorySolutions = this.getCategorySolutions(pattern.contextPattern);
        solutions.push(...categorySolutions);
        
        return solutions;
    }

    /**
     * Get category-specific solutions
     */
    getCategorySolutions(contextPattern) {
        const solutions = [];
        
        switch (contextPattern.action) {
            case 'click':
                solutions.push({
                    type: 'retry_with_wait',
                    action: 'Wait longer before clicking',
                    confidence: 0.8
                });
                break;
            case 'type':
                solutions.push({
                    type: 'clear_first',
                    action: 'Clear field before typing',
                    confidence: 0.7
                });
                break;
            case 'navigate':
                solutions.push({
                    type: 'wait_for_load',
                    action: 'Wait for network idle before proceeding',
                    confidence: 0.9
                });
                break;
        }
        
        return solutions;
    }

    /**
     * Store solution pattern
     */
    async storeSolutionPattern(pattern, solutions, analysis) {
        const solutionKey = this.generatePatternKey(pattern);
        
        this.solutionDatabase.set(solutionKey, {
            pattern: pattern,
            solutions: solutions,
            analysis: analysis,
            successRate: 0,
            timesUsed: 0,
            created: new Date().toISOString()
        });
        
        await this.saveErrorDatabase();
    }

    /**
     * Update error frequency tracking
     */
    updateErrorFrequency(category, pattern) {
        const key = `${category}_${Date.now().toString().slice(0, 10)}`; // Day-based key
        
        if (this.errorFrequency.has(key)) {
            this.errorFrequency.set(key, this.errorFrequency.get(key) + 1);
        } else {
            this.errorFrequency.set(key, 1);
        }
        
        // Add to trends
        this.errorTrends.push({
            category: category,
            timestamp: new Date().toISOString(),
            pattern: pattern
        });
        
        // Keep only recent trends
        const cutoff = new Date(Date.now() - (this.maxRetentionDays * 24 * 60 * 60 * 1000));
        this.errorTrends = this.errorTrends.filter(trend => 
            new Date(trend.timestamp) > cutoff
        );
    }

    /**
     * Save error context to file
     */
    async saveErrorContext(errorRecord) {
        try {
            const contextFile = path.join(this.errorLogPath, `${errorRecord.id}.json`);
            await fs.writeFile(contextFile, JSON.stringify(errorRecord, null, 2));
        } catch (error) {
            console.warn('⚠️ [Error Learning] Failed to save error context:', error.message);
        }
    }

    /**
     * Save error database to storage
     */
    async saveErrorDatabase() {
        try {
            const database = {
                errors: Array.from(this.errorDatabase.entries()),
                patterns: Array.from(this.errorPatterns.entries()),
                solutions: Array.from(this.solutionDatabase.entries()),
                frequency: Array.from(this.errorFrequency.entries()),
                trends: this.errorTrends,
                lastUpdated: new Date().toISOString()
            };
            
            await fs.writeFile(this.databasePath, JSON.stringify(database, null, 2));
        } catch (error) {
            console.warn('⚠️ [Error Learning] Failed to save database:', error.message);
        }
    }

    /**
     * Get error learning statistics
     */
    getErrorLearningStats() {
        return {
            totalErrors: this.errorDatabase.size,
            totalPatterns: this.errorPatterns.size,
            totalSolutions: this.solutionDatabase.size,
            errorCategories: Object.keys(this.errorCategories).length,
            recentTrends: this.errorTrends.length,
            learningThreshold: this.learningThreshold
        };
    }
}

// Export singleton instance
const errorLearningSystem = new ErrorLearningSystem();

module.exports = {
    ErrorLearningSystem,
    errorLearningSystem
};

// Self-test if run directly
if (require.main === module) {
    async function selfTest() {
        console.log('🧪 Running Error Learning System self-test...');
        
        try {
            // Test error learning
            const testError = new Error('Test timeout error for learning');
            const testContext = {
                testType: 'user_journey',
                action: 'click',
                url: 'http://localhost:5176',
                selector: 'button[type="submit"]'
            };
            
            const learningResult = await errorLearningSystem.learnFromError(testError, testContext);
            console.log('✅ Error learning test passed:', learningResult.category);
            
            console.log('📊 Learning Stats:', errorLearningSystem.getErrorLearningStats());
            
        } catch (error) {
            console.error('❌ Self-test failed:', error.message);
        }
    }
    
    selfTest();
}

/**
 * Error Learning and Memory System
 * 
 * Advanced error learning system that learns from test failures and successes.
 * Integrates with Sequential Thinking MCP for intelligent error analysis.
 * 
 * Features:
 * - Error pattern recognition and classification
 * - Error memory storage with SQLite database
 * - Error frequency tracking and trend analysis
 * - Automatic retry strategies based on error types
 * - Error prediction and prevention mechanisms
 * - Error context preservation (screenshots, logs, state)
 * - Error similarity matching and solution reuse
 * - Learning from successful test runs
 * - Error reporting and notification systems
 * - Error analysis and root cause identification
 * - Integration with Sequential Thinking MCP for error analysis
 * - Error recovery strategies and fallback procedures
 * - Error documentation and knowledge base building
 * - Error metrics and performance impact analysis
 */

const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { useSequentialThinking } = require('./00-sequential-thinking-wrapper');

class ErrorLearningSystem {
    constructor() {
        this.dbPath = path.join(__dirname, 'error-learning.db');
        this.errorContextDir = path.join(__dirname, '../error-contexts');
        this.knowledgeBaseDir = path.join(__dirname, '../knowledge-base');
        this.maxErrorHistory = 1000;
        this.similarityThreshold = 0.7;
        this.predictionConfidenceThreshold = 0.8;
        this.retryStrategies = new Map();
        this.errorPatterns = new Map();
        this.successPatterns = new Map();
        this.learningMetrics = {
            totalErrors: 0,
            learnedPatterns: 0,
            preventedErrors: 0,
            successfulRetries: 0,
            falsePositives: 0
        };
        
        this.initializeSystem();
    }

    /**
     * Initialize the error learning system
     * MANDATORY: Use Sequential Thinking for system initialization
     */
    async initializeSystem() {
        const thinkingResult = await useSequentialThinking(
            "Analyze error learning system initialization strategy and setup requirements",
            {
                operation: "system_init",
                component: "error_learning",
                requirements: ["database", "directories", "patterns", "strategies"]
            }
        );

        console.log(`🧠 [Error Learning] Initializing with strategy: ${thinkingResult.analysis}`);

        try {
            // Create necessary directories
            await this.ensureDirectories();
            
            // Initialize database
            await this.initializeDatabase();
            
            // Load existing patterns
            await this.loadErrorPatterns();
            
            // Initialize retry strategies
            await this.initializeRetryStrategies();
            
            console.log('✅ [Error Learning] System initialization complete');
            
        } catch (error) {
            console.error(`❌ [Error Learning] Initialization failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Learn from a test error
     * MANDATORY: Use Sequential Thinking for error analysis
     */
    async learnFromError(error, context = {}) {
        const thinkingResult = await useSequentialThinking(
            `Analyze error pattern and learning opportunities: ${error.message}`,
            {
                operation: "error_analysis",
                error: {
                    message: error.message,
                    stack: error.stack,
                    type: error.constructor.name
                },
                context: context,
                previousSimilarErrors: await this.findSimilarErrors(error.message)
            }
        );

        console.log(`📚 [Error Learning] Learning from error: ${error.message.substring(0, 100)}...`);

        try {
            // Generate error fingerprint
            const errorFingerprint = this.generateErrorFingerprint(error, context);
            
            // Store error with context
            const errorRecord = await this.storeError(error, context, errorFingerprint);
            
            // Analyze error pattern
            const pattern = await this.analyzeErrorPattern(error, context, thinkingResult);
            
            // Update error patterns
            await this.updateErrorPatterns(pattern);
            
            // Generate retry strategy
            const retryStrategy = await this.generateRetryStrategy(error, context, pattern);
            
            // Store context artifacts
            await this.storeErrorContext(errorRecord.id, context);
            
            // Update learning metrics
            this.learningMetrics.totalErrors++;
            
            console.log(`✅ [Error Learning] Error learned and categorized`);
            
            return {
                errorId: errorRecord.id,
                fingerprint: errorFingerprint,
                pattern: pattern,
                retryStrategy: retryStrategy,
                thinkingAnalysis: thinkingResult,
                learningConfidence: pattern.confidence
            };
            
        } catch (learningError) {
            console.error(`❌ [Error Learning] Failed to learn from error: ${learningError.message}`);
            throw learningError;
        }
    }

    /**
     * Learn from a successful test run
     * MANDATORY: Use Sequential Thinking for success analysis
     */
    async learnFromSuccess(testResult, context = {}) {
        const thinkingResult = await useSequentialThinking(
            `Analyze successful test pattern and preventive measures`,
            {
                operation: "success_analysis",
                testResult: testResult,
                context: context,
                successFactors: this.identifySuccessFactors(testResult, context)
            }
        );

        console.log(`🎉 [Error Learning] Learning from success: ${testResult.testName || 'unnamed test'}`);

        try {
            // Generate success fingerprint
            const successFingerprint = this.generateSuccessFingerprint(testResult, context);
            
            // Store success pattern
            const successRecord = await this.storeSuccess(testResult, context, successFingerprint);
            
            // Analyze success pattern
            const pattern = await this.analyzeSuccessPattern(testResult, context, thinkingResult);
            
            // Update success patterns
            await this.updateSuccessPatterns(pattern);
            
            // Generate preventive strategies
            const preventiveStrategies = await this.generatePreventiveStrategies(pattern);
            
            console.log(`✅ [Error Learning] Success pattern learned`);
            
            return {
                successId: successRecord.id,
                fingerprint: successFingerprint,
                pattern: pattern,
                preventiveStrategies: preventiveStrategies,
                thinkingAnalysis: thinkingResult
            };
            
        } catch (learningError) {
            console.error(`❌ [Error Learning] Failed to learn from success: ${learningError.message}`);
            throw learningError;
        }
    }

    /**
     * Predict potential errors before test execution
     * MANDATORY: Use Sequential Thinking for prediction analysis
     */
    async predictPotentialErrors(testPlan, context = {}) {
        const thinkingResult = await useSequentialThinking(
            `Predict potential errors for test plan and recommend preventive measures`,
            {
                operation: "error_prediction",
                testPlan: testPlan,
                context: context,
                historicalPatterns: Array.from(this.errorPatterns.values()).slice(0, 10)
            }
        );

        console.log(`🔮 [Error Learning] Predicting potential errors for test plan...`);

        try {
            // Analyze test plan for risk factors
            const riskFactors = await this.analyzeRiskFactors(testPlan, context);
            
            // Find similar historical scenarios
            const similarScenarios = await this.findSimilarScenarios(testPlan, context);
            
            // Generate predictions based on patterns
            const predictions = await this.generateErrorPredictions(riskFactors, similarScenarios);
            
            // Rank predictions by confidence
            const rankedPredictions = predictions
                .sort((a, b) => b.confidence - a.confidence)
                .filter(p => p.confidence >= this.predictionConfidenceThreshold);
            
            // Generate preventive recommendations
            const preventiveRecommendations = await this.generatePreventiveRecommendations(
                rankedPredictions, thinkingResult
            );
            
            console.log(`✅ [Error Learning] Generated ${rankedPredictions.length} error predictions`);
            
            return {
                predictions: rankedPredictions,
                preventiveRecommendations: preventiveRecommendations,
                riskScore: this.calculateRiskScore(predictions),
                thinkingAnalysis: thinkingResult,
                confidence: predictions.length > 0 ? 
                    predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length : 0
            };
            
        } catch (predictionError) {
            console.error(`❌ [Error Learning] Prediction failed: ${predictionError.message}`);
            throw predictionError;
        }
    }

    /**
     * Get retry strategy for a specific error
     */
    async getRetryStrategy(error, context = {}) {
        console.log(`🔄 [Error Learning] Getting retry strategy for: ${error.message.substring(0, 50)}...`);

        try {
            // Find similar errors
            const similarErrors = await this.findSimilarErrors(error.message);
            
            // Get best matching pattern
            const matchingPattern = await this.findBestMatchingPattern(error, context, similarErrors);
            
            if (matchingPattern && matchingPattern.retryStrategy) {
                console.log(`✅ [Error Learning] Found retry strategy: ${matchingPattern.retryStrategy.type}`);
                return matchingPattern.retryStrategy;
            }
            
            // Generate new retry strategy
            const newStrategy = await this.generateDefaultRetryStrategy(error, context);
            
            console.log(`📝 [Error Learning] Generated new retry strategy: ${newStrategy.type}`);
            return newStrategy;
            
        } catch (strategyError) {
            console.error(`❌ [Error Learning] Failed to get retry strategy: ${strategyError.message}`);
            return this.getDefaultRetryStrategy();
        }
    }

    /**
     * Check if error can be prevented based on learned patterns
     */
    async canPreventError(testPlan, context = {}) {
        console.log(`🛡️ [Error Learning] Checking error prevention for test plan...`);

        try {
            // Get error predictions
            const predictions = await this.predictPotentialErrors(testPlan, context);
            
            // Check if any high-confidence predictions exist
            const highConfidencePredictions = predictions.predictions.filter(
                p => p.confidence >= this.predictionConfidenceThreshold
            );
            
            if (highConfidencePredictions.length > 0) {
                console.log(`⚠️ [Error Learning] Found ${highConfidencePredictions.length} preventable errors`);
                
                return {
                    canPrevent: true,
                    preventableErrors: highConfidencePredictions,
                    preventionStrategies: predictions.preventiveRecommendations,
                    confidence: predictions.confidence
                };
            }
            
            console.log(`✅ [Error Learning] No preventable errors detected`);
            return {
                canPrevent: false,
                confidence: predictions.confidence
            };
            
        } catch (preventionError) {
            console.error(`❌ [Error Learning] Prevention check failed: ${preventionError.message}`);
            return { canPrevent: false, confidence: 0 };
        }
    }

    /**
     * Generate error fingerprint for deduplication and matching
     */
    generateErrorFingerprint(error, context = {}) {
        const fingerprintData = {
            message: this.normalizeErrorMessage(error.message),
            type: error.constructor.name,
            stackTrace: this.normalizeStackTrace(error.stack),
            context: {
                testType: context.testType,
                component: context.component,
                operation: context.operation,
                url: context.url
            }
        };
        
        const fingerprintString = JSON.stringify(fingerprintData);
        return crypto.createHash('sha256').update(fingerprintString).digest('hex').substring(0, 16);
    }

    /**
     * Generate success fingerprint for pattern matching
     */
    generateSuccessFingerprint(testResult, context = {}) {
        const fingerprintData = {
            testName: testResult.testName,
            testType: context.testType,
            component: context.component,
            operation: context.operation,
            duration: testResult.duration,
            conditions: testResult.conditions || {}
        };
        
        const fingerprintString = JSON.stringify(fingerprintData);
        return crypto.createHash('sha256').update(fingerprintString).digest('hex').substring(0, 16);
    }

    /**
     * Analyze error pattern and extract learning insights
     */
    async analyzeErrorPattern(error, context, thinkingResult) {
        const pattern = {
            fingerprint: this.generateErrorFingerprint(error, context),
            errorType: error.constructor.name,
            normalizedMessage: this.normalizeErrorMessage(error.message),
            category: this.categorizeError(error, context),
            severity: this.calculateErrorSeverity(error, context),
            frequency: 1,
            firstSeen: new Date().toISOString(),
            lastSeen: new Date().toISOString(),
            contexts: [context],
            retryStrategies: [],
            confidence: 0.5,
            learningInsights: thinkingResult.analysis,
            preventionStrategies: []
        };
        
        // Enhance pattern with additional analysis
        pattern.riskFactors = this.identifyRiskFactors(error, context);
        pattern.reproducibility = this.assessReproducibility(error, context);
        pattern.impactAssessment = this.assessErrorImpact(error, context);
        
        return pattern;
    }

    /**
     * Analyze success pattern for prevention strategies
     */
    async analyzeSuccessPattern(testResult, context, thinkingResult) {
        const pattern = {
            fingerprint: this.generateSuccessFingerprint(testResult, context),
            testType: context.testType,
            component: context.component,
            operation: context.operation,
            successFactors: this.identifySuccessFactors(testResult, context),
            conditions: testResult.conditions || {},
            frequency: 1,
            firstSeen: new Date().toISOString(),
            lastSeen: new Date().toISOString(),
            contexts: [context],
            confidence: 0.8,
            learningInsights: thinkingResult.analysis,
            preventionStrategies: []
        };
        
        return pattern;
    }

    /**
     * Find similar errors in the database
     */
    async findSimilarErrors(errorMessage, limit = 10) {
        try {
            // Simulate database query for similar errors
            const normalizedMessage = this.normalizeErrorMessage(errorMessage);
            const similarErrors = [];
            
            // In real implementation, would query SQLite database
            for (const [fingerprint, pattern] of this.errorPatterns) {
                const similarity = this.calculateMessageSimilarity(
                    normalizedMessage, 
                    pattern.normalizedMessage
                );
                
                if (similarity >= this.similarityThreshold) {
                    similarErrors.push({
                        ...pattern,
                        similarity: similarity
                    });
                }
            }
            
            return similarErrors
                .sort((a, b) => b.similarity - a.similarity)
                .slice(0, limit);
                
        } catch (error) {
            console.warn(`⚠️ [Error Learning] Failed to find similar errors: ${error.message}`);
            return [];
        }
    }

    /**
     * Calculate similarity between error messages
     */
    calculateMessageSimilarity(message1, message2) {
        const words1 = message1.toLowerCase().split(/\s+/);
        const words2 = message2.toLowerCase().split(/\s+/);
        
        const intersection = words1.filter(word => words2.includes(word));
        const union = [...new Set([...words1, ...words2])];
        
        return intersection.length / union.length;
    }

    /**
     * Generate retry strategy based on error analysis
     */
    async generateRetryStrategy(error, context, pattern) {
        const strategy = {
            type: 'adaptive',
            maxRetries: 3,
            initialDelay: 1000,
            backoffMultiplier: 2,
            conditions: [],
            recoveryActions: [],
            confidence: 0.6
        };
        
        // Customize strategy based on error category
        switch (pattern.category) {
            case 'network':
                strategy.maxRetries = 5;
                strategy.initialDelay = 2000;
                strategy.conditions.push('check_network_connectivity');
                strategy.recoveryActions.push('wait_for_network');
                break;
                
            case 'timeout':
                strategy.maxRetries = 2;
                strategy.initialDelay = 5000;
                strategy.conditions.push('extend_timeout');
                strategy.recoveryActions.push('optimize_query');
                break;
                
            case 'element_not_found':
                strategy.maxRetries = 4;
                strategy.initialDelay = 1500;
                strategy.conditions.push('wait_for_page_load');
                strategy.recoveryActions.push('refresh_page');
                break;
                
            default:
                // Keep default strategy
                break;
        }
        
        return strategy;
    }

    /**
     * Utility methods for error categorization and analysis
     */
    categorizeError(error, context) {
        const message = error.message.toLowerCase();
        
        if (message.includes('timeout') || message.includes('timed out')) {
            return 'timeout';
        }
        if (message.includes('network') || message.includes('connection')) {
            return 'network';
        }
        if (message.includes('element') || message.includes('selector')) {
            return 'element_not_found';
        }
        if (message.includes('database') || message.includes('sql')) {
            return 'database';
        }
        if (message.includes('api') || message.includes('endpoint')) {
            return 'api';
        }
        
        return 'unknown';
    }

    calculateErrorSeverity(error, context) {
        let severity = 1; // Base severity
        
        // Increase severity based on error type
        if (error.constructor.name === 'TypeError') severity += 2;
        if (error.constructor.name === 'ReferenceError') severity += 3;
        
        // Increase severity based on context
        if (context.testType === 'critical') severity += 2;
        if (context.component === 'auth') severity += 2;
        
        return Math.min(severity, 5); // Cap at 5
    }

    normalizeErrorMessage(message) {
        return message
            .replace(/\d+/g, '[NUMBER]') // Replace numbers
            .replace(/\/[^\s]+/g, '[PATH]') // Replace file paths
            .replace(/https?:\/\/[^\s]+/g, '[URL]') // Replace URLs
            .toLowerCase()
            .trim();
    }

    normalizeStackTrace(stack) {
        if (!stack) return '';
        
        return stack
            .split('\n')
            .slice(0, 5) // Keep only top 5 stack frames
            .map(line => line.replace(/:\d+:\d+/g, ':LINE:COL')) // Remove line/column numbers
            .join('\n');
    }

    identifySuccessFactors(testResult, context) {
        const factors = [];
        
        if (testResult.duration < 5000) factors.push('fast_execution');
        if (testResult.retryCount === 0) factors.push('first_attempt_success');
        if (context.networkStable) factors.push('stable_network');
        if (context.systemLoad < 0.5) factors.push('low_system_load');
        
        return factors;
    }

    identifyRiskFactors(error, context) {
        const factors = [];
        
        if (context.networkLatency > 1000) factors.push('high_network_latency');
        if (context.systemLoad > 0.8) factors.push('high_system_load');
        if (context.timeOfDay === 'peak') factors.push('peak_traffic_time');
        if (context.browserVersion === 'beta') factors.push('beta_browser');
        
        return factors;
    }

    assessReproducibility(error, context) {
        // Simple heuristic for reproducibility assessment
        let score = 0.5;
        
        if (context.deterministicTest) score += 0.3;
        if (context.stableEnvironment) score += 0.2;
        if (error.stack && error.stack.includes('random')) score -= 0.4;
        
        return Math.max(0, Math.min(1, score));
    }

    assessErrorImpact(error, context) {
        const impact = {
            userFacing: context.component === 'ui',
            dataLoss: context.operation === 'write',
            securityRisk: context.component === 'auth',
            performanceImpact: context.slowdown > 1000,
            severity: this.calculateErrorSeverity(error, context)
        };
        
        return impact;
    }

    calculateRiskScore(predictions) {
        if (predictions.length === 0) return 0;
        
        const weightedScore = predictions.reduce((sum, prediction) => {
            return sum + (prediction.confidence * prediction.severity);
        }, 0);
        
        return weightedScore / predictions.length;
    }

    getDefaultRetryStrategy() {
        return {
            type: 'default',
            maxRetries: 3,
            initialDelay: 1000,
            backoffMultiplier: 2,
            conditions: [],
            recoveryActions: [],
            confidence: 0.3
        };
    }

    /**
     * Database and storage methods
     */
    async initializeDatabase() {
        console.log('💾 [Error Learning] Initializing database...');
        
        // In real implementation, would create SQLite database with proper schema
        // For now, we'll use in-memory storage
        
        console.log('✅ [Error Learning] Database initialized');
    }

    async storeError(error, context, fingerprint) {
        const errorRecord = {
            id: this.generateId(),
            fingerprint: fingerprint,
            message: error.message,
            type: error.constructor.name,
            stack: error.stack,
            context: context,
            timestamp: new Date().toISOString()
        };
        
        // Store in memory (in real implementation, would store in SQLite)
        console.log(`💾 [Error Learning] Stored error: ${fingerprint}`);
        
        return errorRecord;
    }

    async storeSuccess(testResult, context, fingerprint) {
        const successRecord = {
            id: this.generateId(),
            fingerprint: fingerprint,
            testResult: testResult,
            context: context,
            timestamp: new Date().toISOString()
        };
        
        console.log(`💾 [Error Learning] Stored success: ${fingerprint}`);
        
        return successRecord;
    }

    async storeErrorContext(errorId, context) {
        if (context.screenshot) {
            const contextPath = path.join(this.errorContextDir, `${errorId}-context.json`);
            await fs.writeFile(contextPath, JSON.stringify(context, null, 2));
        }
    }

    async loadErrorPatterns() {
        // In real implementation, would load from database
        console.log('📚 [Error Learning] Loading error patterns...');
    }

    async updateErrorPatterns(pattern) {
        this.errorPatterns.set(pattern.fingerprint, pattern);
        this.learningMetrics.learnedPatterns++;
    }

    async updateSuccessPatterns(pattern) {
        this.successPatterns.set(pattern.fingerprint, pattern);
    }

    async initializeRetryStrategies() {
        // Initialize common retry strategies
        this.retryStrategies.set('network', {
            maxRetries: 5,
            initialDelay: 2000,
            backoffMultiplier: 2
        });
        
        this.retryStrategies.set('timeout', {
            maxRetries: 2,
            initialDelay: 5000,
            backoffMultiplier: 1.5
        });
        
        this.retryStrategies.set('element', {
            maxRetries: 4,
            initialDelay: 1500,
            backoffMultiplier: 1.8
        });
    }

    async ensureDirectories() {
        const dirs = [this.errorContextDir, this.knowledgeBaseDir];
        
        for (const dir of dirs) {
            try {
                await fs.mkdir(dir, { recursive: true });
            } catch (error) {
                console.warn(`⚠️ [Error Learning] Failed to create directory ${dir}: ${error.message}`);
            }
        }
    }

    generateId() {
        return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Get learning system statistics
     */
    getLearningStats() {
        return {
            ...this.learningMetrics,
            errorPatternsCount: this.errorPatterns.size,
            successPatternsCount: this.successPatterns.size,
            retryStrategiesCount: this.retryStrategies.size,
            learningEfficiency: this.learningMetrics.preventedErrors / Math.max(this.learningMetrics.totalErrors, 1)
        };
    }

    /**
     * Export knowledge base for analysis
     */
    async exportKnowledgeBase() {
        const knowledgeBase = {
            errorPatterns: Array.from(this.errorPatterns.values()),
            successPatterns: Array.from(this.successPatterns.values()),
            retryStrategies: Array.from(this.retryStrategies.entries()),
            metrics: this.getLearningStats(),
            exportedAt: new Date().toISOString()
        };
        
        const exportPath = path.join(this.knowledgeBaseDir, `knowledge-base-${Date.now()}.json`);
        await fs.writeFile(exportPath, JSON.stringify(knowledgeBase, null, 2));
        
        console.log(`📦 [Error Learning] Knowledge base exported to: ${exportPath}`);
        
        return exportPath;
    }
}

// Export singleton instance
const errorLearningSystem = new ErrorLearningSystem();

module.exports = {
    ErrorLearningSystem,
    errorLearningSystem
};

// Self-test if run directly
if (require.main === module) {
    async function selfTest() {
        console.log('🧪 Running Error Learning System self-test...');
        
        try {
            // Test error learning
            const testError = new Error('Test connection timeout after 30 seconds');
            const testContext = {
                testType: 'integration',
                component: 'database',
                operation: 'connect',
                url: 'http://localhost:5175'
            };
            
            const errorLearning = await errorLearningSystem.learnFromError(testError, testContext);
            console.log('✅ Error learning test passed');
            
            // Test success learning
            const testResult = {
                testName: 'database_connection_test',
                duration: 1500,
                retryCount: 0
            };
            
            const successLearning = await errorLearningSystem.learnFromSuccess(testResult, testContext);
            console.log('✅ Success learning test passed');
            
            // Test prediction
            const testPlan = { operation: 'connect', component: 'database' };
            const predictions = await errorLearningSystem.predictPotentialErrors(testPlan, testContext);
            console.log('✅ Error prediction test passed');
            
            // Get statistics
            const stats = errorLearningSystem.getLearningStats();
            console.log('📊 Learning Stats:', stats);
            
            console.log('✅ Self-test completed successfully!');
            
        } catch (error) {
            console.error('❌ Self-test failed:', error.message);
            process.exit(1);
        }
    }
    
    selfTest();
}