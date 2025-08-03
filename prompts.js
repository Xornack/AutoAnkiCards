/**
 * PromptManager Class
 * Manages AI prompt templates and incorporates Anki best practices
 */
export class PromptManager {
    constructor() {
        this.basePrompts = {
            system: `You are an expert at creating high-quality Anki flashcards that follow evidence-based learning principles. Your cards should be designed for optimal spaced repetition and long-term retention.`,
            
            guidelines: [
                'Follow the minimum information principle - one concept per card',
                'Make questions clear, specific, and unambiguous',
                'Keep answers concise but complete',
                'Avoid yes/no questions unless absolutely necessary',
                'Use active recall - test understanding, not recognition',
                'Create cloze deletions for facts within context',
                'Ensure questions are self-contained and don\'t rely on external context',
                'Use simple, clear language appropriate for the subject matter',
                'Focus on the most important and testable information',
                'Create cards that will remain accurate over time'
            ],
            
            formats: {
                basic: 'Basic cards: Question[TAB]Answer',
                cloze: 'Cloze cards: The {{c1::term}} means {{c2::definition}}',
                examples: [
                    'Q: What is the capital of France?\tA: Paris',
                    'The {{c1::mitochondria}} is known as the {{c2::powerhouse of the cell}}',
                    'Q: Define photosynthesis\tA: The process by which plants convert sunlight into energy'
                ]
            }
        };
        
        this.contextPrompts = {
            academic: 'Focus on key concepts, definitions, and relationships. Create cards that test deep understanding.',
            language: 'Create vocabulary cards with clear context. Include pronunciation hints if helpful.',
            technical: 'Break down complex processes into step-by-step cards. Define technical terms clearly.',
            historical: 'Focus on key dates, cause-and-effect relationships, and significant figures.',
            scientific: 'Create cards for formulas, processes, and key discoveries. Include visual elements when helpful.',
            general: 'Extract the most important facts and concepts for effective learning.'
        };
    }
    
    /**
     * Build a complete prompt for AI card generation
     * @param {string} inputText - User's input text
     * @param {Object} options - Generation options
     * @returns {string} Complete prompt
     */
    buildPrompt(inputText, options = {}) {
        const {
            context = 'general',
            maxCards = 10,
            cardTypes = ['basic', 'cloze'],
            difficulty = 'auto',
            language = 'en'
        } = options;
        
        const prompt = this.constructPrompt({
            inputText,
            context,
            maxCards,
            cardTypes,
            difficulty,
            language
        });
        
        return prompt;
    }
    
    /**
     * Construct the full prompt
     * @param {Object} params - Prompt parameters
     * @returns {string} Constructed prompt
     * @private
     */
    constructPrompt(params) {
        const {
            inputText,
            context,
            maxCards,
            cardTypes,
            difficulty,
            language
        } = params;
        
        let prompt = this.basePrompts.system + '\n\n';
        
        // Add context-specific instructions
        if (this.contextPrompts[context]) {
            prompt += `Context: ${this.contextPrompts[context]}\n\n`;
        }
        
        // Add guidelines
        prompt += 'Follow these Anki best practices:\n';
        this.basePrompts.guidelines.forEach((guideline, index) => {
            prompt += `${index + 1}. ${guideline}\n`;
        });
        prompt += '\n';
        
        // Add format instructions
        prompt += 'Card Formats:\n';
        if (cardTypes.includes('basic')) {
            prompt += `- ${this.basePrompts.formats.basic}\n`;
        }
        if (cardTypes.includes('cloze')) {
            prompt += `- ${this.basePrompts.formats.cloze}\n`;
        }
        prompt += '\n';
        
        // Add examples
        prompt += 'Examples:\n';
        this.basePrompts.formats.examples.forEach(example => {
            prompt += `${example}\n`;
        });
        prompt += '\n';
        
        // Add specific requirements
        prompt += `Requirements:\n`;
        prompt += `- Generate 1-${maxCards} high-quality cards\n`;
        prompt += `- Focus on the most important information\n`;
        prompt += `- Ensure each card tests a single concept\n`;
        prompt += `- Make questions challenging but fair\n`;
        
        if (difficulty !== 'auto') {
            prompt += `- Target ${difficulty} difficulty level\n`;
        }
        
        if (language !== 'en') {
            prompt += `- Generate cards in ${this.getLanguageName(language)}\n`;
        }
        
        prompt += '\n';
        
        // Add the input text
        prompt += `Text to convert into flashcards:\n"""\n${inputText}\n"""\n\n`;
        
        // Add final instructions
        prompt += 'Generate the flashcards now, following the format exactly:';
        
        return prompt;
    }
    
