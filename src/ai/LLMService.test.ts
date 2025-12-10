import { 
  BaseLLMService, 
  LLMError, 
  LLMConfigurationError, 
  LLMRateLimitError,
  createLLMService
} from './LLMService'
import type { 
  ILLMService,
  LLMRequest,
  LLMResponse 
} from './LLMService'
import type { LLMConfig, LLMProvider } from '../utils/types'

// Mock implementation for testing
class MockLLMService extends BaseLLMService {
  public mockResponse: LLMResponse = {
    content: 'Mock response',
    usage: { totalTokens: 100 }
  }
  
  public shouldFailConnection = false
  public shouldFailValidation = false

  protected validateProviderSpecificConfig(): void {
    if (this.shouldFailValidation) {
      throw new LLMConfigurationError('Mock validation failure', this.config.provider)
    }
  }

  protected getDefaultModel(): string {
    return 'mock-model'
  }

  protected getDefaultEndpoint(): string {
    return 'https://mock.api.com'
  }

  public async generateResponse(request: LLMRequest): Promise<LLMResponse> {
    if (this.shouldFailConnection) {
      throw new LLMError('Mock connection failure', this.config.provider, 500, true)
    }
    
    return {
      ...this.mockResponse,
      content: `Processed: ${request.prompt}`
    }
  }
}

