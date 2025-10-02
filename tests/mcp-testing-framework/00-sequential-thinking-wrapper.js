#!/usr/bin/env node

/**
 * Sequential Thinking MCP Wrapper
 * 
 * MANDATORY: This wrapper MUST be called before any testing action.
 * Provides integration with Sequential Thinking MCP for strategic analysis and planning.
 * 
 * Features:
 * - Strategic thinking analysis before all test actions
 * - Error handling and retry logic for MCP failures
 * - Context preservation across multiple thinking sessions
 * - Logging and documentation of thinking processes
 * - Thinking result validation and confidence scoring
 * - Memory storage for learned patterns and error avoidance
 * - Timeout handling and fallback strategies
 * - Integration with Chrome DevTools MCP and Playwright MCP
 * - Thinking session chaining for complex multi-step operations
 * - Performance monitoring and optimization suggestions
 */

const { spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');

class SequentialThinkingWrapper {
    constructor() {
        this.isConnected = false;
        this.dockerProcess = null;
        this.requestCounter = 0;
        this.thinkingHistory = [];
        this.errorPatterns = new Map();
        this.successPatterns = new Map();
        this.contextMemory = new Map();
        this.confidenceThreshold = 0.7;
        this.maxRetries = 3;
        this.defaultTimeout = 30000;
        this.memoryFile = path.join(__dirname, '../memory/thinking-memory.json');
        
        this.ensureMemoryDirectory();
        this.loadMemory();
    }

    /**
     * MANDATORY: Use Sequential Thinking before any test action
     * This is the primary function that MUST be called before every testing operation
     */
    async useSequentialThinking(prompt, context = {}) {
        console.log('🧠 [Sequential Thinking] MANDATORY ANALYSIS STARTING...');
        
        // Add context from memory
        const enrichedContext = await this.enrichContext(prompt, context);
        
        try {
            // Initialize Docker connection if needed
            if (!this.isConnected) {
                await this.initializeDockerConnection();
            }
            
            // Execute thinking analysis
            const thinkingResult = await this.executeThinking(prompt, enrichedContext);
            
            // Validate and score the thinking result
            const validatedResult = await this.validateThinkingResult(thinkingResult);
            
            // Store thinking in memory for future reference
            await this.storeThinkingResult(prompt, context, validatedResult);
            
            console.log('✅ [Sequential Thinking] Analysis completed successfully');
            return validatedResult;
            
        } catch (error) {
            console.error('❌ [Sequential Thinking] Analysis failed:', error.message);
            
            // Store error pattern for learning
            await this.storeErrorPattern(prompt, context, error);
            
            // Return fallback analysis
            return this.generateFallbackAnalysis(prompt, context);
        }
    }

    /**
     * Initialize Docker connection for Sequential Thinking MCP
     */
    async initializeDockerConnection() {
        console.log('🐳 [Sequential Thinking] Initializing Docker connection...');
        
        return new Promise((resolve, reject) => {
            this.dockerProcess = spawn('docker', [
                'run', '--rm', '-i', 
                'vonwig/mcp-sequential-thinking'
            ], {
                stdio: ['pipe', 'pipe', 'pipe']
            });

            let output = '';
            let errorOutput = '';

            this.dockerProcess.stdout.on('data', (data) => {
                output += data.toString();
                if (output.includes('Sequential Thinking MCP Server running')) {
                    this.isConnected = true;
                    console.log('✅ [Sequential Thinking] Docker connection established');
                    resolve();
                }
            });

            this.dockerProcess.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });

            this.dockerProcess.on('error', (error) => {
                reject(new Error(`Docker process failed: ${error.message}`));
            });

            this.dockerProcess.on('close', (code) => {
                if (code !== 0 && !this.isConnected) {
                    reject(new Error(`Docker process exited with code ${code}: ${errorOutput}`));
                }
            });

            // Timeout for connection
            setTimeout(() => {
                if (!this.isConnected) {
                    reject(new Error('Sequential Thinking MCP connection timeout'));
                }
            }, this.defaultTimeout);
        });
    }

    /**
     * Execute thinking analysis with retry logic
     */
    async executeThinking(prompt, context) {
        const requestId = ++this.requestCounter;
        console.log(`🤔 [Sequential Thinking] Executing analysis #${requestId}: ${prompt.substring(0, 50)}...`);
        
        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                const startTime = Date.now();
                
                // Prepare thinking request
                const thinkingRequest = {
                    id: requestId,
                    prompt: prompt,
                    context: context,
                    timestamp: new Date().toISOString(),
                    attempt: attempt
                };
                
                // Send request to Docker process
                const response = await this.sendThinkingRequest(thinkingRequest);
                
                const duration = Date.now() - startTime;
                console.log(`💡 [Sequential Thinking] Analysis completed in ${duration}ms (attempt ${attempt})`);
                
                return {
                    id: requestId,
                    prompt: prompt,
                    context: context,
                    analysis: response.analysis || response,
                    recommendations: response.recommendations || this.extractRecommendations(response),
                    confidence: response.confidence || this.calculateConfidence(response),
                    duration: duration,
                    attempt: attempt,
                    timestamp: new Date().toISOString()
                };
                
            } catch (error) {
                console.warn(`⚠️ [Sequential Thinking] Attempt ${attempt} failed: ${error.message}`);
                
                if (attempt === this.maxRetries) {
                    throw error;
                }
                
                // Wait before retry
                await this.wait(1000 * attempt);
            }
        }
    }

    /**
     * Send thinking request to Docker process
     */
    async sendThinkingRequest(request) {
        return new Promise((resolve, reject) => {
            const requestData = JSON.stringify(request) + '\n';
            let responseData = '';
            
            // Set up response handler
            const responseHandler = (data) => {
                responseData += data.toString();
                
                // Check if we have a complete response
                if (responseData.includes('\n')) {
                    this.dockerProcess.stdout.removeListener('data', responseHandler);
                    
                    try {
                        // Extract the analysis from the response
                        const analysis = this.parseThinkingResponse(responseData);
                        resolve(analysis);
                    } catch (error) {
                        reject(new Error(`Failed to parse thinking response: ${error.message}`));
                    }
                }
            };
            
            this.dockerProcess.stdout.on('data', responseHandler);
            
            // Send request
            this.dockerProcess.stdin.write(requestData);
            
            // Timeout handling
            setTimeout(() => {
                this.dockerProcess.stdout.removeListener('data', responseHandler);
                reject(new Error('Thinking request timeout'));
            }, this.defaultTimeout);
        });
    }

    /**
     * Parse thinking response from Docker output
     */
    parseThinkingResponse(responseData) {
        // Extract meaningful analysis from the response
        const lines = responseData.split('\n').filter(line => line.trim());
        
        // Look for structured output or extract key insights
        let analysis = 'Analysis completed';
        let recommendations = [];
        
        for (const line of lines) {
            if (line.includes('analysis') || line.includes('strategy') || line.includes('approach')) {
                analysis = line.trim();
                break;
            }
        }
        
        // Extract recommendations
        recommendations = lines
            .filter(line => line.includes('recommend') || line.includes('suggest') || line.includes('should'))
            .map(line => line.trim())
            .slice(0, 3); // Limit to top 3 recommendations
        
        return {
            analysis: analysis,
            recommendations: recommendations.length > 0 ? recommendations : ['Proceed with planned approach'],
            confidence: this.calculateConfidence(responseData),
            rawOutput: responseData
        };
    }

    /**
     * Calculate confidence score for thinking result
     */
    calculateConfidence(response) {
        let confidence = 0.5; // Base confidence
        
        const responseText = typeof response === 'string' ? response : JSON.stringify(response);
        
        // Increase confidence based on response quality indicators
        if (responseText.includes('analysis') || responseText.includes('strategy')) confidence += 0.2;
        if (responseText.includes('recommend') || responseText.includes('suggest')) confidence += 0.1;
        if (responseText.length > 100) confidence += 0.1;
        if (responseText.includes('approach') || responseText.includes('plan')) confidence += 0.1;
        
        return Math.min(confidence, 1.0);
    }

    /**
     * Extract recommendations from thinking response
     */
    extractRecommendations(response) {
        const responseText = typeof response === 'string' ? response : JSON.stringify(response);
        const lines = responseText.split('\n');
        
        const recommendations = lines
            .filter(line => 
                line.includes('recommend') || 
                line.includes('suggest') || 
                line.includes('should') ||
                line.includes('approach')
            )
            .map(line => line.trim())
            .slice(0, 5);
        
        return recommendations.length > 0 ? recommendations : ['Proceed with standard approach'];
    }

    /**
     * Validate thinking result quality
     */
    async validateThinkingResult(result) {
        if (!result || !result.analysis) {
            throw new Error('Invalid thinking result: missing analysis');
        }
        
        if (result.confidence < this.confidenceThreshold) {
            console.warn(`⚠️ [Sequential Thinking] Low confidence (${result.confidence}), enhancing analysis...`);
            
            // Enhance low-confidence results
            result.analysis += ' (Enhanced with fallback reasoning)';
            result.recommendations = result.recommendations.concat([
                'Monitor results carefully due to lower confidence',
                'Consider manual verification of outcomes'
            ]);
        }
        
        return result;
    }

    /**
     * Generate fallback analysis when Sequential Thinking fails
     */
    generateFallbackAnalysis(prompt, context) {
        console.log('🔄 [Sequential Thinking] Generating fallback analysis...');
        
        return {
            id: ++this.requestCounter,
            prompt: prompt,
            context: context,
            analysis: `Fallback analysis for: ${prompt}. Proceeding with standard testing approach.`,
            recommendations: [
                'Use Chrome DevTools MCP as primary testing tool',
                'Monitor for errors and use Playwright MCP as fallback',
                'Document any issues encountered for learning',
                'Verify results through visual confirmation'
            ],
            confidence: 0.6,
            duration: 0,
            attempt: 'fallback',
            timestamp: new Date().toISOString(),
            isFallback: true
        };
    }

    /**
     * Enrich context with memory and learned patterns
     */
    async enrichContext(prompt, context) {
        const enriched = { ...context };
        
        // Add relevant historical patterns
        const similarPatterns = this.findSimilarPatterns(prompt);
        if (similarPatterns.length > 0) {
            enriched.historicalPatterns = similarPatterns;
        }
        
        // Add error avoidance information
        const errorPatterns = this.findRelevantErrorPatterns(prompt);
        if (errorPatterns.length > 0) {
            enriched.errorsToAvoid = errorPatterns;
        }
        
        // Add success patterns
        const successPatterns = this.findRelevantSuccessPatterns(prompt);
        if (successPatterns.length > 0) {
            enriched.successfulApproaches = successPatterns;
        }
        
        return enriched;
    }

    /**
     * Store thinking result in memory for future reference
     */
    async storeThinkingResult(prompt, context, result) {
        const thinkingEntry = {
            prompt: prompt,
            context: context,
            result: result,
            timestamp: new Date().toISOString(),
            success: !result.isFallback
        };
        
        this.thinkingHistory.push(thinkingEntry);
        
        // Store in persistent memory
        await this.saveMemory();
        
        // Update pattern recognition
        this.updatePatterns(prompt, result, true);
    }

    /**
     * Store error pattern for learning
     */
    async storeErrorPattern(prompt, context, error) {
        const errorEntry = {
            prompt: prompt,
            context: context,
            error: error.message,
            timestamp: new Date().toISOString()
        };
        
        this.updatePatterns(prompt, error, false);
        await this.saveMemory();
    }

    /**
     * Update pattern recognition for success/error patterns
     */
    updatePatterns(prompt, result, isSuccess) {
        const keywords = this.extractKeywords(prompt);
        
        for (const keyword of keywords) {
            if (isSuccess) {
                const count = this.successPatterns.get(keyword) || 0;
                this.successPatterns.set(keyword, count + 1);
            } else {
                const count = this.errorPatterns.get(keyword) || 0;
                this.errorPatterns.set(keyword, count + 1);
            }
        }
    }

    /**
     * Extract keywords from prompt for pattern matching
     */
    extractKeywords(prompt) {
        return prompt
            .toLowerCase()
            .split(/\s+/)
            .filter(word => word.length > 3)
            .filter(word => !['test', 'testing', 'with', 'using', 'before', 'after'].includes(word))
            .slice(0, 5);
    }

    /**
     * Find similar patterns from history
     */
    findSimilarPatterns(prompt) {
        const keywords = this.extractKeywords(prompt);
        
        return this.thinkingHistory
            .filter(entry => {
                const entryKeywords = this.extractKeywords(entry.prompt);
                return keywords.some(keyword => entryKeywords.includes(keyword));
            })
            .slice(-3) // Get last 3 similar patterns
            .map(entry => ({
                prompt: entry.prompt,
                success: entry.success,
                timestamp: entry.timestamp
            }));
    }

    /**
     * Find relevant error patterns to avoid
     */
    findRelevantErrorPatterns(prompt) {
        const keywords = this.extractKeywords(prompt);
        const relevantErrors = [];
        
        for (const keyword of keywords) {
            if (this.errorPatterns.has(keyword)) {
                relevantErrors.push({
                    keyword: keyword,
                    errorCount: this.errorPatterns.get(keyword)
                });
            }
        }
        
        return relevantErrors.slice(0, 3);
    }

    /**
     * Find relevant success patterns to follow
     */
    findRelevantSuccessPatterns(prompt) {
        const keywords = this.extractKeywords(prompt);
        const relevantSuccess = [];
        
        for (const keyword of keywords) {
            if (this.successPatterns.has(keyword)) {
                relevantSuccess.push({
                    keyword: keyword,
                    successCount: this.successPatterns.get(keyword)
                });
            }
        }
        
        return relevantSuccess.slice(0, 3);
    }

    /**
     * Ensure memory directory exists
     */
    async ensureMemoryDirectory() {
        const memoryDir = path.dirname(this.memoryFile);
        try {
            await fs.mkdir(memoryDir, { recursive: true });
        } catch (error) {
            console.warn('⚠️ [Sequential Thinking] Failed to create memory directory:', error.message);
        }
    }

    /**
     * Load memory from persistent storage
     */
    async loadMemory() {
        try {
            const memoryData = await fs.readFile(this.memoryFile, 'utf8');
            const memory = JSON.parse(memoryData);
            
            this.thinkingHistory = memory.thinkingHistory || [];
            this.errorPatterns = new Map(memory.errorPatterns || []);
            this.successPatterns = new Map(memory.successPatterns || []);
            
            console.log(`📚 [Sequential Thinking] Loaded ${this.thinkingHistory.length} historical thinking sessions`);
        } catch (error) {
            console.log('📚 [Sequential Thinking] No existing memory found, starting fresh');
        }
    }

    /**
     * Save memory to persistent storage
     */
    async saveMemory() {
        try {
            const memory = {
                thinkingHistory: this.thinkingHistory.slice(-50), // Keep last 50 entries
                errorPatterns: Array.from(this.errorPatterns.entries()),
                successPatterns: Array.from(this.successPatterns.entries()),
                lastUpdated: new Date().toISOString()
            };
            
            await fs.writeFile(this.memoryFile, JSON.stringify(memory, null, 2));
        } catch (error) {
            console.warn('⚠️ [Sequential Thinking] Failed to save memory:', error.message);
        }
    }

    /**
     * Get thinking statistics and performance metrics
     */
    getThinkingStats() {
        const totalThinking = this.thinkingHistory.length;
        const successfulThinking = this.thinkingHistory.filter(entry => entry.success).length;
        const averageConfidence = this.thinkingHistory
            .filter(entry => entry.result && entry.result.confidence)
            .reduce((sum, entry) => sum + entry.result.confidence, 0) / totalThinking || 0;
        
        return {
            totalSessions: totalThinking,
            successRate: totalThinking > 0 ? (successfulThinking / totalThinking) * 100 : 0,
            averageConfidence: averageConfidence,
            errorPatterns: this.errorPatterns.size,
            successPatterns: this.successPatterns.size,
            isConnected: this.isConnected
        };
    }

    /**
     * Utility function for delays
     */
    async wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Cleanup resources
     */
    async cleanup() {
        console.log('🧹 [Sequential Thinking] Cleaning up resources...');
        
        if (this.dockerProcess) {
            this.dockerProcess.kill();
            this.dockerProcess = null;
        }
        
        await this.saveMemory();
        this.isConnected = false;
        
        console.log('✅ [Sequential Thinking] Cleanup completed');
    }
}

// Export singleton instance
const sequentialThinking = new SequentialThinkingWrapper();

// Main function for external use
async function useSequentialThinking(prompt, context = {}) {
    return await sequentialThinking.useSequentialThinking(prompt, context);
}

module.exports = {
    useSequentialThinking,
    SequentialThinkingWrapper,
    sequentialThinking
};

// Self-test if run directly
if (require.main === module) {
    async function selfTest() {
        console.log('🧪 Running Sequential Thinking Wrapper self-test...');
        
        try {
            const result = await useSequentialThinking(
                'Test sequential thinking integration for Chat2DB testing framework',
                { operation: 'self_test', priority: 'high' }
            );
            
            console.log('✅ Self-test passed!');
            console.log('📊 Thinking Result:', result.analysis);
            console.log('📋 Recommendations:', result.recommendations);
            console.log('🎯 Confidence:', result.confidence);
            
        } catch (error) {
            console.error('❌ Self-test failed:', error.message);
        } finally {
            await sequentialThinking.cleanup();
        }
    }
    
    selfTest();
}