    /**
     * Get language name from code
     * @param {string} code - Language code
     * @returns {string} Language name
     * @private
     */
    getLanguageName(code) {
        const languages = {
            'en': 'English',
            'es': 'Spanish',
            'fr': 'French',
            'de': 'German',
            'it': 'Italian',
            'pt': 'Portuguese',
            'ru': 'Russian',
            'ja': 'Japanese',
            'ko': 'Korean',
            'zh': 'Chinese'
        };
        
        return languages[code] || 'English';
    }
    
    /**
     * Analyze input text to suggest optimal prompt settings
     * @param {string} inputText - Text to analyze
     * @returns {Object} Suggested settings
     */
    analyzeText(inputText) {
        const analysis = {
            wordCount: this.countWords(inputText),
            complexity: this.assessComplexity(inputText),
            suggestedContext: this.detectContext(inputText),
            suggestedCardTypes: this.suggestCardTypes(inputText),
            estimatedCards: this.estimateCardCount(inputText)
        };
        
        return analysis;
    }
    
    /**
     * Count words in text
     * @param {string} text - Text to analyze
     * @returns {number} Word count
     * @private
     */
    countWords(text) {
        return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    }
    
    /**
     * Assess text complexity
     * @param {string} text - Text to analyze
     * @returns {string} Complexity level
     * @private
     */
    assessComplexity(text) {
        const avgWordLength = text.replace(/\s+/g, '').length / this.countWords(text);
        const sentenceCount = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
        const avgSentenceLength = this.countWords(text) / sentenceCount;
        
        // Simple complexity scoring
        let score = 0;
        
        if (avgWordLength > 6) score += 1;
        if (avgWordLength > 8) score += 1;
        if (avgSentenceLength > 20) score += 1;
        if (avgSentenceLength > 30) score += 1;
        
        // Check for technical terms
        const technicalPatterns = [
            /\b[A-Z]{2,}\b/g, // Acronyms
            /\b\w+tion\b/g, // -tion words
            /\b\w+ism\b/g, // -ism words
            /\d+\.\d+/g, // Decimal numbers
            /\b\w{12,}\b/g // Very long words
        ];
        
        technicalPatterns.forEach(pattern => {
            const matches = text.match(pattern);
            if (matches && matches.length > 2) score += 1;
        });
        
        if (score <= 2) return 'easy';
        if (score <= 4) return 'medium';
        return 'hard';
    }
    
    /**
     * Detect context/subject matter
     * @param {string} text - Text to analyze
     * @returns {string} Detected context
     * @private
     */
    detectContext(text) {
        const lowerText = text.toLowerCase();
        
        // Academic keywords
        const academicWords = ['theory', 'hypothesis', 'research', 'study', 'analysis', 'concept', 'principle'];
        const academicCount = academicWords.filter(word => lowerText.includes(word)).length;
        
        // Technical keywords
        const technicalWords = ['algorithm', 'function', 'process', 'system', 'method', 'procedure', 'protocol'];
        const technicalCount = technicalWords.filter(word => lowerText.includes(word)).length;
        
        // Scientific keywords
        const scientificWords = ['molecule', 'cell', 'DNA', 'reaction', 'element', 'compound', 'organism'];
        const scientificCount = scientificWords.filter(word => lowerText.includes(word)).length;
        
        // Historical keywords
        const historicalWords = ['century', 'war', 'empire', 'revolution', 'dynasty', 'treaty', 'battle'];
        const historicalCount = historicalWords.filter(word => lowerText.includes(word)).length;
        
        // Language learning keywords
        const languageWords = ['pronunciation', 'grammar', 'vocabulary', 'conjugation', 'syntax'];
        const languageCount = languageWords.filter(word => lowerText.includes(word)).length;
        
        // Determine dominant context
        const scores = {
            scientific: scientificCount,
            technical: technicalCount,
            historical: historicalCount,
            language: languageCount,
            academic: academicCount
        };
        
        const maxScore = Math.max(...Object.values(scores));
        const detectedContext = Object.keys(scores).find(key => scores[key] === maxScore);
        
        return maxScore > 0 ? detectedContext : 'general';
    }
    
