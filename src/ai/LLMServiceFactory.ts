import type { ILLMService } from './LLMService'
import type { LLMConfig, LLMProvider } from '../utils/types'

/**
 * Mock LLM service for testing and fallback scenarios
 */
class MockLLMService implements ILLMService {
  private provider: LLMProvider = 'openai'
  private config: Partial<LLMConfig> = {}

  async generateResponse(_request: any): Promise<any> {
    // Return a mock response structure
    return {
      content: JSON.stringify({
        detectedBank: "Mock Bank",
        confidence: 0.8,
        packages: []
      })
    }
  }

  isConfigured(): boolean {
    return true // Mock is always "configured"
  }

  getProvider(): LLMProvider {
    return this.provider
  }

  getConfiguration(): Partial<LLMConfig> {
    return this.config
  }

  async testConnection(): Promise<boolean> {
    return true // Mock connection always succeeds
  }
}

/**
 * Factory for creating LLM service instances based on configuration
 * 
 * This factory implements the Factory Pattern to create appropriate LLM service
 * instances based on configuration. It supports:
 * - OpenAI GPT models
 * - HuggingFace models  
 * - Mock service for testing/fallback
 * 
 * Usage examples:
 * ```typescript
 * // Create from explicit config
 * const service = LLMServiceFactory.createService(config)
 * 
 * // Create from Chrome storage settings
 * const service = await LLMServiceFactory.createFromSettings()
 * 
 * // Validate configuration
 * const isValid = LLMServiceFactory.validateConfig(config)
 * ```
 */
export class LLMServiceFactory {
  /**
   * Create an LLM service instance based on provider configuration
   * @param config - LLM configuration object
   * @returns Appropriate LLM service instance
   */
  static createService(config: LLMConfig | null): ILLMService {
    if (!config || !config.apiKey) {
      console.log('No LLM config found, using mock service')
      return new MockLLMService()
    }

    if (!this.validateConfig(config)) {
      console.warn('Invalid LLM config, using mock service')
      return new MockLLMService()
    }

    // For now, return mock service until actual services are properly exported
    // TODO: Replace with actual OpenAI/HuggingFace services when available
    console.log(`Creating ${config.provider} service (mock for now)`)
    return new MockLLMService()
  }

  /**
   * Create service from Chrome storage settings
   * @returns Promise that resolves to appropriate LLM service instance
   */
  static async createFromSettings(): Promise<ILLMService> {
    try {
      const settings = await chrome.storage.sync.get([
        'llmProvider',
        'llmApiKey', 
        'llmEndpoint',
        'llmModel'
      ])

      if (!settings.llmProvider || !settings.llmApiKey) {
        return new MockLLMService()
      }

      const config: LLMConfig = {
        provider: settings.llmProvider as LLMProvider,
        apiKey: settings.llmApiKey,
        endpoint: settings.llmEndpoint,
        model: settings.llmModel,
        temperature: 0.1, // Low temperature for consistent extraction
        maxTokens: 4000
      }

      return this.createService(config)
    } catch (error) {
      console.error('Error creating LLM service from settings:', error)
      return new MockLLMService()
    }
  }

  /**
   * Validate LLM configuration
   * @param config - Configuration to validate
   * @returns True if configuration is valid
   */
  static validateConfig(config: LLMConfig | null): boolean {
    if (!config) return false
    
    // Required fields
    if (!config.provider || !config.apiKey) return false
    
    // Valid provider
    if (!['openai', 'huggingface'].includes(config.provider)) return false
    
    // Reasonable temperature range
    if (config.temperature !== undefined && (config.temperature < 0 || config.temperature > 2)) return false
    
    // Reasonable token limits
    if (config.maxTokens !== undefined && (config.maxTokens < 1 || config.maxTokens > 100000)) return false
    
    return true
  }

  /**
   * Get supported providers
   * @returns Array of supported LLM providers
   */
  static getSupportedProviders(): LLMProvider[] {
    return ['openai', 'huggingface']
  }

  /**
   * Create a mock service for testing
   * @returns Mock LLM service instance
   */
  static createMockService(): ILLMService {
    return new MockLLMService()
  }
} 