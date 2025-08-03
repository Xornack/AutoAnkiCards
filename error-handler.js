/**
 * ErrorHandler Class
 * Centralized error handling and logging system
 */
export class ErrorHandler {
    constructor() {
        this.errorLog = [];
        this.maxLogSize = 100;
        this.setupGlobalErrorHandling();
    }
    
    /**
     * Set up global error handling
     * @private
     */
    setupGlobalErrorHandling() {
        // Handle unhandled promise rejections
        if (typeof window !== 'undefined') {
            window.addEventListener('unhandledrejection', (event) => {
                this.handleError(event.reason, 'Unhandled Promise Rejection');
                event.preventDefault();
            });
        }
    }
    
    /**
     * Handle and log errors
     * @param {Error|string} error - Error object or message
     * @param {string} context - Context where error occurred
     * @param {Object} metadata - Additional error metadata
     */
    handleError(error, context = 'Unknown', metadata = {}) {
        const errorInfo = this.processError(error, context, metadata);
        this.logError(errorInfo);
        this.displayErrorToUser(errorInfo);
        
        // Log to console in development
        if (this.isDevelopment()) {
            console.error('Error handled:', errorInfo);
        }
    }
    
    /**
     * Process error into standardized format
     * @param {Error|string} error - Error object or message
     * @param {string} context - Context where error occurred
     * @param {Object} metadata - Additional metadata
     * @returns {Object} Processed error information
     * @private
     */
    processError(error, context, metadata) {
        const timestamp = new Date().toISOString();
        const id = this.generateErrorId();
        
        let message, stack, name;
        
        if (error instanceof Error) {
            message = error.message;
            stack = error.stack;
            name = error.name;
        } else if (typeof error === 'string') {
            message = error;
            stack = new Error().stack;
            name = 'CustomError';
        } else {
            message = 'Unknown error occurred';
            stack = new Error().stack;
            name = 'UnknownError';
        }
        
        return {
            id,
            timestamp,
            name,
            message,
            context,
            stack,
            metadata,
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
            url: typeof window !== 'undefined' ? window.location.href : 'Unknown'
        };
    }
    
