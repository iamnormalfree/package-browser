import { HuggingFaceService } from './HuggingFaceService'
import { LLMError, LLMConfigurationError } from './LLMService'
import type { LLMRequest } from './LLMService'
import type { LLMConfig } from '../utils/types'

// Mock fetch globally
const mockFetch = jest.fn()
global.fetch = mockFetch

// Mock console methods to avoid clutter in test output
console.log = jest.fn()
console.warn = jest.fn()

describe('HuggingFaceService', () => {
  const validConfig: LLMConfig = {
    provider: 'huggingface',
    apiKey: 'hf_test_api_key_1234567890abcdef',
    model: 'microsoft/DialoGPT-medium',
    temperature: 0.7,
    maxTokens: 100
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockFetch.mockClear()
  })

  describe('Constructor and Validation', () => {
    test('should create service with valid configuration', () => {
      const service = new HuggingFaceService(validConfig)
      expect(service).toBeInstanceOf(HuggingFaceService)
      expect(service.getConfiguration().provider).toBe('huggingface')
    })

    test('should throw error for wrong provider', () => {
      const invalidConfig = { ...validConfig, provider: 'openai' as any }
      
      expect(() => new HuggingFaceService(invalidConfig)).toThrow(LLMConfigurationError)
      expect(() => new HuggingFaceService(invalidConfig)).toThrow('Provider must be "huggingface"')
    })

    test('should throw error for invalid API key format', () => {
      const invalidConfig = { ...validConfig, apiKey: 'invalid-key' }
      
      expect(() => new HuggingFaceService(invalidConfig)).toThrow(LLMConfigurationError)
      expect(() => new HuggingFaceService(invalidConfig)).toThrow('HuggingFace API key should start with "hf_"')
    })

    test('should warn for potentially invalid model', () => {
      const unknownModelConfig = { ...validConfig, model: 'unknown/model' }
      
      new HuggingFaceService(unknownModelConfig)
      
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('Warning: "unknown/model" is not a recognized HuggingFace model')
      )
    })

    test('should accept valid HuggingFace models without warning', () => {
      const validModelConfig = { ...validConfig, model: 'gpt2' }
      
      new HuggingFaceService(validModelConfig)
      
      expect(console.warn).not.toHaveBeenCalled()
    })
  })

  describe('Default Values', () => {
    test('should return correct default model', () => {
      const service = new HuggingFaceService(validConfig)
      expect(service['getDefaultModel']()).toBe('microsoft/DialoGPT-medium')
    })

    test('should return correct default endpoint', () => {
      const service = new HuggingFaceService(validConfig)
      const expectedEndpoint = `https://api-inference.huggingface.co/models/${validConfig.model}`
      expect(service['getDefaultEndpoint']()).toBe(expectedEndpoint)
    })

    test('should build correct headers', () => {
      const service = new HuggingFaceService(validConfig)
      const headers = service['buildHeaders']()
      
      expect(headers).toEqual({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${validConfig.apiKey}`
      })
    })
  })

  describe('generateResponse', () => {
    test('should generate response successfully', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue([{
          generated_text: 'Generated response text',
          finish_reason: 'length'
        }])
      })

      const request: LLMRequest = {
        prompt: 'Test prompt',
        temperature: 0.5,
        maxTokens: 50
      }

      const response = await service.generateResponse(request)

      expect(response).toEqual({
        content: 'Generated response text',
        model: validConfig.model,
        finishReason: 'length'
      })
    })

    test('should send correct request payload', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue([{ generated_text: 'Response' }])
      })

      const request: LLMRequest = {
        prompt: 'Test prompt',
        temperature: 0.8,
        maxTokens: 150
      }

      await service.generateResponse(request)

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('https://api-inference.huggingface.co/models/'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${validConfig.apiKey}`
          }),
          body: JSON.stringify({
            inputs: 'Test prompt',
            parameters: {
              max_new_tokens: 150,
              temperature: 0.8,
              do_sample: true,
              return_full_text: false
            },
            options: {
              wait_for_model: true,
              use_cache: false
            }
          })
        })
      )
    })

    test('should use default values when not specified in request', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue([{ generated_text: 'Response' }])
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await service.generateResponse(request)

      const call = mockFetch.mock.calls[0]
      const body = JSON.parse(call[1].body)
      
      expect(body.parameters.max_new_tokens).toBe(validConfig.maxTokens)
      expect(body.parameters.temperature).toBe(validConfig.temperature)
    })

    test('should handle single object response format', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({
          generated_text: 'Single object response'
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }
      const response = await service.generateResponse(request)

      expect(response.content).toBe('Single object response')
      expect(response.finishReason).toBe('length')
    })

    test('should throw error for empty response array', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue([])
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Invalid HuggingFace response: empty response array')
    })

    test('should throw error for invalid response format', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue([{ invalid: 'response' }])
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Invalid HuggingFace response: no generated_text found')
    })
  })

  describe('Error Handling', () => {
    test('should handle 400 invalid request error', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: jest.fn().mockResolvedValue({
          error: 'Invalid parameters'
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Invalid request: Invalid parameters')
    })

    test('should handle 401 authentication error', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: jest.fn().mockResolvedValue({
          error: 'Invalid API key'
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Authentication failed: Invalid API key')
    })

    test('should handle 404 model not found error', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: jest.fn().mockResolvedValue({
          error: 'Model not found'
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Model not found: Model not found')
    })

    test('should handle 429 rate limit error', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        json: jest.fn().mockResolvedValue({
          error: 'Rate limit exceeded'
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      try {
        await service.generateResponse(request)
      } catch (error) {
        expect(error).toBeInstanceOf(LLMError)
        expect(error.message).toContain('Rate limit exceeded')
        expect((error as LLMError).retryable).toBe(true)
      }
    })

    test('should handle 503 model loading error with estimated time', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        json: jest.fn().mockResolvedValue({
          error: 'Model is loading',
          estimated_time: 30
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      try {
        await service.generateResponse(request)
      } catch (error) {
        expect(error).toBeInstanceOf(LLMError)
        expect(error.message).toContain('Model loading: Model is loading (estimated time: 30s)')
        expect((error as LLMError).retryable).toBe(true)
        expect((error as LLMError).statusCode).toBe(503)
      }
    })

    test('should handle 500 server errors as retryable', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: jest.fn().mockResolvedValue({
          error: 'Internal server error'
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      try {
        await service.generateResponse(request)
      } catch (error) {
        expect(error).toBeInstanceOf(LLMError)
        expect(error.message).toContain('HuggingFace server error: Internal server error')
        expect((error as LLMError).retryable).toBe(true)
        expect((error as LLMError).statusCode).toBe(500)
      }
    })

    test('should handle network errors', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockRejectedValue(new Error('Network error'))

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('HuggingFace API call failed: Network error')
    })
  })

  describe('testConnection', () => {
    test('should return true for successful connection', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue([{
          generated_text: 'Test response'
        }])
      })

      const result = await service.testConnection()
      expect(result).toBe(true)
    })

    test('should return false for failed connection', async () => {
      const service = new HuggingFaceService(validConfig)
      
      mockFetch.mockRejectedValue(new Error('Connection failed'))

      const result = await service.testConnection()
      expect(result).toBe(false)
    })
  })

  describe('Configuration', () => {
    test('should return safe configuration', () => {
      const service = new HuggingFaceService(validConfig)
      const safeConfig = service.getConfiguration()
      
      expect(safeConfig.provider).toBe('huggingface')
      expect(safeConfig.model).toBe(validConfig.model)
      expect(safeConfig).not.toHaveProperty('apiKey')
    })

    test('should update configuration successfully', () => {
      const service = new HuggingFaceService(validConfig)
      const updates = { temperature: 0.9, maxTokens: 200 }
      
      service.updateConfiguration(updates)
      
      const updatedConfig = service.getConfiguration()
      expect(updatedConfig.temperature).toBe(0.9)
      expect(updatedConfig.maxTokens).toBe(200)
    })
  })
}) 