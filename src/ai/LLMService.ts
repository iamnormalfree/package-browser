import type { LLMConfig, LLMProvider } from '../utils/types'

// LLM-specific error types for better error handling
export class LLMError extends Error {
  public provider: LLMProvider
  public statusCode?: number
  public retryable: boolean

  constructor(
    message: string,
    provider: LLMProvider,
    statusCode?: number,
    retryable: boolean = false
  ) {
    super(message)
    this.name = 'LLMError'
    this.provider = provider
    this.statusCode = statusCode
    this.retryable = retryable
  }
}

export class LLMConfigurationError extends Error {
  public provider: LLMProvider

  constructor(message: string, provider: LLMProvider) {
    super(message)
    this.name = 'LLMConfigurationError'
    this.provider = provider
  }
}

export class LLMRateLimitError extends LLMError {
  public retryAfter?: number

  constructor(provider: LLMProvider, retryAfter?: number) {
    super(`Rate limit exceeded for ${provider}`, provider, 429, true)
    this.name = 'LLMRateLimitError'
    this.retryAfter = retryAfter
  }
}

// Request/Response interfaces for LLM operations
export interface LLMRequest {
  prompt: string
  temperature?: number
  maxTokens?: number
  model?: string
}

export interface LLMResponse {
  content: string
  usage?: {
    promptTokens?: number
    completionTokens?: number
    totalTokens?: number
  }
  model?: string
  finishReason?: string
}

// Main interface that all LLM service implementations must follow
export interface ILLMService {
  /**
   * Generate a response from the LLM provider
   * @param request - The LLM request with prompt and parameters
   * @returns Promise<LLMResponse> - The generated response
   * @throws LLMError - For provider-specific errors
   * @throws LLMConfigurationError - For configuration issues
   */
  generateResponse(request: LLMRequest): Promise<LLMResponse>

  /**
   * Check if the service is properly configured and ready to use
   * @returns boolean - True if configured and ready
   */
  isConfigured(): boolean

  /**
   * Get the provider name for this service
   * @returns LLMProvider - The provider identifier
   */
  getProvider(): LLMProvider

  /**
   * Get the current configuration (without sensitive data like API keys)
   * @returns Partial<LLMConfig> - Safe configuration data
   */
  getConfiguration(): Partial<LLMConfig>

  /**
   * Test the connection to the LLM provider
   * @returns Promise<boolean> - True if connection is successful
   */
  testConnection(): Promise<boolean>
}

// Abstract base class with common functionality for all LLM services
export abstract class BaseLLMService implements ILLMService {
  protected config: LLMConfig

  constructor(config: LLMConfig) {
    this.config = config
    this.validateConfiguration()
  }

  /**
   * Validate the configuration for this service
   * @throws LLMConfigurationError - If configuration is invalid
   */
  protected validateConfiguration(): void {
    if (!this.config.apiKey || this.config.apiKey.trim() === '') {
      throw new LLMConfigurationError('API key is required', this.config.provider)
    }

    if (!this.config.provider) {
      throw new LLMConfigurationError('Provider is required', this.config.provider)
    }

    // Validate provider-specific requirements
    this.validateProviderSpecificConfig()
  }

  /**
   * Provider-specific configuration validation (to be implemented by subclasses)
   */
  protected abstract validateProviderSpecificConfig(): void

  /**
   * Make HTTP request to LLM provider (common implementation)
   */
  protected async makeRequest(url: string, payload: any): Promise<any> {
    const headers = this.buildHeaders()
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      })

      if (!response.ok) {
        await this.handleHttpError(response)
      }

      return await response.json()
    } catch (error) {
      if (error instanceof LLMError) {
        throw error
      }
      
      // Network or other errors
      throw new LLMError(
        `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        this.config.provider,
        undefined,
        true // Network errors are typically retryable
      )
    }
  }

  /**
   * Build HTTP headers for requests (to be customized by subclasses)
   */
  protected buildHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`
    }
  }

  /**
   * Handle HTTP errors and convert to appropriate LLMError types
   */
  protected async handleHttpError(response: Response): Promise<never> {
    const status = response.status
    const provider = this.config.provider

    try {
      const errorData = await response.json()
      const message = errorData.error?.message || errorData.message || response.statusText
      
      if (status === 429) {
        const retryAfter = response.headers.get('retry-after')
        throw new LLMRateLimitError(provider, retryAfter ? parseInt(retryAfter) : undefined)
      }

      if (status === 401 || status === 403) {
        throw new LLMError(`Authentication failed: ${message}`, provider, status, false)
      }

      if (status >= 500) {
        throw new LLMError(`Server error: ${message}`, provider, status, true)
      }

      throw new LLMError(`HTTP ${status}: ${message}`, provider, status, false)
    } catch (parseError) {
      // If we can't parse the error response
      throw new LLMError(`HTTP ${status}: ${response.statusText}`, provider, status, status >= 500)
    }
  }

  /**
   * Get default model for this provider
   */
  protected abstract getDefaultModel(): string

  /**
   * Get default endpoint for this provider
   */
  protected abstract getDefaultEndpoint(): string

  // Interface implementations
  public abstract generateResponse(request: LLMRequest): Promise<LLMResponse>

  public isConfigured(): boolean {
    try {
      this.validateConfiguration()
      return true
    } catch {
      return false
    }
  }

  public getProvider(): LLMProvider {
    return this.config.provider
  }

  public getConfiguration(): Partial<LLMConfig> {
    return {
      provider: this.config.provider,
      endpoint: this.config.endpoint,
      model: this.config.model,
      temperature: this.config.temperature,
      maxTokens: this.config.maxTokens
      // Note: API key is intentionally excluded for security
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      const testRequest: LLMRequest = {
        prompt: 'Test connection',
        maxTokens: 5,
        temperature: 0
      }
      
      await this.generateResponse(testRequest)
      return true
    } catch (error) {
      console.warn(`Connection test failed for ${this.config.provider}:`, error)
      return false
    }
  }

  /**
   * Update configuration (useful for runtime configuration changes)
   */
  public updateConfiguration(newConfig: Partial<LLMConfig>): void {
    this.config = { ...this.config, ...newConfig }
    this.validateConfiguration()
  }
}

// Factory function to create appropriate LLM service based on provider
export function createLLMService(config: LLMConfig): ILLMService {
  switch (config.provider) {
    case 'openai':
      // Dynamic import to avoid circular dependencies
       
      const { OpenAIService } = require('./OpenAIService')
      return new OpenAIService(config)
    
    case 'huggingface':
      // Dynamic import to avoid circular dependencies
       
      const { HuggingFaceService } = require('./HuggingFaceService')
      return new HuggingFaceService(config)
    
    default:
      throw new LLMConfigurationError(`Unsupported provider: ${config.provider}`, config.provider)
  }
} 