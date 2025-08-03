import { ApiManager } from './api-handler.js';
import { AnkiFormatter } from './anki-formatter.js';
import { PromptManager } from './prompts.js';
import { UIManager } from './ui-manager.js';
import { StorageManager } from './storage-manager.js';
import { ErrorHandler } from './error-handler.js';
import { ApiKeyParser } from './api-key-parser.js';
import { ApiKeyValidator } from './api-key-validator.js';

/**
 * Main Application Class
 * Orchestrates all components and manages application lifecycle
 */
class AnkiCardGenerator {
    /**
     * @param {Object} config - Application configuration
     */
    constructor(config = {}) {
        this.config = {
            maxTextLength: 10000,
            maxCards: 20,
            defaultModel: 'chatgpt',
            ...config
        };
        
        this.state = {
            isGenerating: false,
            apiKeys: new Map(),
            generatedCards: [],
            currentModel: this.config.defaultModel
        };
        
        this.initializeComponents();
    }
    
    /**
     * Initialize all application components
     * @private
     */
    initializeComponents() {
        try {
            this.errorHandler = new ErrorHandler();
            this.storageManager = new StorageManager();
            this.apiKeyValidator = new ApiKeyValidator();
            this.apiManager = new ApiManager(this.errorHandler);
            this.promptManager = new PromptManager();
            this.ankiFormatter = new AnkiFormatter();
            this.apiKeyParser = new ApiKeyParser();
            this.uiManager = new UIManager(this.handleUIEvents.bind(this));
            
            this.setupEventListeners();
            this.setupApiKeyFileHandler();
            this.loadUserPreferences();
            
            console.log('Anki Card Generator initialized successfully');
        } catch (error) {
            this.errorHandler?.handleError(error, 'Failed to initialize application');
        }
    }
    
