import { HTMLSanitizer } from './html-sanitizer.js';

/**
 * UIManager Class
 * Handles all user interface interactions and DOM manipulation
 */
export class UIManager {
    /**
     * @param {Function} eventCallback - Callback function for UI events
     */
    constructor(eventCallback) {
        this.eventCallback = eventCallback;
        this.elements = {};
        this.notificationTimeout = null;
        
        this.initializeElements();
        this.setupEventListeners();
        this.renderInitialUI();
    }
    
    /**
     * Initialize DOM element references
     * @private
     */
    initializeElements() {
        this.elements = {
            apiSection: document.getElementById('api-section'),
            inputSection: document.getElementById('input-section'),
            outputSection: document.getElementById('output-section'),
            apiStatus: document.getElementById('api-status')
        };
        
        // Validate required elements exist
        Object.entries(this.elements).forEach(([key, element]) => {
            if (!element) {
                throw new Error(`Required element not found: ${key}`);
            }
        });
    }
    
    /**
     * Render initial UI components
     * @private
     */
    renderInitialUI() {
        this.renderApiSection();
        this.renderInputSection();
        this.renderOutputSection();
        this.createNotificationContainer();
    }
    
    /**
     * Render API configuration section
     * @private
     */
    renderApiSection() {
        this.elements.apiSection.innerHTML = `
            <div class="api-config">
                <div class="api-input-method">
                    <label for="api-input-method">API Key Input Method:</label>
                    <select id="api-input-method" class="form-select">
                        <option value="manual">Manual Entry</option>
                        <option value="file">Upload File</option>
                    </select>
                </div>
                
                <div id="manual-api-inputs" class="api-inputs">
                    <div class="api-key-group">
                        <label for="chatgpt-key">ChatGPT API Key:</label>
                        <div class="input-with-status">
                            <input type="password" id="chatgpt-key" class="form-input" 
                                   placeholder="sk-..." autocomplete="off">
                            <span class="api-status-indicator" data-api="chatgpt"></span>
                        </div>
                    </div>
                    
                    <div class="api-key-group">
                        <label for="claude-key">Claude API Key:</label>
                        <div class="input-with-status">
                            <input type="password" id="claude-key" class="form-input" 
                                   placeholder="sk-ant-..." autocomplete="off">
                            <span class="api-status-indicator" data-api="claude"></span>
                        </div>
                    </div>
                    
                    <div class="api-key-group">
                        <label for="gemini-key">Gemini API Key:</label>
                        <div class="input-with-status">
                            <input type="password" id="gemini-key" class="form-input" 
                                   placeholder="AIza..." autocomplete="off">
                            <span class="api-status-indicator" data-api="gemini"></span>
                        </div>
                    </div>
                </div>
                
                <div id="file-api-input" class="api-file-input" style="display: none;">
                    <label for="api-file">Upload API Keys File:</label>
                    <input type="file" id="api-file" class="form-input" accept=".txt,.json">
                    <small class="form-help">
                        Format: ChatGPT: sk-...<br>Claude: sk-ant-...<br>Gemini: AIza...
                    </small>
                </div>
                
                <button id="validate-keys" class="btn btn-secondary">Validate API Keys</button>
                <button id="clear-keys" class="btn btn-outline">Clear All Keys</button>
            </div>
        `;
    }
    
    /**
     * Render input section
     * @private
     */
    renderInputSection() {
        this.elements.inputSection.innerHTML = `
            <div class="input-config">
                <div class="model-selection">
                    <label for="ai-model">AI Model:</label>
                    <select id="ai-model" class="form-select">
                        <option value="chatgpt">ChatGPT</option>
                        <option value="claude">Claude</option>
                        <option value="gemini">Gemini</option>
                    </select>
                </div>
                
                <div class="text-input">
                    <label for="input-text">Text to Convert:</label>
                    <textarea id="input-text" class="form-textarea" rows="10" 
                              placeholder="Paste your text here to generate Anki cards..." 
                              maxlength="10000"></textarea>
                    <div class="text-counter">
                        <span id="char-count">0</span> / 10,000 characters
                    </div>
                </div>
                
                <div class="input-actions">
                    <button id="generate-cards" class="btn btn-primary" disabled>
                        <span class="btn-text">Generate Cards</span>
                        <span class="btn-spinner" style="display: none;">⏳</span>
                    </button>
                    <button id="clear-input" class="btn btn-outline">Clear Text</button>
                </div>
            </div>
        `;
    }
    
