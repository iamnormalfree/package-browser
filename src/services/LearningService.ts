export interface LearningData {
  type: 'BANK_DETECTION'
  timestamp: number
  messageFingerprint: string
  originalMessage: string
  detectedBank: string
  userConfirmedBank: string
  confidence: number
  corrected: boolean
  extractedPatterns: string[]
  packageCount: number
}

export interface BankSuggestion {
  bankName: string
  confidence: number
  matchingPatterns: string[]
  historicalAccuracy: number
}

export class LearningService {
  private static instance: LearningService
  private n8nWebhookUrl: string = ''
  private localPatterns: LearningData[] = []

  private constructor() {}

  static getInstance(): LearningService {
    if (!LearningService.instance) {
      LearningService.instance = new LearningService()
    }
    return LearningService.instance
  }

  /**
   * Initialize with n8n webhook URL from settings and load local patterns
   */
  async initialize(): Promise<void> {
    try {
      const settings = await chrome.storage.sync.get(['n8nWebhookUrl'])
      this.n8nWebhookUrl = settings.n8nWebhookUrl || ''
      
      // Load local patterns from storage
      await this.loadLocalPatterns()
    } catch (error) {
      console.error('Failed to load learning service settings:', error)
    }
  }

  /**
   * Send learning data to n8n webhook
   */
  async sendLearningData(data: LearningData): Promise<boolean> {
    // Reload settings in case they were updated
    await this.initialize()
    
    if (!this.n8nWebhookUrl) {
      console.warn('No n8n webhook URL configured, skipping learning data')
      return false
    }

    try {
      console.log('Sending learning data to n8n:', data)

      const response = await fetch(this.n8nWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          source: 'mortgage-extension',
          version: '1.0'
        })
      })

      if (!response.ok) {
        throw new Error(`n8n webhook failed: ${response.status} ${response.statusText}`)
      }

      console.log('Learning data sent successfully')
      
      // Also store locally for pattern matching
      await this.storeLocalPattern(data)
      return true

    } catch (error) {
      console.error('Failed to send learning data:', error)
      
      // Check if it's a CORS error
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        console.warn('CORS error detected - webhook may not be configured for Chrome extension origins')
        console.warn('Learning data will be stored locally only')
        
        // Store locally even if webhook fails
        await this.storeLocalPattern(data)
        
        // Return false to indicate webhook failure, but don't throw error
        return false
      }
      
      // For other errors, still store locally and return false
      await this.storeLocalPattern(data)
      return false
    }
  }

  /**
   * Load patterns from local Chrome storage
   */
  private async loadLocalPatterns(): Promise<void> {
    try {
      const stored = await chrome.storage.local.get(['learningPatterns'])
      this.localPatterns = stored.learningPatterns || []
      console.log(`Loaded ${this.localPatterns.length} learning patterns from local storage`)
    } catch (error) {
      console.error('Failed to load local patterns:', error)
      this.localPatterns = []
    }
  }

  /**
   * Store pattern locally for offline pattern matching
   */
  private async storeLocalPattern(data: LearningData): Promise<void> {
    try {
      // Add to local patterns
      this.localPatterns.push(data)
      
      // Keep only last 100 patterns to avoid storage bloat
      if (this.localPatterns.length > 100) {
        this.localPatterns = this.localPatterns.slice(-100)
      }
      
      // Save to Chrome storage
      await chrome.storage.local.set({ learningPatterns: this.localPatterns })
      console.log('Stored pattern locally for future matching')
    } catch (error) {
      console.error('Failed to store local pattern:', error)
    }
  }

  /**
   * Get bank suggestions based on message patterns
   */
  async getBankSuggestions(message: string): Promise<BankSuggestion[]> {
    const messagePatterns = this.extractPatterns(message)
    const suggestions: Map<string, BankSuggestion> = new Map()

    // Analyze each stored pattern for matches
    for (const storedPattern of this.localPatterns) {
      const similarity = this.calculatePatternSimilarity(messagePatterns, storedPattern.extractedPatterns)
      
      if (similarity > 0.3) { // Minimum similarity threshold
        const bankName = storedPattern.userConfirmedBank
        const existing = suggestions.get(bankName)
        
        if (existing) {
          // Update existing suggestion with higher confidence
          existing.confidence = Math.max(existing.confidence, similarity)
          existing.matchingPatterns = [...new Set([...existing.matchingPatterns, ...this.getMatchingPatterns(messagePatterns, storedPattern.extractedPatterns)])]
        } else {
          // Create new suggestion
          suggestions.set(bankName, {
            bankName,
            confidence: similarity,
            matchingPatterns: this.getMatchingPatterns(messagePatterns, storedPattern.extractedPatterns),
            historicalAccuracy: this.calculateHistoricalAccuracy(bankName)
          })
        }
      }
    }

         // Sort by confidence and return top suggestions
     return Array.from(suggestions.values())
       .sort((a, b) => b.confidence - a.confidence)
       .slice(0, 3) // Top 3 suggestions
   }

   /**
    * Calculate similarity between two pattern arrays
    */
   private calculatePatternSimilarity(patterns1: string[], patterns2: string[]): number {
     if (patterns1.length === 0 || patterns2.length === 0) return 0
     
     const matches = patterns1.filter(p => patterns2.includes(p)).length
     const total = new Set([...patterns1, ...patterns2]).size
     
     return matches / total
   }

   /**
    * Get patterns that match between two arrays
    */
   private getMatchingPatterns(patterns1: string[], patterns2: string[]): string[] {
     return patterns1.filter(p => patterns2.includes(p))
   }

   /**
    * Calculate historical accuracy for a bank
    */
   private calculateHistoricalAccuracy(bankName: string): number {
     const bankPatterns = this.localPatterns.filter(p => p.userConfirmedBank === bankName)
     if (bankPatterns.length === 0) return 0.5 // Default for new banks
     
     const correctPredictions = bankPatterns.filter(p => !p.corrected).length
     return correctPredictions / bankPatterns.length
   }

  /**
   * Create learning data from parsing results
   */
  createLearningData(
    originalMessage: string,
    detectedBank: string,
    userConfirmedBank: string,
    confidence: number,
    packageCount: number
  ): LearningData {
    // Create a simple fingerprint (hash) of the message
    const messageFingerprint = this.hashMessage(originalMessage)
    
    // Extract key patterns that might help with bank detection
    const extractedPatterns = this.extractPatterns(originalMessage)

    return {
      type: 'BANK_DETECTION',
      timestamp: Date.now(),
      messageFingerprint,
      originalMessage: originalMessage.substring(0, 500), // Limit message size
      detectedBank,
      userConfirmedBank,
      confidence,
      corrected: detectedBank !== userConfirmedBank,
      extractedPatterns,
      packageCount
    }
  }

  /**
   * Simple hash function for message fingerprinting
   */
  private hashMessage(message: string): string {
    let hash = 0
    for (let i = 0; i < message.length; i++) {
      const char = message.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36)
  }

  /**
   * Extract key patterns from messages that help identify banks
   */
  private extractPatterns(message: string): string[] {
    const patterns: string[] = []
    const lowerMessage = message.toLowerCase()

    // Product names
    const productPatterns = [
      'easy switch', 'one account', 'premier', 'privilege', 'frank',
      'treasures', 'priority', 'prestige', 'smart saver'
    ]
    productPatterns.forEach(pattern => {
      if (lowerMessage.includes(pattern)) {
        patterns.push(`product:${pattern}`)
      }
    })

    // Rate formats
    if (lowerMessage.includes('sora')) patterns.push('format:sora')
    if (lowerMessage.includes('sibor')) patterns.push('format:sibor')
    if (lowerMessage.includes('fixed')) patterns.push('format:fixed')
    
    // Specific terminology
    const termPatterns = [
      'lock-in', 'lock in', 'min loan', 'minimum loan', 'waiver',
      'conversion', 'thereafter', 'legal fees', 'free legal'
    ]
    termPatterns.forEach(pattern => {
      if (lowerMessage.includes(pattern)) {
        patterns.push(`term:${pattern.replace(' ', '_')}`)
      }
    })

    // Message structure indicators
    if (message.includes('🔹')) patterns.push('structure:bullet_diamond')
    if (message.includes('•')) patterns.push('structure:bullet_point')
    if (message.includes('Year 1') || message.includes('Yr 1')) patterns.push('structure:year_format')

    return patterns
  }
}

// Export singleton instance
export const learningService = LearningService.getInstance() 