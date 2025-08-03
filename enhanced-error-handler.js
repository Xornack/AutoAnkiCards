/**
 * Enhanced Error Handler
 * Advanced error handling for API calls with retry logic, specific error messages,
 * and user-friendly error display
 */

export class EnhancedErrorHandler {
    constructor() {
        this.uiManager = null;
        this.errorFrequency = new Map(); // service -> error type -> count
        this.maxRetries = {
            'RATE_LIMIT': 3,
            'NETWORK_ERROR': 2,
            'SERVER_ERROR': 2,
            'TIMEOUT': 2,
            'INVALID_API_KEY': 0,
            'MODEL_UNAVAILABLE': 1
        };
        this.errorStats = {
            totalErrors: 0,
            errorsByService: {},
            errorsByType: {}
        };
    }

    /**
     * Set UI manager for displaying errors
     * @param {Object} uiManager - UI manager instance
     */
    setUiManager(uiManager) {
        this.uiManager = uiManager;
    }

    /**
     * Create standardized error response
     * @param {Error} error - Original error
     * @param {string} service - API service name
     * @returns {Object} Standardized error object
     */
    createStandardizedError(error, service) {
        const errorType = this.getErrorType(error);
        
        return {
            type: errorType,
            service: service,
            message: error.message,
            originalError: error,
            timestamp: new Date().toISOString(),
            retryable: this.isRetryable(error),
            status: error.status || null,
            cause: error.cause || null
        };
    }

    /**
     * Get error type classification
     * @param {Error} error - Error to classify
     * @returns {string} Error type
     */
    getErrorType(error) {
        if (error.status === 429 || /rate limit|too many requests/i.test(error.message)) {
            return 'RATE_LIMIT';
        }
        
        if (error.status === 401 || /unauthorized|invalid.*key|authentication/i.test(error.message)) {
            return 'INVALID_API_KEY';
        }
        
        if (error.status === 503 || /unavailable|service.*down/i.test(error.message)) {
            return 'MODEL_UNAVAILABLE';
        }
        
        if (error.status >= 500 || /server.*error|internal.*error/i.test(error.message)) {
            return 'SERVER_ERROR';
        }
        
        if (error.name === 'AbortError' || /timeout/i.test(error.message)) {
            return 'TIMEOUT';
        }
        
        if (error.cause === 'network' || /network|fetch.*failed|connection/i.test(error.message)) {
            return 'NETWORK_ERROR';
        }
        
        return 'UNKNOWN_ERROR';
    }

    /**
     * Determine if error is retryable
     * @param {Error} error - Error to check
     * @returns {boolean} Whether error is retryable
     */
    isRetryable(error) {
        const errorType = this.getErrorType(error);
        return ['RATE_LIMIT', 'NETWORK_ERROR', 'SERVER_ERROR', 'TIMEOUT', 'MODEL_UNAVAILABLE'].includes(errorType);
    }

    /**
     * Get specific error message for user display
     * @param {Error} error - Error object
     * @param {string} service - API service name
     * @returns {string} User-friendly error message
     */
    getSpecificErrorMessage(error, service) {
        const errorType = this.getErrorType(error);
        const serviceName = this.getServiceDisplayName(service);
        
        switch (errorType) {
            case 'RATE_LIMIT':
                return `${serviceName} rate limit exceeded. Please wait a moment and try again, or switch to a different AI model.`;
            
            case 'INVALID_API_KEY':
                return `Invalid API key for ${serviceName}. Please check your API credentials and update them.`;
            
            case 'TIMEOUT':
                return `${serviceName} request timed out. Please check your connection and try again.`;
            
            case 'MODEL_UNAVAILABLE':
                return `${serviceName} is currently unavailable. Please try again later or use a different AI model.`;
            
            case 'SERVER_ERROR':
                return `${serviceName} server error. Please try again in a few moments.`;
            
            case 'NETWORK_ERROR':
                return `Network error connecting to ${serviceName}. Please check your internet connection and try again.`;
            
            default:
                return `An error occurred with ${serviceName}. Please try again or use a different AI model.`;
        }
    }

    /**
     * Get display name for service
     * @param {string} service - Service key
     * @returns {string} Display name
     * @private
     */
    getServiceDisplayName(service) {
        const names = {
            'chatgpt': 'ChatGPT',
            'claude': 'Claude',
            'gemini': 'Gemini'
        };
        return names[service] || service;
    }

    /**
     * Display error to user through UI
     * @param {Error} error - Error to display
     * @param {string} service - API service name
     */
    displayErrorToUser(error, service) {
        const message = this.getSpecificErrorMessage(error, service);
        
        if (this.uiManager) {
            this.uiManager.showNotification(message, 'error');
            
            // Update API status to indicate failure
            const statusUpdate = {};
            statusUpdate[service] = false;
            this.uiManager.updateApiStatus(statusUpdate);
        }
    }

