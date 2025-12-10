import { BaseLLMService, LLMError, LLMConfigurationError } from './LLMService'
import type { LLMRequest, LLMResponse } from './LLMService'
import type { LLMConfig } from '../utils/types'
import { API_ENDPOINTS, DEFAULT_MODELS, HTTP, LLM_CONFIG } from '../config/constants'

// OpenAI-specific response interfaces
interface OpenAIChoice {
  message: {
    content: string
    role: string
  }
  finish_reason: string
  index: number
}

interface OpenAIResponse {
  id: string
  object: string
  created: number
  model: string
  choices: OpenAIChoice[]
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

interface OpenAIErrorResponse {
  error: {
    message: string
    type: string
    code?: string
  }
}

/**
 * OpenAI service implementation for LLM API calls
 * Handles OpenAI-specific request format, authentication, and error handling
 */
export class OpenAIService extends BaseLLMService {
  constructor(config: LLMConfig) {
    super(config)
  }

  /**
   * Validate OpenAI-specific configuration requirements
   */
  protected validateProviderSpecificConfig(): void {
    if (this.config.provider !== 'openai') {
      throw new LLMConfigurationError('Provider must be "openai" for OpenAIService', this.config.provider)
    }

    // Validate API key format (should start with sk- for OpenAI)
    if (!this.config.apiKey.startsWith('sk-')) {
      throw new LLMConfigurationError('OpenAI API key should start with "sk-"', this.config.provider)
    }

    // Validate model if specified
    if (this.config.model && !this.isValidOpenAIModel(this.config.model)) {
      console.warn(`Warning: "${this.config.model}" may not be a valid OpenAI model`)
    }
  }

  /**
   * Check if the model name appears to be a valid OpenAI model
   */
  private isValidOpenAIModel(model: string): boolean {
    const validModelPrefixes = [
      'gpt-4', 'gpt-3.5', 'text-davinci', 'text-curie', 'text-babbage', 'text-ada',
      'davinci', 'curie', 'babbage', 'ada'
    ]
    return validModelPrefixes.some(prefix => model.startsWith(prefix))
  }

  /**
   * Get default OpenAI model
   */
  protected getDefaultModel(): string {
    return DEFAULT_MODELS.OPENAI
  }

  /**
   * Get default OpenAI endpoint
   */
  protected getDefaultEndpoint(): string {
    return API_ENDPOINTS.OPENAI_CHAT
  }

  /**
   * Build OpenAI-specific HTTP headers
   */
  protected buildHeaders(): Record<string, string> {
    return {
      'Content-Type': HTTP.CONTENT_TYPE_JSON,
      'Authorization': `Bearer ${this.config.apiKey}`,
      'User-Agent': 'PackagesBrowser/1.0'
    }
  }

