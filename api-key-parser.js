/**
 * ApiKeyParser Class
 * Handles parsing and managing API keys from uploaded files
 * Follows the specification from implementation-tasks.md step 2.2
 */
export class ApiKeyParser {
    constructor() {
        this.keys = new Map();
    }
    
    /**
     * Parse API key file content
     * Supports format: "ServiceName: api-key"
     * @param {string} fileContent - Raw file content
     * @returns {Map} Map of service names to API keys
     */
    parseApiKeyFile(fileContent) {
        const keys = new Map();
        
        if (!fileContent || typeof fileContent !== 'string') {
            return keys;
        }
        
        const lines = fileContent.split('\n');
        
        lines.forEach(line => {
            // Skip empty lines and comments
            const trimmedLine = line.trim();
            if (!trimmedLine || trimmedLine.startsWith('#') || trimmedLine.startsWith('//')) {
                return;
            }
            
            // Split on first colon to handle keys that might contain colons
            const colonIndex = trimmedLine.indexOf(':');
            if (colonIndex === -1) {
                return; // Skip lines without colon
            }
            
            const service = trimmedLine.substring(0, colonIndex).trim();
            const key = trimmedLine.substring(colonIndex + 1).trim();
            
            // Skip if either service or key is empty
            if (!service || !key) {
                return;
            }
            
            // Normalize service name to lowercase
            const normalizedService = service.toLowerCase();
            keys.set(normalizedService, key);
        });
        
        return keys;
    }
    
    /**
     * Set up file input handling
     * @param {string} inputId - ID of the file input element
     * @param {Function} onKeysLoaded - Callback when keys are loaded
     */
    setupFileInput(inputId, onKeysLoaded) {
        const fileInput = document.getElementById(inputId);
        if (!fileInput) {
            console.error(`File input element with id "${inputId}" not found`);
            return;
        }
        
        fileInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (!file) {
                return; // No file selected
            }
            
            // Validate file format
            if (!this.validateFileFormat(file)) {
                console.error('Invalid file format. Please select a .txt file.');
                return;
            }
            
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const content = e.target.result;
                    const parsedKeys = this.parseApiKeyFile(content);
                    this.keys = parsedKeys; // Store in memory
                    onKeysLoaded(parsedKeys);
                } catch (error) {
                    console.error('Error parsing API key file:', error);
                }
            };
            
            reader.onerror = (e) => {
                console.error('Error reading API key file:', e.target.error);
            };
            
            reader.readAsText(file);
        });
    }
    
    /**
     * Validate file format
     * @param {File} file - File object to validate
     * @returns {boolean} True if file is valid
     */
    validateFileFormat(file) {
        // Check MIME type first
        if (file.type && file.type === 'text/plain') {
            return true;
        }
        
        // Fallback to file extension
        const fileName = file.name.toLowerCase();
        return fileName.endsWith('.txt');
    }
    
    /**
     * Clear keys from memory
     */
    clearKeys() {
        this.keys.clear();
    }
    
    /**
     * Get stored keys
     * @returns {Map} Current keys map
     */
    getKeys() {
        return new Map(this.keys);
    }
}