    /**
     * Render output section
     * @private
     */
    renderOutputSection() {
        this.elements.outputSection.innerHTML = `
            <div class="output-controls">
                <div class="output-actions">
                    <button id="export-cards" class="btn btn-secondary" disabled>Export All</button>
                    <button id="clear-cards" class="btn btn-outline" disabled>Clear Cards</button>
                </div>
                <div class="card-count">
                    <span id="card-count">0 cards generated</span>
                </div>
            </div>
            <div id="cards-container" class="cards-container">
                <div class="empty-state">
                    <h3>No cards generated yet</h3>
                    <p>Enter some text and click "Generate Cards" to get started.</p>
                </div>
            </div>
        `;
    }
    
    /**
     * Create notification container
     * @private
     */
    createNotificationContainer() {
        if (!document.getElementById('notification-container')) {
            const container = document.createElement('div');
            container.id = 'notification-container';
            container.className = 'notification-container';
            document.body.appendChild(container);
        }
    }
    
    /**
     * Set up event listeners
     * @private
     */
    setupEventListeners() {
        // API input method toggle
        document.addEventListener('change', (e) => {
            if (e.target.id === 'api-input-method') {
                this.toggleApiInputMethod(e.target.value);
            }
        });
        
        // API key inputs
        document.addEventListener('input', (e) => {
            if (e.target.matches('[id$="-key"]')) {
                this.handleApiKeyInput(e.target);
            }
            if (e.target.id === 'input-text') {
                this.updateCharacterCount(e.target.value.length);
            }
        });
        
        // File upload
        document.addEventListener('change', (e) => {
            if (e.target.id === 'api-file') {
                this.handleApiFileUpload(e.target.files[0]);
            }
        });
        
        // Button clicks
        document.addEventListener('click', (e) => {
            switch (e.target.id) {
                case 'validate-keys':
                    this.handleValidateKeys();
                    break;
                case 'clear-keys':
                    this.handleClearKeys();
                    break;
                case 'generate-cards':
                    this.handleGenerateCards();
                    break;
                case 'clear-input':
                    this.handleClearInput();
                    break;
                case 'export-cards':
                    this.handleExportCards();
                    break;
                case 'clear-cards':
                    this.handleClearCards();
                    break;
            }
            
            // Handle card-specific actions
            if (e.target.matches('[data-action]')) {
                this.handleCardAction(e.target);
            }
        });
        
        // Model selection
        document.addEventListener('change', (e) => {
            if (e.target.id === 'ai-model') {
                this.updateGenerateButtonState();
            }
        });
    }
    
    /**
     * Toggle between manual and file API key input
     * @param {string} method - Input method ('manual' or 'file')
     */
    toggleApiInputMethod(method) {
        const manualInputs = document.getElementById('manual-api-inputs');
        const fileInput = document.getElementById('file-api-input');
        
        if (method === 'file') {
            manualInputs.style.display = 'none';
            fileInput.style.display = 'block';
        } else {
            manualInputs.style.display = 'block';
            fileInput.style.display = 'none';
        }
        
        // Clear inputs when switching methods
        this.clearApiKeys();
    }
    
    /**
     * Handle API key input changes
     * @param {HTMLInputElement} input - Input element
     */
    handleApiKeyInput(input) {
        const apiType = input.id.replace('-key', '');
        const indicator = document.querySelector(`[data-api="${apiType}"]`);
        
        if (indicator) {
            if (input.value.trim()) {
                indicator.className = 'api-status-indicator pending';
                indicator.textContent = '⏳';
                
                // Trigger validation
                this.eventCallback('validate-single-key', { 
                    service: apiType, 
                    key: input.value.trim() 
                });
            } else {
                indicator.className = 'api-status-indicator';
                indicator.textContent = '';
            }
        }
        
        this.updateGenerateButtonState();
    }
    
    /**
     * Handle API file upload
     * @param {File} file - Uploaded file
     */
    async handleApiFileUpload(file) {
        if (!file) return;
        
        try {
            const text = await file.text();
            const keys = this.parseApiKeysFile(text);
            
            if (keys.size === 0) {
                this.showNotification('No valid API keys found in file', 'error');
                return;
            }
            
            this.eventCallback('api-keys-updated', { keys });
            this.showNotification(`Loaded ${keys.size} API key(s) from file`, 'success');
            
        } catch (error) {
            this.showNotification('Failed to read API keys file', 'error');
        }
    }
    
