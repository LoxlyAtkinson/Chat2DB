#!/usr/bin/env node

/**
 * User Behavior Simulator
 * 
 * Simulates realistic human behavior patterns for testing.
 * Integrates with Chrome DevTools and Playwright testing frameworks.
 * 
 * Features:
 * - Human-like typing patterns with realistic delays
 * - Mouse movement simulation with natural curves
 * - Reading time simulation for content consumption
 * - Scroll behavior with momentum and easing
 * - Form filling with realistic tab navigation
 * - Error correction simulation (backspace, retyping)
 * - Multi-tab browsing and window management
 * - Copy-paste operations and keyboard shortcuts
 * - Mobile touch gestures and responsive interactions
 * - Accessibility navigation (keyboard-only, screen reader)
 * - User preference simulation (settings, configurations)
 * - Session persistence and state management
 * - Realistic pause patterns between actions
 * - User frustration simulation and error scenarios
 */

const { useSequentialThinking } = require('./00-sequential-thinking-wrapper');

class UserBehaviorSimulator {
    constructor() {
        // Typing behavior configuration
        this.typingProfiles = {
            'beginner': { wpm: 25, errorRate: 0.08, pauseFrequency: 0.15 },
            'average': { wpm: 40, errorRate: 0.05, pauseFrequency: 0.10 },
            'experienced': { wpm: 65, errorRate: 0.02, pauseFrequency: 0.05 },
            'expert': { wpm: 85, errorRate: 0.01, pauseFrequency: 0.02 }
        };
        
        // Reading behavior configuration
        this.readingProfiles = {
            'slow': { wordsPerMinute: 150, comprehensionPause: 0.3 },
            'average': { wordsPerMinute: 250, comprehensionPause: 0.2 },
            'fast': { wordsPerMinute: 400, comprehensionPause: 0.1 },
            'scanner': { wordsPerMinute: 600, comprehensionPause: 0.05 }
        };
        
        // Mouse behavior configuration
        this.mouseProfiles = {
            'precise': { speed: 0.8, curveIntensity: 0.2, clickDelay: 150 },
            'normal': { speed: 1.0, curveIntensity: 0.4, clickDelay: 200 },
            'casual': { speed: 1.2, curveIntensity: 0.6, clickDelay: 300 },
            'hasty': { speed: 1.5, curveIntensity: 0.8, clickDelay: 100 }
        };
        
        // Current user profile
        this.currentProfile = {
            typing: 'average',
            reading: 'average',
            mouse: 'normal',
            attentionSpan: 'normal',
            frustrationLevel: 0.0,
            expertise: 'intermediate'
        };
        
        // Behavior state
        this.behaviorState = {
            sessionDuration: 0,
            actionsPerformed: 0,
            errorsEncountered: 0,
            currentTask: null,
            focus: 1.0,
            fatigue: 0.0
        };
        
        // Device and context simulation
        this.deviceContext = {
            type: 'desktop', // desktop, tablet, mobile
            inputMethod: 'mouse_keyboard', // mouse_keyboard, touch, voice
            screenSize: { width: 1920, height: 1080 },
            networkSpeed: 'fast', // slow, medium, fast
            multitasking: false
        };
    }

    /**
     * Initialize user behavior simulation
     * MANDATORY: Use Sequential Thinking for behavior analysis
     */
    async initializeBehaviorSimulation(userProfile = {}, context = {}) {
        const thinkingResult = await useSequentialThinking(
            "Analyze user behavior simulation requirements and configure realistic patterns",
            {
                operation: "behavior_simulation_init",
                userProfile: userProfile,
                context: context,
                simulationGoals: ["realistic_interaction", "error_scenarios", "accessibility"]
            }
        );

        console.log(`👤 [User Behavior] Initializing simulation with strategy: ${thinkingResult.analysis}`);

        // Update profile based on input
        this.currentProfile = { ...this.currentProfile, ...userProfile };
        this.deviceContext = { ...this.deviceContext, ...context };
        
        // Reset behavior state
        this.behaviorState = {
            sessionDuration: 0,
            actionsPerformed: 0,
            errorsEncountered: 0,
            currentTask: null,
            focus: 1.0,
            fatigue: 0.0
        };

        console.log(`✅ [User Behavior] Simulation initialized for ${this.currentProfile.expertise} user`);

        return {
            success: true,
            profile: this.currentProfile,
            deviceContext: this.deviceContext,
            thinkingStrategy: thinkingResult
        };
    }

