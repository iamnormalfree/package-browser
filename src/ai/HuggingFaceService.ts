import { 
  BaseLLMService, 
  LLMError,
  LLMConfigurationError
} from './LLMService'
import type { 
  LLMRequest, 
  LLMResponse 
} from './LLMService'
import type { LLMConfig } from '../utils/types'

/**
 * HuggingFace API Response interfaces
 */
interface HuggingFaceErrorResponse {
  error: string
  estimated_time?: number
  warnings?: string[]
}

/**
 * HuggingFace service implementation for Inference API
 */
export class HuggingFaceService extends BaseLLMService {
  private static readonly KNOWN_MODELS = [
    'microsoft/DialoGPT-medium',
    'microsoft/DialoGPT-large', 
    'facebook/blenderbot-400M-distill',
    'facebook/blenderbot-1B-distill',
    'EleutherAI/gpt-neo-2.7B',
    'EleutherAI/gpt-j-6B',
    'bigscience/bloom-560m',
    'bigscience/bloom-1b1',
    'bigscience/bloom-3b',
    'gpt2',
    'gpt2-medium',
    'gpt2-large',
    'gpt2-xl'
  ]

  constructor(config: LLMConfig) {
    super(config)
  }

  /**
   * Validate HuggingFace-specific configuration
   */
  protected validateProviderSpecificConfig(): void {
    // Validate provider type
    if (this.config.provider !== 'huggingface') {
      throw new LLMConfigurationError('Provider must be "huggingface" for HuggingFaceService', this.config.provider)
    }

    // Validate API key format (HuggingFace tokens start with "hf_")
    if (!this.config.apiKey.startsWith('hf_')) {
      throw new LLMConfigurationError('HuggingFace API key should start with "hf_"', this.config.provider)
    }

    // Validate model if specified
    if (this.config.model && !HuggingFaceService.KNOWN_MODELS.includes(this.config.model)) {
      console.warn(`Warning: "${this.config.model}" is not a recognized HuggingFace model. This may cause API errors.`)
    }
  }

  /**
   * Get default model for HuggingFace
   */
  protected getDefaultModel(): string {
    return 'microsoft/DialoGPT-medium'
  }

  /**
   * Get default endpoint for HuggingFace Inference API
   */
  protected getDefaultEndpoint(): string {
    const model = this.config.model || this.getDefaultModel()
    return `https://api-inference.huggingface.co/models/${model}`
  }

  /**
   * Build HuggingFace-specific headers
   */
  protected buildHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`
    }
  }

  /**
   * Generate response using HuggingFace Inference API
   */
  public async generateResponse(request: LLMRequest): Promise<LLMResponse> {
    const endpoint = this.config.endpoint || this.getDefaultEndpoint()
    const model = request.model || this.config.model || this.getDefaultModel()
    
    // Build HuggingFace-specific request payload
    const payload = {
      inputs: request.prompt,
      parameters: {
        max_new_tokens: request.maxTokens ?? this.config.maxTokens ?? 100,
        temperature: request.temperature ?? this.config.temperature ?? 0.7,
        do_sample: true,
        return_full_text: false
      },
      options: {
        wait_for_model: true,
        use_cache: false
      }
    }

    try {
      console.log(`Making HuggingFace API request to ${endpoint} with model ${model}`)
      
      const response = await this.makeRequest(endpoint, payload)
      
      return this.parseHuggingFaceResponse(response, model)
    } catch (error) {
      // Check if it's a generic network error from base class and replace with HuggingFace-specific error
      if (error instanceof LLMError && error.message.startsWith('Network error:')) {
        const originalMessage = error.message.replace('Network error: ', '')
        throw new LLMError(
          `HuggingFace API call failed: ${originalMessage}`,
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
        `HuggingFace API call failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        this.config.provider,
        undefined,
        true
      )
    }
  }

  /**
   * Parse HuggingFace API response into standard LLMResponse format
   */
  private parseHuggingFaceResponse(apiResponse: any, model: string): LLMResponse {
    // Handle array response format (most common)
    if (Array.isArray(apiResponse)) {
      if (apiResponse.length === 0) {
        throw new LLMError('Invalid HuggingFace response: empty response array', this.config.provider)
      }
      
      const firstResponse = apiResponse[0]
      if (!firstResponse.generated_text || typeof firstResponse.generated_text !== 'string') {
        throw new LLMError('Invalid HuggingFace response: no generated_text found', this.config.provider)
      }

      return {
        content: firstResponse.generated_text.trim(),
        model,
        finishReason: firstResponse.finish_reason || 'length'
      }
    }

    // Handle single object response format
    if (apiResponse && typeof apiResponse === 'object') {
      if (apiResponse.generated_text && typeof apiResponse.generated_text === 'string') {
        return {
          content: apiResponse.generated_text.trim(),
          model,
          finishReason: 'length'
        }
      }
    }

    throw new LLMError('Invalid HuggingFace response: unexpected response format', this.config.provider)
  }

  /**
   * Handle HuggingFace-specific HTTP errors
   */
  protected async handleHttpError(response: Response): Promise<never> {
    const status = response.status
    const provider = this.config.provider

    try {
      const errorData = await response.json() as HuggingFaceErrorResponse
      const message = errorData.error || response.statusText
      const estimatedTime = errorData.estimated_time

      // Handle HuggingFace-specific error types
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
          throw new LLMError(`Rate limit exceeded: ${message}`, provider, status, true)
          
        case 503:
          // Model loading - HuggingFace specific
          const loadingMessage = estimatedTime 
            ? `Model loading: ${message} (estimated time: ${estimatedTime}s)`
            : `Model loading: ${message}`
          throw new LLMError(loadingMessage, provider, status, true)
          
        case 500:
        case 502:
        case 504:
          throw new LLMError(`HuggingFace server error: ${message}`, provider, status, true)
          
        default:
          throw new LLMError(`HuggingFace API error: ${message}`, provider, status, status >= 500)
      }
      
    } catch (parseError) {
      // If the error is already an LLMError (from the try block), re-throw it
      if (parseError instanceof LLMError) {
        throw parseError
      }
      
      // If we can't parse the error response, create HuggingFace-specific error messages based on status
      switch (status) {
        case 400:
          throw new LLMError(`Invalid request: ${response.statusText}`, provider, status, false)
        case 401:
          throw new LLMError(`Authentication failed: ${response.statusText}`, provider, status, false)
        case 404:
          throw new LLMError(`Model not found: ${response.statusText}`, provider, status, false)
        case 429:
          throw new LLMError(`Rate limit exceeded: ${response.statusText}`, provider, status, true)
        case 503:
          throw new LLMError(`Model loading: ${response.statusText}`, provider, status, true)
        case 500:
        case 502:
        case 504:
          throw new LLMError(`HuggingFace server error: ${response.statusText}`, provider, status, true)
        default:
          throw new LLMError(`HuggingFace API error: ${response.statusText}`, provider, status, status >= 500)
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
      console.warn(`HuggingFace connection test failed:`, error)
      return false
    }
  }
} 