/**
 * StorageManager Class
 * Handles all client-side storage operations for application data
 */
export class StorageManager {
    constructor() {
        this.prefix = 'anki_card_gen_';
        this.retentionDays = 30; // Data retention period
        
        // Run cleanup on initialization (only if needed)
        if (this.shouldRunCleanup()) {
            this.runDataCleanup();
        }
    }
    
    /**
     * Store data in localStorage
     * @param {string} key - Storage key
     * @param {any} value - Value to store
     * @returns {boolean} Success status
     */
    setItem(key, value) {
        try {
            const fullKey = this.prefix + key;
            const serializedValue = JSON.stringify(value);
            localStorage.setItem(fullKey, serializedValue);
            return true;
        } catch (error) {
            console.error('Failed to save to localStorage:', error);
            return false;
        }
    }
    
    /**
     * Retrieve data from localStorage
     * @param {string} key - Storage key
     * @param {any} defaultValue - Default value if not found
     * @returns {any} Retrieved value
     */
    getItem(key, defaultValue = null) {
        try {
            const fullKey = this.prefix + key;
            const value = localStorage.getItem(fullKey);
            
            if (value === null) {
                return defaultValue;
            }
            
            return JSON.parse(value);
        } catch (error) {
            console.error('Failed to retrieve from localStorage:', error);
            return defaultValue;
        }
    }
    
    /**
     * Remove item from localStorage
     * @param {string} key - Storage key
     * @returns {boolean} Success status
     */
    removeItem(key) {
        try {
            const fullKey = this.prefix + key;
            localStorage.removeItem(fullKey);
            return true;
        } catch (error) {
            console.error('Failed to remove from localStorage:', error);
            return false;
        }
    }
    