    /**
     * Set up global event listeners
     * @private
     */
    setupEventListeners() {
        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            this.errorHandler.handleError(event.reason, 'Unhandled promise rejection');
            event.preventDefault();
        });
        
        // Handle global errors
        window.addEventListener('error', (event) => {
            this.errorHandler.handleError(event.error, 'Global error');
        });
        
        // Handle page unload to clear sensitive data
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });
    }
    
    /**
     * Set up API key file handler
     * @private
     */
    setupApiKeyFileHandler() {
        // Wait for UI to be rendered before setting up file handler
        setTimeout(() => {
            this.apiKeyParser.setupFileInput('api-file', (keys) => {
                this.handleApiKeysFromFile(keys);
            });
        }, 100);
    }
    
    /**
     * Handle API keys loaded from file
     * @param {Map} keys - Parsed API keys
     * @private
     */
    async handleApiKeysFromFile(keys) {
        try {
            this.state.apiKeys = keys;
            this.uiManager.showNotification(`Loaded ${keys.size} API keys from file`, 'success');
            
            // Validate the loaded keys using the validator
            const validationResults = this.apiKeyValidator.validateApiKeys(keys);
            this.uiManager.updateApiStatus(validationResults);
            
            // Show validation results
            const validKeys = Object.values(validationResults).filter(Boolean).length;
            const totalKeys = keys.size;
            
            if (validKeys === totalKeys) {
                this.uiManager.showNotification('All API keys are valid', 'success');
            } else if (validKeys > 0) {
                this.uiManager.showNotification(`${validKeys} of ${totalKeys} API keys are valid`, 'warning');
            } else {
                this.uiManager.showNotification('No valid API keys found', 'error');
            }
        } catch (error) {
            this.errorHandler.handleError(error, 'Failed to process API keys from file');
        }
    }
    
    /**
     * Handle UI events from UIManager
     * @param {string} eventType - Type of event
     * @param {Object} data - Event data
     */
    async handleUIEvents(eventType, data) {
        try {
            switch (eventType) {
                case 'api-keys-updated':
                    await this.handleApiKeysUpdate(data.keys);
                    break;
                case 'generate-cards':
                    await this.generateCards(data.text, data.model);
                    break;
                case 'copy-card':
                    await this.copyCardToClipboard(data.cardId, data.format);
                    break;
                case 'export-cards':
                    await this.exportCards(data.format);
                    break;
                case 'clear-cards':
                    this.clearGeneratedCards();
                    break;
                case 'validate-single-key':
                    this.handleSingleKeyValidation(data.service, data.key);
                    break;
                default:
                    console.warn(`Unknown event type: ${eventType}`);
            }
        } catch (error) {
            this.errorHandler.handleError(error, `Failed to handle ${eventType} event`);
        }
    }
    
    /**
     * Handle API keys update
     * @param {Map} keys - API keys map
     */
    async handleApiKeysUpdate(keys) {
        this.state.apiKeys = keys;
        const validationResults = this.apiKeyValidator.validateApiKeys(keys);
        this.uiManager.updateApiStatus(validationResults);
    }
    
    /**
     * Handle single API key validation
     * @param {string} service - Service name
     * @param {string} key - API key
     */
    handleSingleKeyValidation(service, key) {
        const isValid = this.apiKeyValidator.validateByService(service, key);
        this.uiManager.updateSingleApiStatus(service, isValid);
    }
    
    /**
     * Generate Anki cards from input text
     * @param {string} text - Input text
     * @param {string} model - AI model to use
     */
    async generateCards(text, model) {
        if (this.state.isGenerating) {
            this.uiManager.showNotification('Card generation already in progress', 'warning');
            return;
        }
        
        // Validate input
        if (!text.trim()) {
            this.uiManager.showNotification('Please enter some text to generate cards', 'error');
            return;
        }
        
        if (text.length > this.config.maxTextLength) {
            this.uiManager.showNotification(`Text is too long. Maximum ${this.config.maxTextLength} characters allowed.`, 'error');
            return;
        }
        
        if (!this.state.apiKeys.has(model)) {
            this.uiManager.showNotification(`Please provide API key for ${model}`, 'error');
            return;
        }
        
        this.state.isGenerating = true;
        this.uiManager.setGeneratingState(true);
        
        try {
            const prompt = this.promptManager.buildPrompt(text);
            const response = await this.apiManager.generateCards(model, prompt, this.state.apiKeys.get(model));
            const cards = this.ankiFormatter.parseResponse(response);
            
            this.state.generatedCards = cards;
            this.uiManager.displayCards(cards);
            this.uiManager.showNotification(`Generated ${cards.length} cards successfully`, 'success');
            
        } catch (error) {
            this.errorHandler.handleError(error, 'Failed to generate cards');
        } finally {
            this.state.isGenerating = false;
            this.uiManager.setGeneratingState(false);
        }
    }
    
    /**
     * Copy card to clipboard
     * @param {string} cardId - Card ID
     * @param {string} format - Format type ('anki' or 'text')
     */
    async copyCardToClipboard(cardId, format) {
        const card = this.state.generatedCards.find(c => c.id === cardId);
        if (!card) {
            this.uiManager.showNotification('Card not found', 'error');
            return;
        }
        
        try {
            const formattedCard = this.ankiFormatter.formatForClipboard(card, format);
            await navigator.clipboard.writeText(formattedCard);
            this.uiManager.showNotification('Card copied to clipboard', 'success');
        } catch (error) {
            this.errorHandler.handleError(error, 'Failed to copy card to clipboard');
        }
    }
    
    /**
     * Export all cards
     * @param {string} format - Export format
     */
    async exportCards(format) {
        if (this.state.generatedCards.length === 0) {
            this.uiManager.showNotification('No cards to export', 'warning');
            return;
        }
        
        try {
            const exportData = this.ankiFormatter.exportCards(this.state.generatedCards, format);
            const blob = new Blob([exportData], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `anki-cards-${Date.now()}.txt`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.uiManager.showNotification('Cards exported successfully', 'success');
        } catch (error) {
            this.errorHandler.handleError(error, 'Failed to export cards');
        }
    }
    
    /**
     * Clear all generated cards
     */
    clearGeneratedCards() {
        this.state.generatedCards = [];
        this.uiManager.clearCards();
        this.uiManager.showNotification('Cards cleared', 'info');
    }
    
    /**
     * Load user preferences from storage
     * @private
     */
    loadUserPreferences() {
        const preferences = this.storageManager.getPreferences();
        if (preferences) {
            this.state.currentModel = preferences.defaultModel || this.config.defaultModel;
            this.uiManager.setModelSelection(this.state.currentModel);
        }
    }
    
    /**
     * Save user preferences to storage
     * @private
     */
    saveUserPreferences() {
        this.storageManager.savePreferences({
            defaultModel: this.state.currentModel
        });
    }
    
    /**
     * Cleanup sensitive data and save preferences
     * @private
     */
    cleanup() {
        // Clear API keys from memory
        this.state.apiKeys.clear();
        
        // Clear API key parser memory
        if (this.apiKeyParser) {
            this.apiKeyParser.clearKeys();
        }
        
        // Save user preferences
        this.saveUserPreferences();
        
        console.log('Application cleanup completed');
    }
}

/**
 * Initialize application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.ankiCardGenerator = new AnkiCardGenerator();
    } catch (error) {
        console.error('Failed to initialize Anki Card Generator:', error);
        // Show basic error message to user
        document.body.innerHTML = `
            <div style="padding: 2rem; text-align: center; color: #d32f2f;">
                <h1>Application Error</h1>
                <p>Failed to initialize the application. Please refresh the page and try again.</p>
                <p><small>Error: ${error.message}</small></p>
            </div>
        `;
    }
});

export { AnkiCardGenerator };