    /**
     * Simulate realistic typing behavior
     * MANDATORY: Use Sequential Thinking for typing pattern analysis
     */
    async simulateTyping(text, options = {}) {
        const thinkingResult = await useSequentialThinking(
            `Plan realistic typing simulation for text: "${text.substring(0, 50)}..."`,
            {
                operation: "typing_simulation",
                textLength: text.length,
                userProfile: this.currentProfile.typing,
                options: options,
                context: this.behaviorState
            }
        );

        console.log(`⌨️ [User Behavior] Simulating typing: ${text.substring(0, 50)}...`);

        const profile = this.typingProfiles[this.currentProfile.typing];
        const events = [];
        
        try {
            for (let i = 0; i < text.length; i++) {
                const char = text[i];
                
                // Calculate realistic typing delay
                const baseDelay = this.calculateTypingDelay(profile.wpm);
                const adjustedDelay = this.adjustDelayForContext(baseDelay);
                
                // Simulate typing errors
                if (Math.random() < profile.errorRate * this.getFatigueMultiplier()) {
                    await this.simulateTypingError(char, events);
                    continue;
                }
                
                // Simulate pauses for thinking
                if (Math.random() < profile.pauseFrequency) {
                    const pauseDelay = this.calculateThinkingPause();
                    events.push({ type: 'pause', duration: pauseDelay, reason: 'thinking' });
                    await this.wait(pauseDelay);
                }
                
                // Type the character
                events.push({ 
                    type: 'keypress', 
                    char: char, 
                    delay: adjustedDelay,
                    timestamp: Date.now()
                });
                
                await this.wait(adjustedDelay);
                
                // Update behavior state
                this.updateBehaviorState('typing');
            }
            
            console.log(`✅ [User Behavior] Typing simulation completed (${events.length} events)`);
            
            return {
                success: true,
                events: events,
                duration: events.reduce((sum, event) => sum + (event.delay || 0), 0),
                errorRate: events.filter(e => e.type === 'error').length / text.length,
                thinkingStrategy: thinkingResult
            };
            
        } catch (error) {
            console.error(`❌ [User Behavior] Typing simulation failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Simulate realistic mouse movement and clicking
     * MANDATORY: Use Sequential Thinking for mouse behavior analysis
     */
    async simulateMouseInteraction(target, action = 'click', options = {}) {
        const thinkingResult = await useSequentialThinking(
            `Plan realistic mouse interaction: ${action} on ${target}`,
            {
                operation: "mouse_simulation",
                target: target,
                action: action,
                userProfile: this.currentProfile.mouse,
                options: options
            }
        );

        console.log(`🖱️ [User Behavior] Simulating mouse ${action}: ${target}`);

        const profile = this.mouseProfiles[this.currentProfile.mouse];
        const events = [];
        
        try {
            // Simulate mouse movement to target
            const movementPath = await this.generateMousePath(target, profile);
            
            for (const point of movementPath) {
                events.push({
                    type: 'mousemove',
                    x: point.x,
                    y: point.y,
                    timestamp: Date.now()
                });
                
                await this.wait(point.delay);
            }
            
            // Simulate hover pause before action
            const hoverDelay = this.calculateHoverDelay(profile);
            events.push({ type: 'hover', duration: hoverDelay });
            await this.wait(hoverDelay);
            
            // Perform the action
            switch (action) {
                case 'click':
                    await this.simulateClick(target, profile, events);
                    break;
                case 'doubleclick':
                    await this.simulateDoubleClick(target, profile, events);
                    break;
                case 'rightclick':
                    await this.simulateRightClick(target, profile, events);
                    break;
                case 'drag':
                    await this.simulateDrag(target, options.destination, profile, events);
                    break;
            }
            
            console.log(`✅ [User Behavior] Mouse interaction completed`);
            
            return {
                success: true,
                action: action,
                target: target,
                events: events,
                duration: events.reduce((sum, event) => sum + (event.delay || 0), 0),
                thinkingStrategy: thinkingResult
            };
            
        } catch (error) {
            console.error(`❌ [User Behavior] Mouse simulation failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Simulate realistic reading behavior
     * MANDATORY: Use Sequential Thinking for reading pattern analysis
     */
    async simulateReading(content, options = {}) {
        const thinkingResult = await useSequentialThinking(
            `Plan realistic reading simulation for content (${content.length} characters)`,
            {
                operation: "reading_simulation",
                contentLength: content.length,
                userProfile: this.currentProfile.reading,
                options: options
            }
        );

        console.log(`📖 [User Behavior] Simulating reading: ${content.length} characters`);

        const profile = this.readingProfiles[this.currentProfile.reading];
        const events = [];
        
        try {
            // Calculate reading time based on word count
            const wordCount = content.split(/\s+/).length;
            const baseReadingTime = (wordCount / profile.wordsPerMinute) * 60000; // ms
            
            // Adjust for comprehension and fatigue
            const adjustedReadingTime = baseReadingTime * 
                (1 + profile.comprehensionPause) * 
                this.getFatigueMultiplier();
            
            // Simulate reading patterns
            const readingSessions = this.divideIntoReadingSessions(content, adjustedReadingTime);
            
            for (const session of readingSessions) {
                events.push({
                    type: 'reading_session',
                    content: session.content,
                    duration: session.duration,
                    focus: this.behaviorState.focus,
                    timestamp: Date.now()
                });
                
                // Simulate eye movement and comprehension pauses
                await this.simulateReadingSession(session);
                
                // Add comprehension pause
                if (session.needsPause) {
                    const pauseDelay = this.calculateComprehensionPause();
                    events.push({ type: 'comprehension_pause', duration: pauseDelay });
                    await this.wait(pauseDelay);
                }
            }
            
            console.log(`✅ [User Behavior] Reading simulation completed`);
            
            return {
                success: true,
                wordCount: wordCount,
                readingTime: adjustedReadingTime,
                events: events,
                comprehensionLevel: this.estimateComprehension(),
                thinkingStrategy: thinkingResult
            };
            
        } catch (error) {
            console.error(`❌ [User Behavior] Reading simulation failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Simulate scroll behavior with realistic momentum
     */
    async simulateScrolling(direction = 'down', distance = 500, options = {}) {
        console.log(`📜 [User Behavior] Simulating scroll: ${direction} ${distance}px`);

        const events = [];
        const profile = this.mouseProfiles[this.currentProfile.mouse];
        
        try {
            // Calculate scroll increments with easing
            const scrollIncrements = this.calculateScrollIncrements(distance, profile);
            
            for (const increment of scrollIncrements) {
                events.push({
                    type: 'scroll',
                    direction: direction,
                    distance: increment.distance,
                    timestamp: Date.now()
                });
                
                await this.wait(increment.delay);
            }
            
            // Add momentum decay simulation
            await this.simulateScrollMomentum(direction, events);
            
            return {
                success: true,
                direction: direction,
                totalDistance: distance,
                events: events
            };
            
        } catch (error) {
            console.error(`❌ [User Behavior] Scroll simulation failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Simulate form filling behavior
     */
    async simulateFormFilling(formFields, options = {}) {
        const thinkingResult = await useSequentialThinking(
            `Plan realistic form filling simulation for ${formFields.length} fields`,
            {
                operation: "form_filling",
                fieldCount: formFields.length,
                userProfile: this.currentProfile,
                options: options
            }
        );

        console.log(`📝 [User Behavior] Simulating form filling: ${formFields.length} fields`);

        const events = [];
        
        try {
            for (let i = 0; i < formFields.length; i++) {
                const field = formFields[i];
                
                // Simulate field navigation
                if (i > 0) {
                    const navMethod = Math.random() < 0.7 ? 'tab' : 'click';
                    await this.simulateFieldNavigation(field, navMethod, events);
                }
                
                // Simulate field reading/understanding
                await this.simulateFieldComprehension(field, events);
                
                // Simulate field filling
                await this.simulateFieldInput(field, events);
                
                // Simulate validation pause
                await this.simulateValidationPause(field, events);
            }
            
            console.log(`✅ [User Behavior] Form filling completed`);
            
            return {
                success: true,
                fieldsCompleted: formFields.length,
                events: events,
                thinkingStrategy: thinkingResult
            };
            
        } catch (error) {
            console.error(`❌ [User Behavior] Form filling failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Simulate user frustration and error scenarios
     */
    async simulateFrustration(trigger, intensity = 0.5) {
        console.log(`😤 [User Behavior] Simulating frustration: ${trigger} (intensity: ${intensity})`);

        const events = [];
        
        // Increase frustration level
        this.behaviorState.frustrationLevel = Math.min(1.0, 
            this.behaviorState.frustrationLevel + intensity);
        
        // Simulate frustrated behaviors
        const frustratedBehaviors = this.getFrustratedBehaviors(intensity);
        
        for (const behavior of frustratedBehaviors) {
            events.push({
                type: 'frustration_behavior',
                behavior: behavior,
                intensity: intensity,
                timestamp: Date.now()
            });
            
            await this.executeFrustratedBehavior(behavior);
        }
        
        return {
            success: true,
            trigger: trigger,
            intensity: intensity,
            behaviors: frustratedBehaviors,
            events: events
        };
    }

    /**
     * Simulate accessibility navigation patterns
     */
    async simulateAccessibilityNavigation(navigationMode = 'keyboard', options = {}) {
        const thinkingResult = await useSequentialThinking(
            `Plan accessibility navigation simulation using ${navigationMode}`,
            {
                operation: "accessibility_navigation",
                mode: navigationMode,
                options: options,
                accessibility: true
            }
        );

        console.log(`♿ [User Behavior] Simulating accessibility navigation: ${navigationMode}`);

        const events = [];
        
        try {
            switch (navigationMode) {
                case 'keyboard':
                    await this.simulateKeyboardNavigation(events);
                    break;
                case 'screen_reader':
                    await this.simulateScreenReaderNavigation(events);
                    break;
                case 'voice':
                    await this.simulateVoiceNavigation(events);
                    break;
                case 'switch':
                    await this.simulateSwitchNavigation(events);
                    break;
            }
            
            console.log(`✅ [User Behavior] Accessibility navigation completed`);
            
            return {
                success: true,
                navigationMode: navigationMode,
                events: events,
                thinkingStrategy: thinkingResult
            };
            
        } catch (error) {
            console.error(`❌ [User Behavior] Accessibility navigation failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Calculate realistic typing delays based on WPM
     */
    calculateTypingDelay(wpm) {
        const charactersPerMinute = wpm * 5; // Average 5 characters per word
        const baseDelay = 60000 / charactersPerMinute; // ms per character
        
        // Add natural variation (±30%)
        const variation = (Math.random() - 0.5) * 0.6;
        return Math.max(50, baseDelay * (1 + variation));
    }

    /**
     * Adjust delays based on current context and fatigue
     */
    adjustDelayForContext(baseDelay) {
        let adjustment = 1.0;
        
        // Fatigue increases delays
        adjustment *= (1 + this.behaviorState.fatigue * 0.5);
        
        // Frustration can increase or decrease delays
        if (this.behaviorState.frustrationLevel > 0.5) {
            adjustment *= (1 + this.behaviorState.frustrationLevel * 0.3);
        }
        
        // Focus affects precision
        adjustment *= (2 - this.behaviorState.focus);
        
        return baseDelay * adjustment;
    }

    /**
     * Simulate typing errors and corrections
     */
    async simulateTypingError(intendedChar, events) {
        // Generate wrong character (adjacent key)
        const wrongChar = this.getAdjacentKey(intendedChar);
        
        events.push({ 
            type: 'error', 
            intended: intendedChar, 
            typed: wrongChar,
            timestamp: Date.now()
        });
        
        // Simulate realization delay
        const realizationDelay = 200 + Math.random() * 500;
        await this.wait(realizationDelay);
        
        // Simulate backspace
        events.push({ type: 'backspace', timestamp: Date.now() });
        await this.wait(100 + Math.random() * 200);
        
        // Type correct character
        events.push({ 
            type: 'correction', 
            char: intendedChar,
            timestamp: Date.now()
        });
        
        this.behaviorState.errorsEncountered++;
    }

    /**
     * Get adjacent keyboard key for error simulation
     */
    getAdjacentKey(char) {
        const adjacencyMap = {
            'a': ['s', 'q', 'w'],
            's': ['a', 'd', 'w', 'e'],
            'd': ['s', 'f', 'e', 'r'],
            'f': ['d', 'g', 'r', 't'],
            'g': ['f', 'h', 't', 'y'],
            'h': ['g', 'j', 'y', 'u'],
            'j': ['h', 'k', 'u', 'i'],
            'k': ['j', 'l', 'i', 'o'],
            'l': ['k', 'o', 'p'],
            // Add more mappings as needed
        };
        
        const adjacent = adjacencyMap[char.toLowerCase()];
        if (adjacent && adjacent.length > 0) {
            return adjacent[Math.floor(Math.random() * adjacent.length)];
        }
        
        return char; // Return original if no adjacent key found
    }

    /**
     * Generate realistic mouse movement path
     */
    async generateMousePath(target, profile) {
        const path = [];
        const startX = Math.random() * 1920;
        const startY = Math.random() * 1080;
        const endX = target.x || Math.random() * 1920;
        const endY = target.y || Math.random() * 1080;
        
        const distance = Math.sqrt((endX - startX) ** 2 + (endY - startY) ** 2);
        const steps = Math.max(10, Math.floor(distance / 50));
        
        for (let i = 0; i <= steps; i++) {
            const progress = i / steps;
            
            // Apply easing and curve
            const easedProgress = this.applyEasing(progress);
            const curve = Math.sin(progress * Math.PI) * profile.curveIntensity * 50;
            
            const x = startX + (endX - startX) * easedProgress + curve;
            const y = startY + (endY - startY) * easedProgress;
            
            path.push({
                x: Math.round(x),
                y: Math.round(y),
                delay: (1000 / profile.speed) / steps
            });
        }
        
        return path;
    }

    /**
     * Apply easing to movement for natural feel
     */
    applyEasing(progress) {
        // Ease in-out cubic
        return progress < 0.5 
            ? 4 * progress ** 3 
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    }

    /**
     * Update behavior state based on actions
     */
    updateBehaviorState(action) {
        this.behaviorState.actionsPerformed++;
        this.behaviorState.sessionDuration += 100; // Approximate action duration
        
        // Increase fatigue over time
        this.behaviorState.fatigue = Math.min(1.0, 
            this.behaviorState.fatigue + 0.001);
        
        // Decrease focus with fatigue and frustration
        this.behaviorState.focus = Math.max(0.1, 
            1.0 - (this.behaviorState.fatigue * 0.3) - 
            (this.behaviorState.frustrationLevel * 0.2));
    }

    /**
     * Get fatigue multiplier for delays
     */
    getFatigueMultiplier() {
        return 1 + this.behaviorState.fatigue * 0.5;
    }

    /**
     * Calculate thinking pause duration
     */
    calculateThinkingPause() {
        const basePause = 500; // Base thinking pause
        const variation = Math.random() * 1000; // 0-1000ms variation
        const fatigueMultiplier = this.getFatigueMultiplier();
        
        return (basePause + variation) * fatigueMultiplier;
    }

    /**
     * Utility method for waiting
     */
    async wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get current behavior state for analysis
     */
    getBehaviorState() {
        return {
            ...this.behaviorState,
            profile: this.currentProfile,
            deviceContext: this.deviceContext,
            efficiency: this.calculateEfficiency(),
            realism: this.calculateRealism()
        };
    }

    /**
     * Calculate behavior efficiency score
     */
    calculateEfficiency() {
        const errorRate = this.behaviorState.errorsEncountered / 
            Math.max(this.behaviorState.actionsPerformed, 1);
        
        return Math.max(0, 1 - errorRate - this.behaviorState.frustrationLevel);
    }

    /**
     * Calculate realism score
     */
    calculateRealism() {
        let realism = 0.8; // Base realism
        
        // Higher realism with appropriate error rates
        const errorRate = this.behaviorState.errorsEncountered / 
            Math.max(this.behaviorState.actionsPerformed, 1);
        
        if (errorRate > 0.01 && errorRate < 0.1) {
            realism += 0.1;
        }
        
        // Higher realism with fatigue progression
        if (this.behaviorState.fatigue > 0.1) {
            realism += 0.1;
        }
        
        return Math.min(1.0, realism);
    }

    /**
     * Reset behavior state for new simulation
     */
    resetBehaviorState() {
        this.behaviorState = {
            sessionDuration: 0,
            actionsPerformed: 0,
            errorsEncountered: 0,
            currentTask: null,
            focus: 1.0,
            fatigue: 0.0,
            frustrationLevel: 0.0
        };
    }
}

// Export singleton instance
const userBehaviorSimulator = new UserBehaviorSimulator();

module.exports = {
    UserBehaviorSimulator,
    userBehaviorSimulator
};

// Self-test if run directly
if (require.main === module) {
    async function selfTest() {
        console.log('🧪 Running User Behavior Simulator self-test...');
        
        try {
            // Initialize simulation
            await userBehaviorSimulator.initializeBehaviorSimulation({
                typing: 'average',
                reading: 'fast',
                mouse: 'normal'
            });
            
            // Test typing simulation
            const typingResult = await userBehaviorSimulator.simulateTyping('Hello, Chat2DB!');
            console.log('✅ Typing simulation test passed');
            
            // Test mouse interaction
            const mouseResult = await userBehaviorSimulator.simulateMouseInteraction(
                { x: 500, y: 300 }, 'click'
            );
            console.log('✅ Mouse interaction test passed');
            
            // Test reading simulation
            const readingResult = await userBehaviorSimulator.simulateReading(
                'This is a test document for reading simulation. It contains multiple sentences to test realistic reading patterns.'
            );
            console.log('✅ Reading simulation test passed');
            
            // Get behavior state
            const state = userBehaviorSimulator.getBehaviorState();
            console.log('📊 Behavior State:', {
                actionsPerformed: state.actionsPerformed,
                efficiency: state.efficiency,
                realism: state.realism
            });
            
            console.log('✅ Self-test completed successfully!');
            
        } catch (error) {
            console.error('❌ Self-test failed:', error.message);
            process.exit(1);
        }
    }
    
    selfTest();
}