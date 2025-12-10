import type { AppState } from '../utils/types'

export class StateService {
  private static instance: StateService
  private static readonly STORAGE_KEY = 'appState'

  private constructor() {}

  static getInstance(): StateService {
    if (!StateService.instance) {
      StateService.instance = new StateService()
    }
    return StateService.instance
  }

  /**
   * Save current app state to storage
   */
  async saveState(state: Partial<AppState>): Promise<void> {
    try {
      const currentState = await this.getState()
      const newState = { ...currentState, ...state }
      
      await chrome.storage.local.set({ [StateService.STORAGE_KEY]: newState })
      console.log('App state saved')
    } catch (error) {
      console.error('Failed to save app state:', error)
    }
  }

  /**
   * Get current app state from storage
   */
  async getState(): Promise<AppState> {
    try {
      const result = await chrome.storage.local.get([StateService.STORAGE_KEY])
      const storedState = result[StateService.STORAGE_KEY]
      
      // Return default state if nothing stored
      const defaultState: AppState = {
        lastWhatsappText: '',
        lastSelectedBanker: '',
        lastResults: [],
        lastDetectedBank: '',
        lastBankConfidence: 0,
        showResults: false
      }
      
      return { ...defaultState, ...storedState }
    } catch (error) {
      console.error('Failed to get app state:', error)
      return {
        lastWhatsappText: '',
        lastSelectedBanker: '',
        lastResults: [],
        lastDetectedBank: '',
        lastBankConfidence: 0,
        showResults: false
      }
    }
  }

  /**
   * Clear app state
   */
  async clearState(): Promise<void> {
    try {
      await chrome.storage.local.remove([StateService.STORAGE_KEY])
      console.log('App state cleared')
    } catch (error) {
      console.error('Failed to clear app state:', error)
    }
  }

  /**
   * Update specific state fields
   */
  async updateState(updates: Partial<AppState>): Promise<void> {
    await this.saveState(updates)
  }
}

// Export singleton instance
export const stateService = StateService.getInstance() 