    /**
     * Suggest appropriate card types
     * @param {string} text - Text to analyze
     * @returns {Array} Suggested card types
     * @private
     */
    suggestCardTypes(text) {
        const cardTypes = ['basic'];
        
        // Check for cloze-appropriate content
        if (this.hasClozeContent(text)) {
            cardTypes.push('cloze');
        }
        
        return cardTypes;
    }
    
    /**
     * Check if text is appropriate for cloze cards
     * @param {string} text - Text to check
     * @returns {boolean} Has cloze content
     * @private
     */
    hasClozeContent(text) {
        // Look for definition patterns
        const definitionPatterns = [
            /\b\w+\s+is\s+/g,
            /\b\w+\s+are\s+/g,
            /\b\w+\s+means\s+/g,
            /\b\w+\s+refers\s+to\s+/g
        ];
        
        return definitionPatterns.some(pattern => pattern.test(text));
    }
    
    /**
     * Estimate number of cards that can be generated
     * @param {string} text - Text to analyze
     * @returns {number} Estimated card count
     * @private
     */
    estimateCardCount(text) {
        const wordCount = this.countWords(text);
        const sentenceCount = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
        
        // Rough estimation: 1 card per 20-50 words or 2-3 sentences
        const byWords = Math.ceil(wordCount / 35);
        const bySentences = Math.ceil(sentenceCount / 2.5);
        
        return Math.min(Math.max(byWords, bySentences), 15); // Cap at 15 cards
    }
    
    /**
     * Create a prompt for reviewing/improving existing cards
     * @param {Array} cards - Existing cards
     * @returns {string} Review prompt
     */
    createReviewPrompt(cards) {
        const prompt = `${this.basePrompts.system}\n\n` +
            `Please review and improve these Anki cards. Check for:\n` +
            `- Clarity and specificity of questions\n` +
            `- Completeness and accuracy of answers\n` +
            `- Adherence to the minimum information principle\n` +
            `- Appropriate difficulty level\n\n` +
            `Current cards:\n` +
            cards.map(card => {
                if (card.type === 'cloze') {
                    return card.text;
                } else {
                    return `Q: ${card.front}\nA: ${card.back}`;
                }
            }).join('\n\n') +
            `\n\nProvide improved versions following the same format.`;
        
        return prompt;
    }
    
    /**
     * Create a prompt for generating more cards from the same source
     * @param {string} originalText - Original source text
     * @param {Array} existingCards - Already generated cards
     * @returns {string} Additional cards prompt
     */
    createAdditionalCardsPrompt(originalText, existingCards) {
        const prompt = `${this.basePrompts.system}\n\n` +
            `Generate additional high-quality Anki cards from this text. ` +
            `Avoid duplicating concepts already covered in existing cards.\n\n` +
            `Existing cards (do not duplicate):\n` +
            existingCards.map(card => {
                if (card.type === 'cloze') {
                    return `- ${card.text}`;
                } else {
                    return `- Q: ${card.front}\n  A: ${card.back}`;
                }
            }).join('\n') +
            `\n\nSource text:\n"""\n${originalText}\n"""\n\n` +
            `Generate 3-5 additional cards focusing on different aspects or details.`;
        
        return prompt;
    }
    
    /**
     * Get prompt template for specific use case
     * @param {string} useCase - Use case identifier
     * @returns {string} Prompt template
     */
    getTemplate(useCase) {
        const templates = {
            definition: 'Create cards that test understanding of key terms and definitions.',
            process: 'Break down the process into step-by-step cards.',
            comparison: 'Create cards that highlight similarities and differences.',
            cause_effect: 'Focus on cause-and-effect relationships.',
            timeline: 'Create cards for chronological events and sequences.',
            formula: 'Generate cards for formulas, equations, and calculations.'
        };
        
        return templates[useCase] || templates.definition;
    }
    
    /**
     * Validate prompt parameters
     * @param {Object} params - Parameters to validate
     * @returns {Object} Validation result
     */
    validateParameters(params) {
        const errors = [];
        
        if (!params.inputText || params.inputText.trim().length < 10) {
            errors.push('Input text must be at least 10 characters long');
        }
        
        if (params.maxCards && (params.maxCards < 1 || params.maxCards > 20)) {
            errors.push('Maximum cards must be between 1 and 20');
        }
        
        if (params.cardTypes && !Array.isArray(params.cardTypes)) {
            errors.push('Card types must be an array');
        }
        
        return {
            valid: errors.length === 0,
            errors
        };
    }
}