    /**
     * Store data in sessionStorage (temporary, session-only)
     * @param {string} key - Storage key
     * @param {any} value - Value to store
     * @returns {boolean} Success status
     */
    setSessionItem(key, value) {
        try {
            const fullKey = this.prefix + key;
            sessionStorage.setItem(fullKey, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Failed to save to sessionStorage:', error);
            return false;
        }
    }
    
    /**
     * Retrieve data from sessionStorage
     * @param {string} key - Storage key
     * @param {any} defaultValue - Default value if not found
     * @returns {any} Retrieved value
     */
    getSessionItem(key, defaultValue = null) {
        try {
            const fullKey = this.prefix + key;
            const value = sessionStorage.getItem(fullKey);
            return value ? JSON.parse(value) : defaultValue;
        } catch (error) {
            console.error('Failed to retrieve from sessionStorage:', error);
            return defaultValue;
        }
    }
    
    /**
     * Remove item from sessionStorage
     * @param {string} key - Storage key
     * @returns {boolean} Success status
     */
    removeSessionItem(key) {
        try {
            const fullKey = this.prefix + key;
            sessionStorage.removeItem(fullKey);
            return true;
        } catch (error) {
            console.error('Failed to remove from sessionStorage:', error);
            return false;
        }
    }
    
    /**
     * Save user preferences
     * @param {Object} preferences - User preferences object
     * @returns {boolean} Success status
     */
    savePreferences(preferences) {
        const currentPrefs = this.getPreferences();
        const updatedPrefs = { ...currentPrefs, ...preferences };
        return this.setItem('preferences', updatedPrefs);
    }
    
    /**
     * Get user preferences
     * @returns {Object} User preferences
     */
    getPreferences() {
        return this.getItem('preferences', {
            defaultModel: 'chatgpt',
            theme: 'light',
            autoSave: true,
            maxCards: 20,
            notificationsEnabled: true,
            language: 'en'
        });
    }
    
    /**
     * Save application state (non-sensitive)
     * @param {Object} state - Application state
     * @returns {boolean} Success status
     */
    saveAppState(state) {
        return this.setSessionItem('app_state', state);
    }
    
    /**
     * Get application state
     * @returns {Object|null} Application state
     */
    getAppState() {
        return this.getSessionItem('app_state');
    }
    
    /**
     * Save generated cards to localStorage (for recovery)
     * @param {Array} cards - Array of card objects
     * @returns {boolean} Success status
     */
    saveCards(cards) {
        // Only save non-sensitive card data
        const cardData = cards.map(card => ({
            id: card.id,
            type: card.type,
            front: card.front,
            back: card.back,
            text: card.text,
            timestamp: card.timestamp || Date.now()
        }));
        
        return this.setItem('saved_cards', cardData);
    }
    
    /**
     * Get saved cards
     * @returns {Array} Array of saved cards
     */
    getSavedCards() {
        return this.getItem('saved_cards', []);
    }
    
    /**
     * Clear saved cards
     * @returns {boolean} Success status
     */
    clearSavedCards() {
        return this.removeItem('saved_cards');
    }
    
    /**
     * Save usage statistics (anonymous)
     * @param {Object} stats - Usage statistics
     * @returns {boolean} Success status
     */
    saveUsageStats(stats) {
        const currentStats = this.getUsageStats();
        const updatedStats = {
            ...currentStats,
            ...stats,
            lastUpdated: Date.now()
        };
        return this.setItem('usage_stats', updatedStats);
    }
    
    /**
     * Get usage statistics
     * @returns {Object} Usage statistics
     */
    getUsageStats() {
        return this.getItem('usage_stats', {
            cardsGenerated: 0,
            sessionsCount: 0,
            totalTextProcessed: 0,
            favoriteModel: null,
            lastUsed: null,
            firstUsed: Date.now()
        });
    }
    
    /**
     * Clear all application data
     * @param {boolean} includePreferences - Whether to clear preferences too
     * @returns {boolean} Success status
     */
    clearAllData(includePreferences = false) {
        try {
            const keys = [];
            
            // Get all localStorage keys with our prefix
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(this.prefix)) {
                    keys.push(key);
                }
            }
            
            // Remove items selectively
            keys.forEach(key => {
                const shortKey = key.replace(this.prefix, '');
                if (includePreferences || shortKey !== 'preferences') {
                    localStorage.removeItem(key);
                }
            });
            
            // Clear sessionStorage
            const sessionKeys = [];
            for (let i = 0; i < sessionStorage.length; i++) {
                const key = sessionStorage.key(i);
                if (key && key.startsWith(this.prefix)) {
                    sessionKeys.push(key);
                }
            }
            
            sessionKeys.forEach(key => {
                sessionStorage.removeItem(key);
            });
            
            return true;
        } catch (error) {
            console.error('Failed to clear application data:', error);
            return false;
        }
    }
    
    /**
     * Get storage usage information
     * @returns {Object} Storage usage stats
     */
    getStorageInfo() {
        let localStorageUsed = 0;
        let sessionStorageUsed = 0;
        let itemCount = 0;
        
        try {
            // Calculate localStorage usage
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(this.prefix)) {
                    const value = localStorage.getItem(key);
                    localStorageUsed += key.length + (value ? value.length : 0);
                    itemCount++;
                }
            }
            
            // Calculate sessionStorage usage
            for (let i = 0; i < sessionStorage.length; i++) {
                const key = sessionStorage.key(i);
                if (key && key.startsWith(this.prefix)) {
                    const value = sessionStorage.getItem(key);
                    sessionStorageUsed += key.length + (value ? value.length : 0);
                }
            }
        } catch (error) {
            console.error('Failed to calculate storage usage:', error);
        }
        
        return {
            localStorageUsed,
            sessionStorageUsed,
            totalUsed: localStorageUsed + sessionStorageUsed,
            itemCount,
            localStorageAvailable: this.isStorageAvailable('localStorage'),
            sessionStorageAvailable: this.isStorageAvailable('sessionStorage')
        };
    }
    
    /**
     * Check if storage type is available
     * @param {string} type - Storage type ('localStorage' or 'sessionStorage')
     * @returns {boolean} Is available
     * @private
     */
    isStorageAvailable(type) {
        try {
            const storage = window[type];
            const testKey = '__storage_test__';
            storage.setItem(testKey, 'test');
            storage.removeItem(testKey);
            return true;
        } catch (error) {
            return false;
        }
    }
    
    /**
     * Export all data for backup
     * @returns {Object} Exported data
     */
    exportData() {
        const data = {
            timestamp: new Date().toISOString(),
            preferences: this.getPreferences(),
            savedCards: this.getSavedCards(),
            usageStats: this.getUsageStats()
        };
        
        return data;
    }
    
    /**
     * Import data from backup
     * @param {Object} data - Data to import
     * @returns {boolean} Success status
     */
    importData(data) {
        try {
            if (data.preferences) {
                this.savePreferences(data.preferences);
            }
            
            if (data.savedCards && Array.isArray(data.savedCards)) {
                this.saveCards(data.savedCards);
            }
            
            if (data.usageStats) {
                this.saveUsageStats(data.usageStats);
            }
            
            return true;
        } catch (error) {
            console.error('Failed to import data:', error);
            return false;
        }
    }
    
    /**
     * Update usage statistics
     * @param {Object} updates - Statistics updates
     */
    updateUsageStats(updates) {
        const currentStats = this.getUsageStats();
        const newStats = {
            ...currentStats,
            ...updates,
            lastUsed: Date.now()
        };
        
        // Increment counters
        if (updates.cardsGenerated) {
            newStats.cardsGenerated = (currentStats.cardsGenerated || 0) + updates.cardsGenerated;
        }
        
        if (updates.textLength) {
            newStats.totalTextProcessed = (currentStats.totalTextProcessed || 0) + updates.textLength;
        }
        
        if (updates.sessionCount) {
            newStats.sessionsCount = (currentStats.sessionsCount || 0) + 1;
        }
        
        this.saveUsageStats(newStats);
    }
    
    /**
     * Run automatic data cleanup for expired data
     * Removes data older than retention period
     */
    runDataCleanup() {
        try {
            const now = Date.now();
            const retentionMs = this.retentionDays * 24 * 60 * 60 * 1000;
            
            // Clean up saved cards
            const savedCards = this.getSavedCards();
            if (savedCards && Array.isArray(savedCards)) {
                const validCards = savedCards.filter(card => {
                    const cardAge = now - (card.timestamp || 0);
                    return cardAge < retentionMs;
                });
                
                if (validCards.length !== savedCards.length) {
                    this.saveCards(validCards);
                    console.log(`Cleaned up ${savedCards.length - validCards.length} expired cards`);
                }
            }
            
            // Clean up old error logs if they exist
            const errorKey = this.prefix + 'error_logs';
            const errorLogs = localStorage.getItem(errorKey);
            if (errorLogs) {
                try {
                    const logs = JSON.parse(errorLogs);
                    if (Array.isArray(logs)) {
                        const validLogs = logs.filter(log => {
                            const logAge = now - (log.timestamp || 0);
                            return logAge < retentionMs;
                        });
                        
                        if (validLogs.length !== logs.length) {
                            localStorage.setItem(errorKey, JSON.stringify(validLogs));
                            console.log(`Cleaned up ${logs.length - validLogs.length} expired error logs`);
                        }
                    }
                } catch (e) {
                    // If error logs are corrupted, remove them
                    localStorage.removeItem(errorKey);
                }
            }
            
            // Update last cleanup timestamp
            this.setItem('last_cleanup', now);
            
        } catch (error) {
            console.error('Error during data cleanup:', error);
        }
    }
    
    /**
     * Check if cleanup is needed (runs once per day max)
     * @returns {boolean} Whether cleanup should run
     */
    shouldRunCleanup() {
        const lastCleanup = this.getItem('last_cleanup', 0);
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        return (now - lastCleanup) > oneDayMs;
    }
    
    /**
     * Set data retention period
     * @param {number} days - Number of days to retain data
     */
    setRetentionDays(days) {
        if (days > 0 && days <= 365) {
            this.retentionDays = days;
            this.setItem('retention_days', days);
        }
    }
    
    /**
     * Get current retention period
     * @returns {number} Retention period in days
     */
    getRetentionDays() {
        return this.getItem('retention_days', this.retentionDays);
    }
}