/**
 * HTMLSanitizer - Client-side HTML sanitization utility
 * Prevents XSS attacks by safely handling user-generated content
 */
export class HTMLSanitizer {
    /**
     * Sanitize text content by escaping HTML entities
     * @param {string} text - Text to sanitize
     * @returns {string} Sanitized text
     */
    static escapeHtml(text) {
        if (typeof text !== 'string') {
            return '';
        }
        
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    /**
     * Safely set text content (no HTML interpretation)
     * @param {HTMLElement} element - Target element
     * @param {string} text - Text content to set
     */
    static setTextContent(element, text) {
        if (!element || typeof text !== 'string') {
            return;
        }
        element.textContent = text;
    }
    
    /**
     * Safely set HTML content with sanitization
     * Only allows safe HTML tags and attributes
     * @param {HTMLElement} element - Target element
     * @param {string} html - HTML content to sanitize and set
     */
    static setSafeHtml(element, html) {
        if (!element || typeof html !== 'string') {
            return;
        }
        
        // For now, escape all HTML for maximum security
        // In the future, could implement a whitelist-based sanitizer
        element.innerHTML = this.escapeHtml(html);
    }
    
    /**
     * Sanitize Anki card content specifically
     * Allows certain Anki-specific formatting but escapes dangerous content
     * @param {string} content - Card content to sanitize
     * @returns {string} Sanitized content
     */
    static sanitizeAnkiContent(content) {
        if (typeof content !== 'string') {
            return '';
        }
        
        // First escape all HTML
        let sanitized = this.escapeHtml(content);
        
        // Then safely restore Anki cloze deletions
        // Pattern: {{c1::text}} or {{c2::text::hint}}
        sanitized = sanitized.replace(
            /\{\{c(\d+)::([^}]+?)(?:::([^}]+?))?\}\}/g,
            (match, num, text, hint) => {
                // Text is already escaped from the first step, so don't double-escape
                const escapedHint = hint ? `::${hint}` : '';
                return `{{c${num}::${text}${escapedHint}}}`;
            }
        );
        
        return sanitized;
    }
    
    /**
     * Validate that content doesn't contain dangerous patterns
     * @param {string} content - Content to validate
     * @returns {boolean} True if content appears safe
     */
    static isContentSafe(content) {
        if (typeof content !== 'string') {
            return false;
        }
        
        // Check for dangerous patterns
        const dangerousPatterns = [
            /<script[^>]*>/i,
            /javascript:/i,
            /on\w+\s*=/i,  // onload, onclick, etc.
            /<iframe[^>]*>/i,
            /<object[^>]*>/i,
            /<embed[^>]*>/i,
            /<form[^>]*>/i,
            /data:text\/html/i,
            /vbscript:/i
        ];
        
        return !dangerousPatterns.some(pattern => pattern.test(content));
    }
    
    /**
     * Create a safe text node
     * @param {string} text - Text content
     * @returns {Text} Text node
     */
    static createTextNode(text) {
        return document.createTextNode(text || '');
    }
    
    /**
     * Safely append text to an element
     * @param {HTMLElement} parent - Parent element
     * @param {string} text - Text to append
     */
    static appendSafeText(parent, text) {
        if (!parent || typeof text !== 'string') {
            return;
        }
        parent.appendChild(this.createTextNode(text));
    }
}