    /**
     * Parse API keys from file content
     * @param {string} content - File content
     * @returns {Map} Parsed API keys
     */
    parseApiKeysFile(content) {
        const keys = new Map();
        const lines = content.split('\n');
        
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            
            const match = trimmed.match(/^(ChatGPT|Claude|Gemini):\s*(.+)$/i);
            if (match) {
                const [, service, key] = match;
                keys.set(service.toLowerCase(), key.trim());
            }
        }
        
        return keys;
    }
    
    /**
     * Handle validate keys button click
     */
    handleValidateKeys() {
        const keys = this.collectApiKeys();
        if (keys.size === 0) {
            this.showNotification('Please provide at least one API key', 'warning');
            return;
        }
        
        this.eventCallback('api-keys-updated', { keys });
    }
    
    /**
     * Collect API keys from manual inputs
     * @returns {Map} API keys map
     */
    collectApiKeys() {
        const keys = new Map();
        const inputs = ['chatgpt-key', 'claude-key', 'gemini-key'];
        
        inputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input && input.value.trim()) {
                const apiType = inputId.replace('-key', '');
                keys.set(apiType, input.value.trim());
            }
        });
        
        return keys;
    }
    
    /**
     * Handle clear keys button click
     */
    handleClearKeys() {
        this.clearApiKeys();
        this.eventCallback('api-keys-updated', { keys: new Map() });
        this.showNotification('API keys cleared', 'info');
    }
    
    /**
     * Clear all API key inputs
     */
    clearApiKeys() {
        // Clear manual inputs
        const inputs = document.querySelectorAll('[id$="-key"]');
        inputs.forEach(input => {
            input.value = '';
        });
        
        // Clear file input
        const fileInput = document.getElementById('api-file');
        if (fileInput) {
            fileInput.value = '';
        }
        
        // Reset status indicators
        document.querySelectorAll('.api-status-indicator').forEach(indicator => {
            indicator.className = 'api-status-indicator';
            indicator.textContent = '';
        });
        
        this.updateGenerateButtonState();
    }
    
    /**
     * Handle generate cards button click
     */
    handleGenerateCards() {
        const text = document.getElementById('input-text').value.trim();
        const model = document.getElementById('ai-model').value;
        
        this.eventCallback('generate-cards', { text, model });
    }
    
    /**
     * Handle clear input button click
     */
    handleClearInput() {
        const textarea = document.getElementById('input-text');
        textarea.value = '';
        this.updateCharacterCount(0);
        this.updateGenerateButtonState();
    }
    
    /**
     * Handle export cards button click
     */
    handleExportCards() {
        this.eventCallback('export-cards', { format: 'anki' });
    }
    
    /**
     * Handle clear cards button click
     */
    handleClearCards() {
        this.eventCallback('clear-cards', {});
    }
    
    /**
     * Handle card-specific actions (copy, edit, delete)
     * @param {HTMLElement} button - Clicked button
     */
    handleCardAction(button) {
        const action = button.dataset.action;
        const cardId = button.dataset.cardId;
        const format = button.dataset.format;
        
        switch (action) {
            case 'copy':
                this.eventCallback('copy-card', { cardId, format });
                break;
            case 'edit':
                this.enableCardEditing(cardId);
                break;
            case 'delete':
                this.deleteCard(cardId);
                break;
        }
    }
    
    /**
     * Update character count display
     * @param {number} count - Character count
     */
    updateCharacterCount(count) {
        const counter = document.getElementById('char-count');
        if (counter) {
            counter.textContent = count.toLocaleString();
            counter.parentElement.classList.toggle('over-limit', count > 10000);
        }
    }
    
    /**
     * Update generate button state based on inputs
     */
    updateGenerateButtonState() {
        const generateBtn = document.getElementById('generate-cards');
        const textarea = document.getElementById('input-text');
        const modelSelect = document.getElementById('ai-model');
        
        if (!generateBtn || !textarea || !modelSelect) return;
        
        const hasText = textarea.value.trim().length > 0;
        const hasValidLength = textarea.value.length <= 10000;
        const selectedModel = modelSelect.value;
        const hasApiKey = this.hasValidApiKey(selectedModel);
        
        generateBtn.disabled = !hasText || !hasValidLength || !hasApiKey;
    }
    
    /**
     * Check if valid API key exists for model
     * @param {string} model - Model name
     * @returns {boolean} Has valid API key
     */
    hasValidApiKey(model) {
        const indicator = document.querySelector(`[data-api="${model}"]`);
        return indicator && indicator.classList.contains('valid');
    }
    
    /**
     * Update API status indicators
     * @param {Object} validationResults - Validation results from API manager
     */
    updateApiStatus(validationResults) {
        Object.entries(validationResults).forEach(([api, isValid]) => {
            const indicator = document.querySelector(`[data-api="${api}"]`);
            if (indicator) {
                indicator.className = `api-status-indicator ${isValid ? 'valid' : 'invalid'}`;
                indicator.textContent = isValid ? '✅' : '❌';
            }
        });
        
        this.updateGenerateButtonState();
        
        // Update API status in header
        const validCount = Object.values(validationResults).filter(Boolean).length;
        const totalCount = Object.keys(validationResults).length;
        this.elements.apiStatus.textContent = `${validCount}/${totalCount} APIs configured`;
    }
    
    /**
     * Set model selection
     * @param {string} model - Model name
     */
    setModelSelection(model) {
        const select = document.getElementById('ai-model');
        if (select) {
            select.value = model;
            this.updateGenerateButtonState();
        }
    }
    
    /**
     * Set generating state (show/hide loading indicators)
     * @param {boolean} isGenerating - Whether cards are being generated
     */
    setGeneratingState(isGenerating) {
        const generateBtn = document.getElementById('generate-cards');
        const btnText = generateBtn?.querySelector('.btn-text');
        const btnSpinner = generateBtn?.querySelector('.btn-spinner');
        
        if (generateBtn) {
            generateBtn.disabled = isGenerating;
            if (btnText) btnText.style.display = isGenerating ? 'none' : 'inline';
            if (btnSpinner) btnSpinner.style.display = isGenerating ? 'inline' : 'none';
        }
    }
    
    /**
     * Display generated cards (XSS-safe)
     * @param {Array} cards - Array of card objects
     */
    displayCards(cards) {
        const container = document.getElementById('cards-container');
        const cardCount = document.getElementById('card-count');
        const exportBtn = document.getElementById('export-cards');
        const clearBtn = document.getElementById('clear-cards');
        
        if (!container) return;
        
        // Clear container
        container.innerHTML = '';
        
        if (cards.length === 0) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            
            const heading = document.createElement('h3');
            HTMLSanitizer.setTextContent(heading, 'No cards generated');
            
            const message = document.createElement('p');
            HTMLSanitizer.setTextContent(message, 'Try adjusting your input text or try a different AI model.');
            
            emptyState.appendChild(heading);
            emptyState.appendChild(message);
            container.appendChild(emptyState);
        } else {
            // Render each card safely
            cards.forEach(card => {
                const cardElement = this.renderCard(card);
                container.appendChild(cardElement);
            });
        }
        
        // Update UI state
        if (cardCount) {
            HTMLSanitizer.setTextContent(cardCount, `${cards.length} card${cards.length !== 1 ? 's' : ''} generated`);
        }
        
        if (exportBtn) exportBtn.disabled = cards.length === 0;
        if (clearBtn) clearBtn.disabled = cards.length === 0;
    }
    
    /**
     * Render a single card (XSS-safe)
     * @param {Object} card - Card object
     * @returns {HTMLElement} Card element
     */
    renderCard(card) {
        // Create card container
        const cardElement = document.createElement('div');
        cardElement.className = 'card-item';
        cardElement.setAttribute('data-card-id', card.id);
        
        // Create header
        const header = document.createElement('div');
        header.className = 'card-header';
        
        const typeSpan = document.createElement('span');
        typeSpan.className = 'card-type';
        HTMLSanitizer.setTextContent(typeSpan, card.type.toUpperCase());
        
        const idSpan = document.createElement('span');
        idSpan.className = 'card-id';
        HTMLSanitizer.setTextContent(idSpan, `#${card.id.slice(-8)}`);
        
        header.appendChild(typeSpan);
        header.appendChild(idSpan);
        
        // Create content
        const content = document.createElement('div');
        content.className = 'card-content';
        
        if (card.type === 'cloze') {
            const textDiv = document.createElement('div');
            textDiv.className = 'card-text';
            // Use special Anki content sanitization for cloze cards
            textDiv.innerHTML = HTMLSanitizer.sanitizeAnkiContent(card.text);
            content.appendChild(textDiv);
        } else {
            const frontDiv = document.createElement('div');
            frontDiv.className = 'card-front';
            const frontLabel = document.createElement('strong');
            HTMLSanitizer.setTextContent(frontLabel, 'Front: ');
            frontDiv.appendChild(frontLabel);
            HTMLSanitizer.appendSafeText(frontDiv, card.front);
            
            const backDiv = document.createElement('div');
            backDiv.className = 'card-back';
            const backLabel = document.createElement('strong');
            HTMLSanitizer.setTextContent(backLabel, 'Back: ');
            backDiv.appendChild(backLabel);
            HTMLSanitizer.appendSafeText(backDiv, card.back);
            
            content.appendChild(frontDiv);
            content.appendChild(backDiv);
        }
        
        // Create actions
        const actions = document.createElement('div');
        actions.className = 'card-actions';
        
        const copyAnkiBtn = document.createElement('button');
        copyAnkiBtn.className = 'btn btn-small btn-primary';
        copyAnkiBtn.setAttribute('data-action', 'copy');
        copyAnkiBtn.setAttribute('data-card-id', card.id);
        copyAnkiBtn.setAttribute('data-format', 'anki');
        HTMLSanitizer.setTextContent(copyAnkiBtn, 'Copy for Anki');
        
        const copyTextBtn = document.createElement('button');
        copyTextBtn.className = 'btn btn-small btn-secondary';
        copyTextBtn.setAttribute('data-action', 'copy');
        copyTextBtn.setAttribute('data-card-id', card.id);
        copyTextBtn.setAttribute('data-format', 'text');
        HTMLSanitizer.setTextContent(copyTextBtn, 'Copy as Text');
        
        const editBtn = document.createElement('button');
        editBtn.className = 'btn btn-small btn-outline';
        editBtn.setAttribute('data-action', 'edit');
        editBtn.setAttribute('data-card-id', card.id);
        HTMLSanitizer.setTextContent(editBtn, 'Edit');
        
        actions.appendChild(copyAnkiBtn);
        actions.appendChild(copyTextBtn);
        actions.appendChild(editBtn);
        
        // Assemble card
        cardElement.appendChild(header);
        cardElement.appendChild(content);
        cardElement.appendChild(actions);
        
        return cardElement;
    }
    
    /**
     * Clear all cards from display
     */
    clearCards() {
        this.displayCards([]);
    }
    
    /**
     * Show notification to user (XSS-safe)
     * @param {string} message - Notification message
     * @param {string} type - Notification type ('success', 'error', 'warning', 'info')
     */
    showNotification(message, type = 'info') {
        const container = document.getElementById('notification-container');
        if (!container) return;
        
        // Clear existing timeout
        if (this.notificationTimeout) {
            clearTimeout(this.notificationTimeout);
        }
        
        // Create notification element safely
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        
        const messageSpan = document.createElement('span');
        messageSpan.className = 'notification-message';
        HTMLSanitizer.setTextContent(messageSpan, message);
        
        const closeBtn = document.createElement('button');
        closeBtn.className = 'notification-close';
        HTMLSanitizer.setTextContent(closeBtn, '×');
        
        notification.appendChild(messageSpan);
        notification.appendChild(closeBtn);
        
        // Add close functionality
        closeBtn.addEventListener('click', () => {
            notification.remove();
        });
        
        // Add to container
        container.appendChild(notification);
        
        // Auto-remove after 5 seconds
        this.notificationTimeout = setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }
    
    /**
     * Enable editing for a specific card
     * @param {string} cardId - Card ID
     */
    enableCardEditing(cardId) {
        const cardElement = document.querySelector(`[data-card-id="${cardId}"]`);
        if (!cardElement) return;
        
        // Implementation for card editing would go here
        this.showNotification('Card editing feature coming soon', 'info');
    }
    
    /**
     * Delete a specific card
     * @param {string} cardId - Card ID
     */
    deleteCard(cardId) {
        const cardElement = document.querySelector(`[data-card-id="${cardId}"]`);
        if (!cardElement) return;
        
        if (confirm('Are you sure you want to delete this card?')) {
            cardElement.remove();
            this.showNotification('Card deleted', 'info');
            
            // Update card count
            const remainingCards = document.querySelectorAll('.card-item').length;
            const cardCount = document.getElementById('card-count');
            if (cardCount) {
                HTMLSanitizer.setTextContent(cardCount, `${remainingCards} card${remainingCards !== 1 ? 's' : ''} generated`);
            }
        }
    }
}