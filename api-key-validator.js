/**
 * API Key Validator
 * Provides validation functions and patterns for different AI service API keys
 */
export class ApiKeyValidator {
    constructor() {
        this.validationPatterns = {
            // ChatGPT/OpenAI: sk- followed by 40-52 chars, or sk-proj- followed by 36-52 chars
            // Upper limit to reject overly long keys
            chatgpt: /^sk-(proj-[a-zA-Z0-9]{36,52}|[a-zA-Z0-9]{40,52})$/,
            
            // Claude/Anthropic: starts with 'sk-ant-' followed by alphanumeric, dash, underscore
            // 40-80 characters after sk-ant- (reasonable upper bound)
            claude: /^sk-ant-[a-zA-Z0-9-_]{40,80}$/,
            
            // Gemini/Google AI: starts with 'AIzaSy' followed by 30-45 alphanumeric/underscore/dash chars
            // Upper limit to reject overly long keys
            gemini: /^AIzaSy[a-zA-Z0-9-_]{30,45}$/
        };
    }

    /**
     * Validate ChatGPT/OpenAI API key
     * @param {string} key - API key to validate
     * @returns {boolean} True if valid format
     */
    validateChatGptKey(key) {
        if (!key || typeof key !== 'string') {
            return false;
        }
        return this.validationPatterns.chatgpt.test(key);
    }

    /**
     * Validate Claude/Anthropic API key  
     * @param {string} key - API key to validate
     * @returns {boolean} True if valid format
     */
    validateClaudeKey(key) {
        if (!key || typeof key !== 'string') {
            return false;
        }
        return this.validationPatterns.claude.test(key);
    }

    /**
     * Validate Gemini/Google AI API key
     * @param {string} key - API key to validate
     * @returns {boolean} True if valid format
     */
    validateGeminiKey(key) {
        if (!key || typeof key !== 'string') {
            return false;
        }
        return this.validationPatterns.gemini.test(key);
    }

    /**
     * Validate API key by service type
     * @param {string} service - Service name (chatgpt, claude, gemini, or custom)
     * @param {string} key - API key to validate
     * @returns {boolean} True if valid format
     */
    validateByService(service, key) {
        if (!service || typeof service !== 'string') {
            return false;
        }
        if (!key || typeof key !== 'string') {
            return false;
        }

        const normalizedService = service.toLowerCase();
        
        switch (normalizedService) {
            case 'chatgpt':
                return this.validateChatGptKey(key);
            case 'claude':
                return this.validateClaudeKey(key);
            case 'gemini':
                return this.validateGeminiKey(key);
            default:
                // Check for custom patterns
                const pattern = this.validationPatterns[normalizedService];
                if (pattern instanceof RegExp) {
                    return pattern.test(key);
                }
                return false;
        }
    }

    /**
     * Validate multiple API keys
     * @param {Map} apiKeys - Map of service names to API keys
     * @returns {Object} Object with service names as keys and validation results as values
     */
    validateApiKeys(apiKeys) {
        const results = {};
        
        if (!apiKeys || !(apiKeys instanceof Map)) {
            return results;
        }

        for (const [service, key] of apiKeys) {
            results[service] = this.validateByService(service, key);
        }

        return results;
    }

    /**
     * Get validation patterns for all services
     * @returns {Object} Object containing RegExp patterns for each service
     */
    getValidationPatterns() {
        return { ...this.validationPatterns };
    }

    /**
     * Set custom validation pattern for a service
     * @param {string} service - Service name
     * @param {RegExp} pattern - Validation pattern
     */
    setValidationPattern(service, pattern) {
        if (service && pattern instanceof RegExp) {
            this.validationPatterns[service.toLowerCase()] = pattern;
        }
    }

    /**
     * Get user-friendly validation rules for display
     * @returns {Object} Object with service names and their validation rules
     */
    getValidationRules() {
        return {
            chatgpt: 'Must start with "sk-" followed by at least 48 characters (letters, numbers)',
            claude: 'Must start with "sk-ant-" followed by at least 40 characters (letters, numbers, dashes, underscores)',
            gemini: 'Must start with "AIzaSy" followed by at least 35 characters (letters, numbers, dashes, underscores)'
        };
    }

    /**
     * Get detailed validation info for a specific key
     * @param {string} service - Service name
     * @param {string} key - API key to analyze
     * @returns {Object} Detailed validation information
     */
    getValidationInfo(service, key) {
        const isValid = this.validateByService(service, key);
        const rules = this.getValidationRules();
        
        return {
            service,
            key: key ? key.substring(0, 10) + '...' : '(empty)', // Mask key for security
            isValid,
            rule: rules[service?.toLowerCase()] || 'Unknown service',
            length: key ? key.length : 0
        };
    }
}