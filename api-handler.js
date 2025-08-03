import { EnhancedErrorHandler } from './enhanced-error-handler.js';

/**
 * ApiManager Class
 * Handles all API interactions with ChatGPT, Claude, and Gemini
 * Includes rate limiting, error handling, and security measures
 */
export class ApiManager {
    /**
     * @param {ErrorHandler} errorHandler - Error handler instance
     */
    constructor(errorHandler) {
        this.errorHandler = errorHandler;
        this.enhancedErrorHandler = new EnhancedErrorHandler();
        this.rateLimiter = new Map();
        this.requestQueue = new Map();
        this.maxRetries = 3;
        this.baseDelay = 1000; // 1 second
        
        this.apiConfigs = {
            chatgpt: {
                name: 'ChatGPT',
                endpoint: 'https://api.openai.com/v1/chat/completions',
                headers: (apiKey) => ({
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                }),
                formatRequest: (prompt) => ({
                    model: 'gpt-4o-mini',
                    messages: [{
                        role: 'user',
                        content: prompt
                    }],
                    max_tokens: 2000,
                    temperature: 0.7
                }),
                extractResponse: (data) => data.choices[0]?.message?.content,
                rateLimitReset: 60000 // 1 minute
            },
            claude: {
                name: 'Claude',
                endpoint: 'https://api.anthropic.com/v1/messages',
                headers: (apiKey) => ({
                    'x-api-key': apiKey,
                    'Content-Type': 'application/json',
                    'anthropic-version': '2023-06-01'
                }),
                formatRequest: (prompt) => ({
                    model: 'claude-3-haiku-20240307',
                    max_tokens: 2000,
                    messages: [{
                        role: 'user',
                        content: prompt
                    }]
                }),
                extractResponse: (data) => data.content[0]?.text,
                rateLimitReset: 60000
            },
            gemini: {
                name: 'Gemini',
                endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent',
                headers: (apiKey) => ({
                    'Content-Type': 'application/json'
                }),
                formatRequest: (prompt) => ({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }],
                    generationConfig: {
                        maxOutputTokens: 2000,
                        temperature: 0.7
                    }
                }),
                extractResponse: (data) => data.candidates[0]?.content?.parts[0]?.text,
                rateLimitReset: 60000,
                useApiKeyInUrl: true
            }
        };
    }
    
    /**
     * Set UI manager for enhanced error handling
     * @param {Object} uiManager - UI manager instance
     */
    setUiManager(uiManager) {
        this.enhancedErrorHandler.setUiManager(uiManager);
    }
    
    /**
     * Validate API keys for all provided services
     * @param {Map} apiKeys - Map of service name to API key
     * @returns {Promise<Object>} Validation results
     */
    async validateApiKeys(apiKeys) {
        const validationResults = {};
        const validationPromises = [];
        
        for (const [service, apiKey] of apiKeys) {
            if (this.apiConfigs[service]) {
                validationPromises.push(
                    this.validateSingleApiKey(service, apiKey)
                        .then(isValid => {
                            validationResults[service] = isValid;
                        })
                        .catch(() => {
                            validationResults[service] = false;
                        })
                );
            }
        }
        
        await Promise.all(validationPromises);
        return validationResults;
    }
    
    /**
     * Validate a single API key
     * @param {string} service - Service name
     * @param {string} apiKey - API key to validate
     * @returns {Promise<boolean>} Is valid
     * @private
     */
    async validateSingleApiKey(service, apiKey) {
        if (!apiKey || !this.apiConfigs[service]) {
            return false;
        }
        
        try {
            // Use a minimal test request for validation
            const testPrompt = 'Hello';
            const config = this.apiConfigs[service];
            
            const endpoint = config.useApiKeyInUrl ? 
                `${config.endpoint}?key=${apiKey}` : 
                config.endpoint;
            
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: config.headers(apiKey),
                body: JSON.stringify(config.formatRequest(testPrompt)),
                signal: AbortSignal.timeout(10000) // 10 second timeout
            });
            
            return response.ok || response.status === 429; // 429 means valid but rate limited
        } catch (error) {
            console.warn(`API validation failed for ${service}:`, error.message);
            return false;
        }
    }
    
    /**
     * Generate cards using specified AI model
     * @param {string} model - AI model to use
     * @param {string} prompt - Prompt to send
     * @param {string} apiKey - API key for the service
     * @returns {Promise<string>} Generated response
     */
    async generateCards(model, prompt, apiKey) {
        if (!this.apiConfigs[model]) {
            throw new Error(`Unsupported AI model: ${model}`);
        }
        
        if (!apiKey) {
            throw new Error(`API key required for ${model}`);
        }
        
        // Check rate limiting
        await this.checkRateLimit(model);
        
        // Add to request queue
        const requestId = this.generateRequestId();
        this.addToQueue(model, requestId);
        
        try {
            const response = await this.enhancedErrorHandler.executeWithRetry(
                () => this.makeApiRequest(model, prompt, apiKey),
                model
            );
            this.updateRateLimit(model);
            return response;
        } catch (error) {
            // Display user-friendly error message
            this.enhancedErrorHandler.displayErrorToUser(error, model);
            
            // Track error frequency for analytics
            this.enhancedErrorHandler.trackErrorFrequency(error, model);
            
            // Re-throw with enhanced error information
            const standardizedError = this.enhancedErrorHandler.createStandardizedError(error, model);
            throw new Error(this.enhancedErrorHandler.getSpecificErrorMessage(error, model));
        } finally {
            this.removeFromQueue(model, requestId);
        }
    }
    
    /**
     * Make API request (retry logic now handled by enhancedErrorHandler)
     * @param {string} model - AI model
     * @param {string} prompt - Prompt text
     * @param {string} apiKey - API key
     * @returns {Promise<string>} API response
     * @private
     */
    async makeApiRequest(model, prompt, apiKey) {
        const config = this.apiConfigs[model];
        
        const endpoint = config.useApiKeyInUrl ? 
            `${config.endpoint}?key=${apiKey}` : 
            config.endpoint;
        
        const requestBody = config.formatRequest(prompt);
        
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: config.headers(apiKey),
                body: JSON.stringify(requestBody),
                signal: AbortSignal.timeout(30000) // 30 second timeout
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const error = new Error(errorData.error?.message || `HTTP ${response.status}`);
                error.status = response.status;
                error.response = errorData;
                throw error;
            }
            
            const data = await response.json();
            const extractedResponse = config.extractResponse(data);
            
            if (!extractedResponse) {
                throw new Error('Invalid response format from API');
            }
            
            return extractedResponse;
            
        } catch (error) {
            throw error;
        }
    }
    
    /**
     * Check if error is retryable
     * @param {Error} error - Error to check
     * @returns {boolean} Is retryable
     * @private
     */
    isRetryableError(error) {
        // Network errors, timeouts, and 5xx server errors are retryable
        return (
            error.name === 'TypeError' && error.message.includes('fetch') ||
            error.name === 'AbortError' ||
            (error.status >= 500 && error.status < 600) ||
            error.status === 429 // Rate limit
        );
    }
    
    /**
     * Calculate exponential backoff delay
     * @param {number} attempt - Attempt number
     * @returns {number} Delay in milliseconds
     * @private
     */
    calculateBackoffDelay(attempt) {
        const jitter = Math.random() * 0.1; // Add jitter to prevent thundering herd
        return Math.floor(this.baseDelay * Math.pow(2, attempt - 1) * (1 + jitter));
    }
    
    /**
     * Sleep for specified duration
     * @param {number} ms - Milliseconds to sleep
     * @returns {Promise} Sleep promise
     * @private
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * Check rate limiting for service
     * @param {string} service - Service name
     * @returns {Promise} Rate limit check
     * @private
     */
    async checkRateLimit(service) {
        const now = Date.now();
        const rateLimit = this.rateLimiter.get(service);
        
        if (rateLimit && rateLimit.resetTime > now) {
            const waitTime = rateLimit.resetTime - now;
            if (rateLimit.requests >= rateLimit.maxRequests) {
                throw new Error(`Rate limit exceeded for ${service}. Try again in ${Math.ceil(waitTime / 1000)} seconds.`);
            }
        }
    }
    
    /**
     * Update rate limiting information
     * @param {string} service - Service name
     * @private
     */
    updateRateLimit(service) {
        const now = Date.now();
        const config = this.apiConfigs[service];
        const resetTime = now + config.rateLimitReset;
        
        const currentLimit = this.rateLimiter.get(service);
        
        if (!currentLimit || currentLimit.resetTime <= now) {
            this.rateLimiter.set(service, {
                requests: 1,
                maxRequests: 50, // Conservative limit
                resetTime
            });
        } else {
            currentLimit.requests++;
        }
    }
    
    /**
     * Add request to queue
     * @param {string} service - Service name
     * @param {string} requestId - Request ID
     * @private
     */
    addToQueue(service, requestId) {
        if (!this.requestQueue.has(service)) {
            this.requestQueue.set(service, new Set());
        }
        this.requestQueue.get(service).add(requestId);
    }
    
    /**
     * Remove request from queue
     * @param {string} service - Service name
     * @param {string} requestId - Request ID
     * @private
     */
    removeFromQueue(service, requestId) {
        const queue = this.requestQueue.get(service);
        if (queue) {
            queue.delete(requestId);
        }
    }
    
    /**
     * Generate unique request ID
     * @returns {string} Request ID
     * @private
     */
    generateRequestId() {
        return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    /**
     * Get queue status for all services
     * @returns {Object} Queue status
     */
    getQueueStatus() {
        const status = {};
        for (const [service, queue] of this.requestQueue) {
            status[service] = queue.size;
        }
        return status;
    }
    
    /**
     * Get rate limit status
     * @returns {Object} Rate limit status
     */
    getRateLimitStatus() {
        const now = Date.now();
        const status = {};
        
        for (const [service, limit] of this.rateLimiter) {
            if (limit.resetTime > now) {
                status[service] = {
                    requests: limit.requests,
                    maxRequests: limit.maxRequests,
                    resetIn: limit.resetTime - now
                };
            }
        }
        
        return status;
    }
    
    /**
     * Cancel all pending requests for a service
     * @param {string} service - Service name
     */
    cancelRequests(service) {
        const queue = this.requestQueue.get(service);
        if (queue) {
            queue.clear();
        }
    }
    
    /**
     * Test API connectivity
     * @param {string} service - Service to test
     * @param {string} apiKey - API key
     * @returns {Promise<Object>} Test results
     */
    async testConnectivity(service, apiKey) {
        const startTime = Date.now();
        const results = {
            service,
            success: false,
            latency: 0,
            error: null
        };
        
        try {
            const isValid = await this.validateSingleApiKey(service, apiKey);
            results.success = isValid;
        } catch (error) {
            results.error = error.message;
        } finally {
            results.latency = Date.now() - startTime;
        }
        
        return results;
    }
    
    /**
     * Get API usage statistics
     * @returns {Object} Usage statistics
     */
    getUsageStats() {
        const stats = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            averageLatency: 0,
            byService: {}
        };
        
        // This would be implemented with proper tracking
        // For now, return empty stats
        return stats;
    }
    
    /**
     * Clear all rate limiting and queue data
     */
    reset() {
        this.rateLimiter.clear();
        this.requestQueue.clear();
    }
}