    /**
     * Calculate exponential backoff delay
     * @param {number} attempt - Attempt number (1-based)
     * @param {boolean} withJitter - Whether to add jitter
     * @returns {number} Delay in milliseconds
     */
    calculateBackoffDelay(attempt, withJitter = false) {
        const baseDelay = 1000; // 1 second
        const maxDelay = 30000; // 30 seconds
        
        let delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay);
        
        if (withJitter) {
            // Add ±25% jitter
            const jitter = delay * 0.25 * (Math.random() - 0.5) * 2;
            delay += jitter;
        }
        
        return Math.round(Math.max(delay, baseDelay));
    }

    /**
     * Get maximum retry attempts for error type
     * @param {string} errorType - Type of error
     * @returns {number} Maximum retry attempts
     */
    getMaxRetryAttempts(errorType) {
        return this.maxRetries[errorType] || 0;
    }

    /**
     * Execute function with retry logic
     * @param {Function} fn - Function to execute
     * @param {string} service - API service name
     * @returns {Promise} Result of function execution
     */
    async executeWithRetry(fn, service) {
        let lastError;
        let attempt = 1;
        
        while (true) {
            try {
                return await fn();
            } catch (error) {
                lastError = error;
                const errorType = this.getErrorType(error);
                const maxAttempts = this.getMaxRetryAttempts(errorType) + 1; // +1 for initial attempt
                
                if (!this.isRetryable(error) || attempt >= maxAttempts) {
                    this.trackErrorFrequency(error, service);
                    throw error;
                }
                
                const delay = this.calculateBackoffDelay(attempt, true);
                await this.sleep(delay);
                attempt++;
            }
        }
    }

    /**
     * Sleep for specified milliseconds
     * @param {number} ms - Milliseconds to sleep
     * @returns {Promise} Sleep promise
     * @private
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get recovery suggestions for error type
     * @param {string} errorType - Type of error
     * @param {string} service - API service name
     * @returns {string} Recovery suggestions
     */
    getRecoverySuggestions(errorType, service) {
        switch (errorType) {
            case 'RATE_LIMIT':
                return 'Wait a few minutes before trying again, or switch to a different AI model.';
            
            case 'INVALID_API_KEY':
                return 'Check and update your API key in the settings.';
            
            case 'NETWORK_ERROR':
                return 'Check your internet connection and try again.';
            
            case 'SERVER_ERROR':
                return 'The service is experiencing issues. Try again in a few minutes.';
            
            case 'TIMEOUT':
                return 'Try again with a shorter text input or check your connection.';
            
            default:
                return 'Try again or switch to a different AI model.';
        }
    }

    /**
     * Track error frequency for pattern detection
     * @param {Error} error - Error that occurred
     * @param {string} service - API service name
     */
    trackErrorFrequency(error, service) {
        const errorType = this.getErrorType(error);
        
        // Initialize service tracking if needed
        if (!this.errorFrequency.has(service)) {
            this.errorFrequency.set(service, new Map());
        }
        
        const serviceErrors = this.errorFrequency.get(service);
        const currentCount = serviceErrors.get(errorType) || 0;
        serviceErrors.set(errorType, currentCount + 1);
        
        // Update global statistics
        this.errorStats.totalErrors++;
        this.errorStats.errorsByService[service] = (this.errorStats.errorsByService[service] || 0) + 1;
        this.errorStats.errorsByType[errorType] = (this.errorStats.errorsByType[errorType] || 0) + 1;
    }

    /**
     * Get error frequency for specific service and type
     * @param {string} service - API service name
     * @param {string} errorType - Error type
     * @returns {number} Error frequency count
     */
    getErrorFrequency(service, errorType) {
        const serviceErrors = this.errorFrequency.get(service);
        if (!serviceErrors) return 0;
        return serviceErrors.get(errorType) || 0;
    }

    /**
     * Suggest alternative model when one is failing frequently
     * @param {string} failingService - Service that's failing
     * @returns {string} Alternative service suggestion
     */
    getAlternativeModelSuggestion(failingService) {
        const alternatives = ['chatgpt', 'claude', 'gemini'].filter(s => s !== failingService);
        
        // Find the alternative with lowest error count
        let bestAlternative = alternatives[0];
        let lowestErrorCount = this.errorStats.errorsByService[bestAlternative] || 0;
        
        for (const alt of alternatives) {
            const errorCount = this.errorStats.errorsByService[alt] || 0;
            if (errorCount < lowestErrorCount) {
                bestAlternative = alt;
                lowestErrorCount = errorCount;
            }
        }
        
        return bestAlternative;
    }

    /**
     * Get error statistics
     * @returns {Object} Error statistics
     */
    getErrorStatistics() {
        return {
            totalErrors: this.errorStats.totalErrors,
            errorsByService: { ...this.errorStats.errorsByService },
            errorsByType: { ...this.errorStats.errorsByType }
        };
    }

    /**
     * Reset error statistics
     */
    resetErrorStatistics() {
        this.errorFrequency.clear();
        this.errorStats = {
            totalErrors: 0,
            errorsByService: {},
            errorsByType: {}
        };
    }
}