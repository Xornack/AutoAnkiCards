/**
 * AnkiFormatter Class
 * Handles parsing AI responses and formatting cards for Anki
 * Supports basic, cloze, and reverse card types
 */
export class AnkiFormatter {
    constructor() {
        this.cardTypes = {
            BASIC: 'basic',
            CLOZE: 'cloze',
            REVERSE: 'reverse'
        };
        
        this.patterns = {
            // Pattern for basic cards: Question[TAB]Answer
            basic: /^(.+?)\t(.+)$/gm,
            // Pattern for cloze cards: Text with {{c1::content}}
            cloze: /{{c\d+::[^}]+}}/g,
            // Pattern for identifying reverse cards
            reverse: /(?:Definition|Meaning|Translation):/i
        };
        
        this.validation = {
            minQuestionLength: 3,
            minAnswerLength: 1,
            maxQuestionLength: 500,
            maxAnswerLength: 1000,
            maxClozeLength: 800
        };
    }
    
    /**
     * Parse AI response and extract cards
     * @param {string} response - Raw AI response
     * @returns {Array} Array of parsed card objects
     */
    parseResponse(response) {
        if (!response || typeof response !== 'string') {
            throw new Error('Invalid response format');
        }
        
        const cards = [];
        const cleanResponse = this.cleanResponse(response);
        
        // Try to parse different card formats
        const basicCards = this.parseBasicCards(cleanResponse);
        const clozeCards = this.parseClozeCards(cleanResponse);
        
        cards.push(...basicCards);
        cards.push(...clozeCards);
        
        // Validate and clean cards
        const validCards = cards
            .filter(card => this.validateCard(card))
            .map(card => this.enhanceCard(card));
        
        if (validCards.length === 0) {
            throw new Error('No valid cards found in response');
        }
        
        return validCards;
    }
    
    /**
     * Clean AI response text
     * @param {string} response - Raw response
     * @returns {string} Cleaned response
     * @private
     */
    cleanResponse(response) {
        return response
            .trim()
            // Remove markdown formatting
            .replace(/\*\*(.*?)\*\*/g, '$1')
            .replace(/\*(.*?)\*/g, '$1')
            .replace(/`(.*?)`/g, '$1')
            // Remove numbered lists if not part of content
            .replace(/^\d+\.\s+/gm, '')
            // Remove extra whitespace
            .replace(/\n\s*\n/g, '\n')
            .replace(/\s+/g, ' ')
            .trim();
    }
    
    /**
     * Parse basic Q&A cards
     * @param {string} text - Text to parse
     * @returns {Array} Array of basic cards
     * @private
     */
    parseBasicCards(text) {
        const cards = [];
        const lines = text.split('\n');
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            
            // Check for tab-separated format
            const tabMatch = line.match(/^(.+?)\t(.+)$/);
            if (tabMatch) {
                cards.push({
                    type: this.cardTypes.BASIC,
                    front: tabMatch[1].trim(),
                    back: tabMatch[2].trim(),
                    raw: line
                });
                continue;
            }
            
            // Check for Q: A: format
            const qaMatch = line.match(/^(?:Q:|Question:)\s*(.+?)\s*(?:A:|Answer:)\s*(.+)$/i);
            if (qaMatch) {
                cards.push({
                    type: this.cardTypes.BASIC,
                    front: qaMatch[1].trim(),
                    back: qaMatch[2].trim(),
                    raw: line
                });
                continue;
            }
            
            // Check for multi-line Q&A
            if (line.match(/^(?:Q:|Question:)/i)) {
                const question = line.replace(/^(?:Q:|Question:)\s*/i, '').trim();
                let answer = '';
                
                // Look for answer in next lines
                for (let j = i + 1; j < lines.length; j++) {
                    const nextLine = lines[j].trim();
                    if (nextLine.match(/^(?:A:|Answer:)/i)) {
                        answer = nextLine.replace(/^(?:A:|Answer:)\s*/i, '').trim();
                        i = j; // Skip processed lines
                        break;
                    }
                }
                
                if (question && answer) {
                    cards.push({
                        type: this.cardTypes.BASIC,
                        front: question,
                        back: answer,
                        raw: `${line} ${answer}`
                    });
                }
            }
        }
        
        return cards;
    }
    
    /**
     * Parse cloze deletion cards
     * @param {string} text - Text to parse
     * @returns {Array} Array of cloze cards
     * @private
     */
    parseClozeCards(text) {
        const cards = [];
        const lines = text.split('\n');
        
        for (const line of lines) {
            const trimmedLine = line.trim();
            if (!trimmedLine) continue;
            
            // Check if line contains cloze deletions
            if (this.patterns.cloze.test(trimmedLine)) {
                cards.push({
                    type: this.cardTypes.CLOZE,
                    text: trimmedLine,
                    clozeCount: this.countClozes(trimmedLine),
                    raw: line
                });
            }
        }
        
        return cards;
    }
    
    /**
     * Count cloze deletions in text
     * @param {string} text - Text with cloze deletions
     * @returns {number} Number of cloze deletions
     * @private
     */
    countClozes(text) {
        const matches = text.match(/{{c\d+::/g);
        return matches ? matches.length : 0;
    }
    
    /**
     * Validate card object
     * @param {Object} card - Card to validate
     * @returns {boolean} Is valid
     * @private
     */
    validateCard(card) {
        if (!card || !card.type) {
            return false;
        }
        
        const { validation } = this;
        
        switch (card.type) {
            case this.cardTypes.BASIC:
                return (
                    card.front && 
                    card.back &&
                    card.front.length >= validation.minQuestionLength &&
                    card.front.length <= validation.maxQuestionLength &&
                    card.back.length >= validation.minAnswerLength &&
                    card.back.length <= validation.maxAnswerLength &&
                    card.front.trim() !== card.back.trim() // Avoid duplicate content
                );
                
            case this.cardTypes.CLOZE:
                return (
                    card.text &&
                    card.text.length <= validation.maxClozeLength &&
                    card.clozeCount > 0 &&
                    card.clozeCount <= 5 // Reasonable limit
                );
                
            case this.cardTypes.REVERSE:
                return (
                    card.front && 
                    card.back &&
                    card.front.length >= validation.minQuestionLength &&
                    card.back.length >= validation.minAnswerLength
                );
                
            default:
                return false;
        }
    }
    
    /**
     * Enhance card with additional metadata
     * @param {Object} card - Card to enhance
     * @returns {Object} Enhanced card
     * @private
     */
    enhanceCard(card) {
        const enhanced = {
            ...card,
            id: this.generateCardId(),
            timestamp: Date.now(),
            tags: this.generateTags(card),
            difficulty: this.estimateDifficulty(card)
        };
        
        // Clean content
        if (enhanced.front) {
            enhanced.front = this.cleanCardContent(enhanced.front);
        }
        if (enhanced.back) {
            enhanced.back = this.cleanCardContent(enhanced.back);
        }
        if (enhanced.text) {
            enhanced.text = this.cleanCardContent(enhanced.text);
        }
        
        return enhanced;
    }
    
    /**
     * Generate unique card ID
     * @returns {string} Card ID
     * @private
     */
    generateCardId() {
        return `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    /**
     * Generate tags for card based on content
     * @param {Object} card - Card object
     * @returns {Array} Array of tags
     * @private
     */
    generateTags(card) {
        const tags = [];
        
        // Add type tag
        tags.push(`type:${card.type}`);
        
        // Add difficulty tag
        const difficulty = this.estimateDifficulty(card);
        if (difficulty) {
            tags.push(`difficulty:${difficulty}`);
        }
        
        // Add content-based tags
        const content = card.front || card.back || card.text || '';
        
        // Check for mathematical content
        if (/[\d+\-*/=<>]/.test(content)) {
            tags.push('math');
        }
        
        // Check for dates
        if (/\b\d{4}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(content)) {
            tags.push('dates');
        }
        
        // Check for definitions
        if (/\b(?:define|definition|meaning|means)\b/i.test(content)) {
            tags.push('definition');
        }
        
        return tags;
    }
    
    /**
     * Estimate card difficulty
     * @param {Object} card - Card object
     * @returns {string} Difficulty level
     * @private
     */
    estimateDifficulty(card) {
        const content = card.front || card.back || card.text || '';
        const length = content.length;
        const complexity = this.calculateComplexity(content);
        
        if (length < 50 && complexity < 3) {
            return 'easy';
        } else if (length < 150 && complexity < 6) {
            return 'medium';
        } else {
            return 'hard';
        }
    }
    
    /**
     * Calculate content complexity
     * @param {string} content - Content to analyze
     * @returns {number} Complexity score
     * @private
     */
    calculateComplexity(content) {
        let score = 0;
        
        // Count complex words (>7 characters)
        const complexWords = content.match(/\b\w{8,}\b/g);
        score += complexWords ? complexWords.length : 0;
        
        // Count special characters
        score += (content.match(/[^\w\s]/g) || []).length * 0.5;
        
        // Count numbers
        score += (content.match(/\d+/g) || []).length * 0.3;
        
        return score;
    }
    
    /**
     * Clean card content
     * @param {string} content - Content to clean
     * @returns {string} Cleaned content
     * @private
     */
    cleanCardContent(content) {
        return content
            .trim()
            // Fix spacing
            .replace(/\s+/g, ' ')
            // Remove trailing punctuation on questions if needed
            .replace(/([?!])\s*$/, '$1')
            // Ensure proper sentence ending
            .replace(/([^.!?])$/, '$1.');
    }
    
    /**
     * Format card for clipboard
     * @param {Object} card - Card object
     * @param {string} format - Format type ('anki' or 'text')
     * @returns {string} Formatted card
     */
    formatForClipboard(card, format = 'anki') {
        if (format === 'anki') {
            return this.formatForAnki(card);
        } else {
            return this.formatForText(card);
        }
    }
    
    /**
     * Format card for Anki import
     * @param {Object} card - Card object
     * @returns {string} Anki-formatted card
     * @private
     */
    formatForAnki(card) {
        switch (card.type) {
            case this.cardTypes.BASIC:
                return `${card.front}\t${card.back}`;
                
            case this.cardTypes.CLOZE:
                return card.text;
                
            case this.cardTypes.REVERSE:
                // Create two cards for reverse
                return `${card.front}\t${card.back}\n${card.back}\t${card.front}`;
                
            default:
                return `${card.front || ''}\t${card.back || ''}`;
        }
    }
    
    /**
     * Format card for readable text
     * @param {Object} card - Card object
     * @returns {string} Text-formatted card
     * @private
     */
    formatForText(card) {
        switch (card.type) {
            case this.cardTypes.BASIC:
                return `Q: ${card.front}\nA: ${card.back}`;
                
            case this.cardTypes.CLOZE:
                return `Cloze: ${card.text}`;
                
            case this.cardTypes.REVERSE:
                return `Q: ${card.front}\nA: ${card.back}\n(Reverse card)`;
                
            default:
                return `${card.front || ''} | ${card.back || ''}`;
        }
    }
    
    /**
     * Export multiple cards
     * @param {Array} cards - Array of card objects
     * @param {string} format - Export format
     * @returns {string} Exported cards
     */
    exportCards(cards, format = 'anki') {
        if (!Array.isArray(cards) || cards.length === 0) {
            throw new Error('No cards to export');
        }
        
        const formattedCards = cards.map(card => this.formatForClipboard(card, format));
        
        if (format === 'anki') {
            return formattedCards.join('\n');
        } else {
            return formattedCards.join('\n\n---\n\n');
        }
    }
    
    /**
     * Import cards from text
     * @param {string} text - Text to import
     * @returns {Array} Array of imported cards
     */
    importCards(text) {
        if (!text || typeof text !== 'string') {
            throw new Error('Invalid import text');
        }
        
        return this.parseResponse(text);
    }
    
    /**
     * Validate card format before import
     * @param {string} text - Text to validate
     * @returns {Object} Validation result
     */
    validateImportFormat(text) {
        try {
            const cards = this.parseResponse(text);
            return {
                valid: true,
                cardCount: cards.length,
                errors: []
            };
        } catch (error) {
            return {
                valid: false,
                cardCount: 0,
                errors: [error.message]
            };
        }
    }
    
    /**
     * Get card statistics
     * @param {Array} cards - Array of cards
     * @returns {Object} Statistics
     */
    getCardStats(cards) {
        const stats = {
            total: cards.length,
            byType: {},
            byDifficulty: {},
            averageLength: 0,
            totalCharacters: 0
        };
        
        let totalChars = 0;
        
        cards.forEach(card => {
            // Count by type
            stats.byType[card.type] = (stats.byType[card.type] || 0) + 1;
            
            // Count by difficulty
            if (card.difficulty) {
                stats.byDifficulty[card.difficulty] = (stats.byDifficulty[card.difficulty] || 0) + 1;
            }
            
            // Calculate total characters
            const content = card.front || card.back || card.text || '';
            totalChars += content.length;
        });
        
        stats.totalCharacters = totalChars;
        stats.averageLength = cards.length > 0 ? Math.round(totalChars / cards.length) : 0;
        
        return stats;
    }
}