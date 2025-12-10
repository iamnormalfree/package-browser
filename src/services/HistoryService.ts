import type { ParseHistory } from '../utils/types'

export class HistoryService {
  private static instance: HistoryService
  private static readonly STORAGE_KEY = 'parseHistory'
  private static readonly MAX_HISTORY_ITEMS = 50

  private constructor() {}

  static getInstance(): HistoryService {
    if (!HistoryService.instance) {
      HistoryService.instance = new HistoryService()
    }
    return HistoryService.instance
  }

  /**
   * Add a new parsing session to history
   */
  async addToHistory(historyItem: Omit<ParseHistory, 'id'>): Promise<void> {
    try {
      const history = await this.getHistory()
      
      const newItem: ParseHistory = {
        ...historyItem,
        id: this.generateId()
      }

      // Add to beginning of array (most recent first)
      history.unshift(newItem)

      // Keep only the most recent items
      if (history.length > HistoryService.MAX_HISTORY_ITEMS) {
        history.splice(HistoryService.MAX_HISTORY_ITEMS)
      }

      await chrome.storage.local.set({ [HistoryService.STORAGE_KEY]: history })
      console.log('Added item to parsing history:', newItem.id)
    } catch (error) {
      console.error('Failed to add item to history:', error)
    }
  }

  /**
   * Get all parsing history
   */
  async getHistory(): Promise<ParseHistory[]> {
    try {
      const result = await chrome.storage.local.get([HistoryService.STORAGE_KEY])
      return result[HistoryService.STORAGE_KEY] || []
    } catch (error) {
      console.error('Failed to get parsing history:', error)
      return []
    }
  }

  /**
   * Get a specific history item by ID
   */
  async getHistoryItem(id: string): Promise<ParseHistory | null> {
    try {
      const history = await this.getHistory()
      return history.find(item => item.id === id) || null
    } catch (error) {
      console.error('Failed to get history item:', error)
      return null
    }
  }

  /**
   * Delete a history item
   */
  async deleteHistoryItem(id: string): Promise<boolean> {
    try {
      const history = await this.getHistory()
      const filteredHistory = history.filter(item => item.id !== id)
      
      if (filteredHistory.length === history.length) {
        return false // Item not found
      }

      await chrome.storage.local.set({ [HistoryService.STORAGE_KEY]: filteredHistory })
      console.log('Deleted history item:', id)
      return true
    } catch (error) {
      console.error('Failed to delete history item:', error)
      return false
    }
  }

  /**
   * Clear all history
   */
  async clearHistory(): Promise<void> {
    try {
      await chrome.storage.local.set({ [HistoryService.STORAGE_KEY]: [] })
      console.log('Cleared all parsing history')
    } catch (error) {
      console.error('Failed to clear history:', error)
    }
  }

  /**
   * Get history statistics
   */
  async getHistoryStats(): Promise<{
    totalSessions: number
    bankCounts: Record<string, number>
    avgPackagesPerSession: number
    avgConfidence: number
  }> {
    try {
      const history = await this.getHistory()
      
      if (history.length === 0) {
        return {
          totalSessions: 0,
          bankCounts: {},
          avgPackagesPerSession: 0,
          avgConfidence: 0
        }
      }

      const bankCounts: Record<string, number> = {}
      let totalPackages = 0
      let totalConfidence = 0

      history.forEach(item => {
        // Count banks
        bankCounts[item.detectedBank] = (bankCounts[item.detectedBank] || 0) + 1
        
        // Sum packages and confidence
        totalPackages += item.extractedPackages.length
        totalConfidence += item.bankConfidence
      })

      return {
        totalSessions: history.length,
        bankCounts,
        avgPackagesPerSession: totalPackages / history.length,
        avgConfidence: totalConfidence / history.length
      }
    } catch (error) {
      console.error('Failed to get history stats:', error)
      return {
        totalSessions: 0,
        bankCounts: {},
        avgPackagesPerSession: 0,
        avgConfidence: 0
      }
    }
  }

  /**
   * Generate a unique ID for history items
   */
  private generateId(): string {
    return `parse_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Format timestamp for display
   */
  formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffHours = diffMs / (1000 * 60 * 60)
    const diffDays = diffMs / (1000 * 60 * 60 * 24)

    if (diffHours < 1) {
      const minutes = Math.floor(diffMs / (1000 * 60))
      return `${minutes} minutes ago`
    } else if (diffHours < 24) {
      const hours = Math.floor(diffHours)
      return `${hours} hours ago`
    } else if (diffDays < 7) {
      const days = Math.floor(diffDays)
      return `${days} days ago`
    } else {
      return date.toLocaleDateString()
    }
  }
}

// Export singleton instance
export const historyService = HistoryService.getInstance() 