  /**
   * Generate response using OpenAI API
   */
  public async generateResponse(request: LLMRequest): Promise<LLMResponse> {
    const endpoint = this.config.endpoint || this.getDefaultEndpoint()
    const model = request.model || this.config.model || this.getDefaultModel()
    
    // Build OpenAI-specific request payload
    const payload = {
      model,
      messages: [
        {
          role: 'user',
          content: request.prompt
        }
      ],
      temperature: request.temperature ?? this.config.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? this.config.maxTokens ?? 1000,
      stream: false // Ensure non-streaming response
    }

    try {
      console.log(`Making OpenAI API request to ${endpoint} with model ${model}`)
      
      const response = await this.makeRequest(endpoint, payload)
      
      return this.parseOpenAIResponse(response)
    } catch (error) {
      // Check if it's a generic network error from base class and replace with OpenAI-specific error
      if (error instanceof LLMError && error.message.startsWith('Network error:')) {
        const originalMessage = error.message.replace('Network error: ', '')
        throw new LLMError(
          `OpenAI API call failed: ${originalMessage}`,
          this.config.provider,
          undefined,
          true
        )
      }
      
      // Re-throw other LLMError types as-is
      if (error instanceof LLMError) {
        throw error
      }
      
      // Handle other non-LLMError exceptions
      throw new LLMError(
        `OpenAI API call failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        this.config.provider,
        undefined,
        true
      )
    }
  }

  /**
   * Parse OpenAI API response into standard LLMResponse format
   */
  private parseOpenAIResponse(apiResponse: OpenAIResponse): LLMResponse {
    // Validate response structure
    if (!apiResponse.choices || !Array.isArray(apiResponse.choices) || apiResponse.choices.length === 0) {
      throw new LLMError('Invalid OpenAI response: no choices found', this.config.provider)
    }

    const choice = apiResponse.choices[LLM_CONFIG.CHOICE_INDEX] || apiResponse.choices[0]
    
    if (!choice.message || typeof choice.message.content !== 'string') {
      throw new LLMError('Invalid OpenAI response: no message content found', this.config.provider)
    }

    return {
      content: choice.message.content,
      usage: apiResponse.usage ? {
        promptTokens: apiResponse.usage.prompt_tokens,
        completionTokens: apiResponse.usage.completion_tokens,
        totalTokens: apiResponse.usage.total_tokens
      } : undefined,
      model: apiResponse.model,
      finishReason: choice.finish_reason
    }
  }



  /**
   * Handle OpenAI-specific HTTP errors
   */
  protected async handleHttpError(response: Response): Promise<never> {
    const status = response.status
    const provider = this.config.provider

    try {
      const errorData = await response.json() as OpenAIErrorResponse
      const message = errorData.error?.message || response.statusText
      // const errorType = errorData.error?.type || 'unknown_error'
      const errorCode = errorData.error?.code

      // Handle OpenAI-specific error types
      switch (status) {
        case 400:
          throw new LLMError(`Invalid request: ${message}`, provider, status, false)
          
        case 401:
          throw new LLMError(`Authentication failed: ${message}`, provider, status, false)
          
        case 403:
          throw new LLMError(`Access denied: ${message}`, provider, status, false)
          
        case 404:
          throw new LLMError(`Model not found: ${message}`, provider, status, false)
          
        case 429:
          // OpenAI rate limiting
          const retryAfter = response.headers.get('retry-after')
          const rateLimitError = new LLMError(`Rate limit exceeded: ${message}`, provider, status, true)
          if (retryAfter) {
            ;(rateLimitError as any).retryAfter = parseInt(retryAfter)
          }
          throw rateLimitError
          
        case 500:
        case 502:
        case 503:
        case 504:
          throw new LLMError(`OpenAI server error: ${message}`, provider, status, true)
          
        default:
          throw new LLMError(`OpenAI API error (${errorCode}): ${message}`, provider, status, status >= 500)
      }
      
    } catch (parseError) {
      // If the error is already an LLMError (from the try block), re-throw it
      if (parseError instanceof LLMError) {
        throw parseError
      }
      
      // If we can't parse the error response, create OpenAI-specific error messages based on status
      switch (status) {
        case 400:
          throw new LLMError(`Invalid request: ${response.statusText}`, provider, status, false)
        case 401:
          throw new LLMError(`Authentication failed: ${response.statusText}`, provider, status, false)
        case 404:
          throw new LLMError(`Model not found: ${response.statusText}`, provider, status, false)
        case 429:
          const retryAfter = response.headers.get('retry-after')
          const rateLimitError = new LLMError(`Rate limit exceeded: ${response.statusText}`, provider, status, true)
          if (retryAfter) {
            ;(rateLimitError as any).retryAfter = parseInt(retryAfter)
          }
          throw rateLimitError
        case 500:
        case 502:
        case 503:
        case 504:
          throw new LLMError(`OpenAI server error: ${response.statusText}`, provider, status, true)
        default:
          throw new LLMError(`OpenAI API error: ${response.statusText}`, provider, status, status >= 500)
      }
    }
  }

  /**
   * Test connection with minimal request
   */
  public async testConnection(): Promise<boolean> {
    try {
      const testRequest: LLMRequest = {
        prompt: 'Test',
        maxTokens: 5,
        temperature: 0
      }
      
      await this.generateResponse(testRequest)
      return true
    } catch (error) {
      console.warn(`OpenAI connection test failed:`, error)
      return false
    }
  }
} 