describe('LLMService', () => {
  const validConfig: LLMConfig = {
    provider: 'openai',
    apiKey: 'sk-test-api-key-1234567890abcdef',
    endpoint: 'https://api.openai.com',
    model: 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 1000
  }

  describe('LLMError Classes', () => {
    test('LLMError should contain all required properties', () => {
      const error = new LLMError('Test error', 'openai', 400, true)
      
      expect(error.message).toBe('Test error')
      expect(error.provider).toBe('openai')
      expect(error.statusCode).toBe(400)
      expect(error.retryable).toBe(true)
      expect(error.name).toBe('LLMError')
    })

    test('LLMConfigurationError should contain provider', () => {
      const error = new LLMConfigurationError('Config error', 'huggingface')
      
      expect(error.message).toBe('Config error')
      expect(error.provider).toBe('huggingface')
      expect(error.name).toBe('LLMConfigurationError')
    })

    test('LLMRateLimitError should have rate limit specifics', () => {
      const error = new LLMRateLimitError('openai', 60)
      
      expect(error.message).toBe('Rate limit exceeded for openai')
      expect(error.provider).toBe('openai')
      expect(error.statusCode).toBe(429)
      expect(error.retryable).toBe(true)
      expect(error.retryAfter).toBe(60)
      expect(error.name).toBe('LLMRateLimitError')
    })
  })

  describe('BaseLLMService', () => {
    test('should initialize with valid configuration', () => {
      const service = new MockLLMService(validConfig)
      
      expect(service.getProvider()).toBe('openai')
      expect(service.isConfigured()).toBe(true)
      expect(service.getConfiguration()).toEqual({
        provider: 'openai',
        endpoint: 'https://api.openai.com',
        model: 'gpt-3.5-turbo',
        temperature: 0.7,
        maxTokens: 1000
        // Note: apiKey should not be included
      })
    })

    test('should throw error for missing API key', () => {
      const invalidConfig = { ...validConfig, apiKey: '' }
      
      expect(() => new MockLLMService(invalidConfig)).toThrow(LLMConfigurationError)
      expect(() => new MockLLMService(invalidConfig)).toThrow('API key is required')
    })

    test('should throw error for missing provider', () => {
      const invalidConfig = { ...validConfig, provider: undefined as any }
      
      expect(() => new MockLLMService(invalidConfig)).toThrow(LLMConfigurationError)
      expect(() => new MockLLMService(invalidConfig)).toThrow('Provider is required')
    })

    test('should call provider-specific validation', () => {
      const service = new MockLLMService(validConfig)
      service.shouldFailValidation = true
      
      expect(() => service.updateConfiguration({})).toThrow(LLMConfigurationError)
      expect(() => service.updateConfiguration({})).toThrow('Mock validation failure')
    })

    test('should generate response successfully', async () => {
      const service = new MockLLMService(validConfig)
      const request: LLMRequest = {
        prompt: 'Test prompt',
        temperature: 0.5,
        maxTokens: 100
      }
      
      const response = await service.generateResponse(request)
      
      expect(response.content).toBe('Processed: Test prompt')
      expect(response.usage?.totalTokens).toBe(100)
    })

    test('should handle generateResponse errors', async () => {
      const service = new MockLLMService(validConfig)
      service.shouldFailConnection = true
      
      const request: LLMRequest = { prompt: 'Test prompt' }
      
      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Mock connection failure')
    })

    test('testConnection should return true for successful connection', async () => {
      const service = new MockLLMService(validConfig)
      
      const result = await service.testConnection()
      
      expect(result).toBe(true)
    })

    test('testConnection should return false for failed connection', async () => {
      const service = new MockLLMService(validConfig)
      service.shouldFailConnection = true
      
      const result = await service.testConnection()
      
      expect(result).toBe(false)
    })

    test('isConfigured should return false for invalid config', () => {
      const service = new MockLLMService(validConfig)
      service.shouldFailValidation = true
      
      expect(service.isConfigured()).toBe(false)
    })

    test('updateConfiguration should merge new config', () => {
      const service = new MockLLMService(validConfig)
      
      service.updateConfiguration({ temperature: 0.9, maxTokens: 2000 })
      
      const config = service.getConfiguration()
      expect(config.temperature).toBe(0.9)
      expect(config.maxTokens).toBe(2000)
      expect(config.model).toBe('gpt-3.5-turbo') // Should preserve existing values
    })

    test('updateConfiguration should validate new config', () => {
      const service = new MockLLMService(validConfig)
      service.shouldFailValidation = true
      
      expect(() => service.updateConfiguration({ temperature: 0.9 })).toThrow(LLMConfigurationError)
    })
  })

  describe('HTTP Error Handling', () => {
    test('should handle 401 authentication errors', async () => {
      const service = new MockLLMService(validConfig)
      
      // Mock fetch to return 401
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: jest.fn().mockResolvedValue({ error: { message: 'Invalid API key' } })
      })
      
      await expect(service['makeRequest']('test-url', {})).rejects.toThrow(LLMError)
      await expect(service['makeRequest']('test-url', {})).rejects.toThrow('HTTP 401: Unauthorized')
    })

    test('should handle 429 rate limit errors', async () => {
      const service = new MockLLMService(validConfig)
      
      // Mock fetch to return 429 with retry-after header
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        headers: {
          get: (name: string) => name === 'retry-after' ? '60' : null
        },
        json: jest.fn().mockResolvedValue({ error: { message: 'Rate limit exceeded' } })
      })
      
      await expect(service['makeRequest']('test-url', {})).rejects.toThrow(LLMError)
      await expect(service['makeRequest']('test-url', {})).rejects.toThrow('HTTP 429: Too Many Requests')
    })

    test('should handle 500 server errors as retryable', async () => {
      const service = new MockLLMService(validConfig)
      
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: jest.fn().mockResolvedValue({ message: 'Server error' })
      })
      
      try {
        await service['makeRequest']('test-url', {})
      } catch (error) {
        expect(error).toBeInstanceOf(LLMError)
        expect((error as LLMError).retryable).toBe(true)
        expect((error as LLMError).statusCode).toBe(500)
      }
    })

    test('should handle network errors', async () => {
      const service = new MockLLMService(validConfig)
      
      global.fetch = jest.fn().mockRejectedValue(new Error('Network error'))
      
      try {
        await service['makeRequest']('test-url', {})
      } catch (error) {
        expect(error).toBeInstanceOf(LLMError)
        expect((error as LLMError).retryable).toBe(true)
        expect(error.message).toContain('Network error')
      }
    })
  })

  describe('createLLMService Factory', () => {
    test('should create OpenAI service successfully', () => {
      const service = createLLMService(validConfig)
      expect(service).toBeDefined()
      expect(service.getConfiguration().provider).toBe('openai')
    })

    test('should create HuggingFace service successfully', () => {
      const hfConfig = { ...validConfig, provider: 'huggingface' as LLMProvider, apiKey: 'hf_test_key_123' }
      
      const service = createLLMService(hfConfig)
      expect(service).toBeDefined()
      expect(service.getConfiguration().provider).toBe('huggingface')
    })

    test('should throw error for unsupported provider', () => {
      const invalidConfig = { ...validConfig, provider: 'unsupported' as LLMProvider }
      
      expect(() => createLLMService(invalidConfig)).toThrow(LLMConfigurationError)
      expect(() => createLLMService(invalidConfig)).toThrow('Unsupported provider: unsupported')
    })
  })
})

// Integration test to ensure interface compliance
describe('Interface Compliance', () => {
  const validConfig: LLMConfig = {
    provider: 'openai',
    apiKey: 'test-api-key',
    endpoint: 'https://api.openai.com',
    model: 'gpt-3.5-turbo',
    temperature: 0.7,
    maxTokens: 1000
  }

  test('MockLLMService should implement ILLMService interface', () => {
    const service: ILLMService = new MockLLMService(validConfig)
    
    expect(typeof service.generateResponse).toBe('function')
    expect(typeof service.isConfigured).toBe('function')
    expect(typeof service.getProvider).toBe('function')
    expect(typeof service.getConfiguration).toBe('function')
    expect(typeof service.testConnection).toBe('function')
  })
}) 