    /**
     * Generate unique error ID
     * @returns {string} Error ID
     * @private
     */
    generateErrorId() {
        return 'err_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    /**
     * Log error to internal storage
     * @param {Object} errorInfo - Processed error information
     * @private
     */
    logError(errorInfo) {
        this.errorLog.unshift(errorInfo);
        
        // Maintain log size limit
        if (this.errorLog.length > this.maxLogSize) {
            this.errorLog = this.errorLog.slice(0, this.maxLogSize);
        }
        
        // Store in localStorage for persistence (excluding stack traces for space)
        try {
            const storageLog = this.errorLog.map(err => ({
                id: err.id,
                timestamp: err.timestamp,
                name: err.name,
                message: err.message,
                context: err.context
            })).slice(0, 20); // Keep only last 20 for storage
            
            localStorage.setItem('anki_error_log', JSON.stringify(storageLog));
        } catch (e) {
            // localStorage might be full or unavailable
            console.warn('Could not save error log to localStorage:', e);
        }
    }
    
    /**
     * Display user-friendly error message
     * @param {Object} errorInfo - Processed error information
     * @private
     */
    displayErrorToUser(errorInfo) {
        const userMessage = this.getUserFriendlyMessage(errorInfo);
        
        // Try to show notification through UI manager if available
        if (typeof window !== 'undefined' && window.ankiCardGenerator?.uiManager) {
            window.ankiCardGenerator.uiManager.showNotification(userMessage, 'error');
        } else {
            // Fallback to basic notification
            this.showBasicNotification(userMessage, 'error');
        }
    }
    
    /**
     * Generate user-friendly error message
     * @param {Object} errorInfo - Error information
     * @returns {string} User-friendly message
     * @private
     */
    getUserFriendlyMessage(errorInfo) {
        const { context, message, name } = errorInfo;
        
        // API-related errors
        if (context.includes('API') || context.includes('api')) {
            if (message.includes('401') || message.includes('unauthorized')) {
                return 'Invalid API key. Please check your API credentials.';
            }
            if (message.includes('429') || message.includes('rate limit')) {
                return 'API rate limit exceeded. Please wait a moment and try again.';
            }
            if (message.includes('network') || message.includes('fetch')) {
                return 'Network error. Please check your internet connection and try again.';
            }
            return 'API request failed. Please try again or use a different AI model.';
        }
        
        // File-related errors
        if (context.includes('file') || context.includes('File')) {
            return 'File processing failed. Please check the file format and try again.';
        }
        
        // Clipboard errors
        if (context.includes('clipboard')) {
            return 'Could not copy to clipboard. Please try copying manually.';
        }
        
        // Validation errors
        if (context.includes('validation') || message.includes('invalid')) {
            return 'Invalid input. Please check your data and try again.';
        }
        
        // Generic network errors
        if (name === 'NetworkError' || message.includes('network')) {
            return 'Network error. Please check your connection and try again.';
        }
        
        // Storage errors
        if (message.includes('localStorage') || message.includes('storage')) {
            return 'Storage error. Some features may not work properly.';
        }
        
        // Default message
        return 'An unexpected error occurred. Please try again.';
    }
    
    /**
     * Show basic notification (fallback)
     * @param {string} message - Message to display
     * @param {string} type - Notification type
     * @private
     */
    showBasicNotification(message, type) {
        // Create or get notification container
        let container = document.getElementById('error-notification-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'error-notification-container';
            container.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                max-width: 300px;
            `;
            document.body.appendChild(container);
        }
        
        // Create notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            background: ${type === 'error' ? '#f44336' : '#2196F3'};
            color: white;
            padding: 12px 16px;
            border-radius: 4px;
            margin-bottom: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
            line-height: 1.4;
            cursor: pointer;
        `;
        notification.textContent = message;
        
        // Auto-remove and click-to-remove
        const remove = () => {
            if (notification.parentNode) {
                notification.remove();
            }
        };
        
        notification.addEventListener('click', remove);
        setTimeout(remove, 5000);
        
        container.appendChild(notification);
    }
    
    /**
     * Check if running in development mode
     * @returns {boolean} Is development
     * @private
     */
    isDevelopment() {
        return typeof window !== 'undefined' && 
               (window.location.hostname === 'localhost' || 
                window.location.hostname === '127.0.0.1' ||
                window.location.hostname.includes('dev'));
    }
    
    /**
     * Get error log
     * @returns {Array} Array of error objects
     */
    getErrorLog() {
        return [...this.errorLog];
    }
    
    /**
     * Clear error log
     */
    clearErrorLog() {
        this.errorLog = [];
        try {
            localStorage.removeItem('anki_error_log');
        } catch (e) {
            console.warn('Could not clear error log from localStorage:', e);
        }
    }
    
    /**
     * Get error statistics
     * @returns {Object} Error statistics
     */
    getErrorStats() {
        const now = Date.now();
        const oneHour = 60 * 60 * 1000;
        const oneDay = 24 * oneHour;
        
        const recentErrors = this.errorLog.filter(err => 
            now - new Date(err.timestamp).getTime() < oneHour
        );
        
        const dailyErrors = this.errorLog.filter(err => 
            now - new Date(err.timestamp).getTime() < oneDay
        );
        
        const errorsByContext = this.errorLog.reduce((acc, err) => {
            acc[err.context] = (acc[err.context] || 0) + 1;
            return acc;
        }, {});
        
        return {
            total: this.errorLog.length,
            lastHour: recentErrors.length,
            lastDay: dailyErrors.length,
            byContext: errorsByContext,
            lastError: this.errorLog[0] || null
        };
    }
    
    /**
     * Export error log for debugging
     * @returns {string} JSON string of error log
     */
    exportErrorLog() {
        return JSON.stringify({
            timestamp: new Date().toISOString(),
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
            url: typeof window !== 'undefined' ? window.location.href : 'Unknown',
            errors: this.errorLog
        }, null, 2);
    }
    
    /**
     * Handle API-specific errors with retry logic
     * @param {Error} error - API error
     * @param {string} apiName - Name of the API
     * @param {Function} retryCallback - Function to retry the operation
     * @returns {Promise} Retry promise
     */
    async handleApiError(error, apiName, retryCallback = null) {
        const context = `${apiName} API Error`;
        
        // Determine if error is retryable
        const isRetryable = this.isRetryableError(error);
        
        this.handleError(error, context, {
            apiName,
            isRetryable,
            canRetry: !!retryCallback
        });
        
        // Offer retry for retryable errors
        if (isRetryable && retryCallback) {
            return this.attemptRetry(retryCallback, apiName);
        }
        
        throw error;
    }
    
    /**
     * Check if error is retryable
     * @param {Error} error - Error to check
     * @returns {boolean} Is retryable
     * @private
     */
    isRetryableError(error) {
        const retryablePatterns = [
            /network/i,
            /timeout/i,
            /503/,
            /502/,
            /500/,
            /rate limit/i,
            /too many requests/i
        ];
        
        const message = error.message || error.toString();
        return retryablePatterns.some(pattern => pattern.test(message));
    }
    
    /**
     * Attempt to retry an operation
     * @param {Function} retryCallback - Function to retry
     * @param {string} apiName - API name
     * @returns {Promise} Retry result
     * @private
     */
    async attemptRetry(retryCallback, apiName) {
        return new Promise((resolve, reject) => {
            if (typeof window !== 'undefined' && window.ankiCardGenerator?.uiManager) {
                // Show retry option to user
                const retryMessage = `${apiName} request failed. Would you like to retry?`;
                if (confirm(retryMessage)) {
                    retryCallback().then(resolve).catch(reject);
                } else {
                    reject(new Error('User cancelled retry'));
                }
            } else {
                // Auto-retry once after short delay
                setTimeout(() => {
                    retryCallback().then(resolve).catch(reject);
                }, 1000);
            }
        });
    }
}