import { OpenAIService } from './OpenAIService'
import { LLMError, LLMConfigurationError } from './LLMService'
import type { LLMRequest, LLMResponse } from './LLMService'
import type { LLMConfig } from '../utils/types'

// Mock the global fetch
const mockFetch = jest.fn()
global.fetch = mockFetch

describe('OpenAIService', () => {
  const validConfig: LLMConfig = {
    provider: 'openai',
    apiKey: 'sk-test-key-123',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4',
    temperature: 0.7,
    maxTokens: 1000
  }

  beforeEach(() => {
    mockFetch.mockReset()
  })

  describe('Constructor and Validation', () => {
    test('should create service with valid configuration', () => {
      const service = new OpenAIService(validConfig)
      
      expect(service.getProvider()).toBe('openai')
      expect(service.isConfigured()).toBe(true)
    })

    test('should throw error for wrong provider', () => {
      const invalidConfig = { ...validConfig, provider: 'huggingface' as any }
      
      expect(() => new OpenAIService(invalidConfig)).toThrow(LLMConfigurationError)
      expect(() => new OpenAIService(invalidConfig)).toThrow('Provider must be "openai"')
    })

    test('should throw error for invalid API key format', () => {
      const invalidConfig = { ...validConfig, apiKey: 'invalid-key' }
      
      expect(() => new OpenAIService(invalidConfig)).toThrow(LLMConfigurationError)
      expect(() => new OpenAIService(invalidConfig)).toThrow('OpenAI API key should start with "sk-"')
    })

    test('should warn for potentially invalid model', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation()
      const configWithInvalidModel = { ...validConfig, model: 'invalid-model' }
      
      new OpenAIService(configWithInvalidModel)
      
      expect(consoleSpy).toHaveBeenCalledWith('Warning: "invalid-model" may not be a valid OpenAI model')
      consoleSpy.mockRestore()
    })

    test('should accept valid OpenAI models without warning', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation()
      const validModels = ['gpt-4', 'gpt-3.5-turbo', 'text-davinci-003']
      
      for (const model of validModels) {
        const config = { ...validConfig, model }
        new OpenAIService(config)
      }
      
      expect(consoleSpy).not.toHaveBeenCalled()
      consoleSpy.mockRestore()
    })
  })

  describe('Default Values', () => {
    test('should return correct default model', () => {
      const service = new OpenAIService(validConfig)
      expect(service['getDefaultModel']()).toBe('gpt-4')
    })

    test('should return correct default endpoint', () => {
      const service = new OpenAIService(validConfig)
      expect(service['getDefaultEndpoint']()).toBe('https://api.openai.com/v1/chat/completions')
    })

    test('should build correct headers', () => {
      const service = new OpenAIService(validConfig)
      const headers = service['buildHeaders']()
      
      expect(headers).toEqual({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${validConfig.apiKey}`,
        'User-Agent': 'PackagesBrowser/1.0'
      })
    })
  })

  describe('generateResponse', () => {
    const mockOpenAIResponse = {
      id: 'chatcmpl-123',
      object: 'chat.completion',
      created: 1677652288,
      model: 'gpt-4',
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: 'Test response from OpenAI'
        },
        finish_reason: 'stop'
      }],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 5,
        total_tokens: 15
      }
    }

    test('should generate response successfully', async () => {
      const service = new OpenAIService(validConfig)
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockOpenAIResponse)
      })

      const request: LLMRequest = {
        prompt: 'Test prompt',
        temperature: 0.5,
        maxTokens: 100
      }

      const response = await service.generateResponse(request)

      expect(response).toEqual({
        content: 'Test response from OpenAI',
        usage: {
          promptTokens: 10,
          completionTokens: 5,
          totalTokens: 15
        },
        model: 'gpt-4',
        finishReason: 'stop'
      })
    })

    test('should send correct request payload', async () => {
      const service = new OpenAIService(validConfig)
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockOpenAIResponse)
      })

      const request: LLMRequest = {
        prompt: 'Test prompt',
        temperature: 0.5,
        maxTokens: 100,
        model: 'gpt-3.5-turbo'
      }

      await service.generateResponse(request)

      expect(mockFetch).toHaveBeenCalledWith(
        validConfig.endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${validConfig.apiKey}`,
            'User-Agent': 'PackagesBrowser/1.0'
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [
              {
                role: 'user',
                content: 'Test prompt'
              }
            ],
            temperature: 0.5,
            max_tokens: 100,
            stream: false
          })
        }
      )
    })

    test('should use default values when not specified in request', async () => {
      const service = new OpenAIService(validConfig)
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockOpenAIResponse)
      })

      const request: LLMRequest = {
        prompt: 'Test prompt'
      }

      await service.generateResponse(request)

      const callArgs = mockFetch.mock.calls[0]
      const requestBody = JSON.parse(callArgs[1].body)

      expect(requestBody.model).toBe(validConfig.model)
      expect(requestBody.temperature).toBe(validConfig.temperature)
      expect(requestBody.max_tokens).toBe(validConfig.maxTokens)
    })

    test('should throw error for invalid OpenAI response - no choices', async () => {
      const service = new OpenAIService(validConfig)
      const invalidResponse = { ...mockOpenAIResponse, choices: [] }
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(invalidResponse)
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Invalid OpenAI response: no choices found')
    })

    test('should throw error for invalid OpenAI response - no message content', async () => {
      const service = new OpenAIService(validConfig)
      const invalidResponse = {
        ...mockOpenAIResponse,
        choices: [{ ...mockOpenAIResponse.choices[0], message: { role: 'assistant', content: null } }]
      }
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(invalidResponse)
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Invalid OpenAI response: no message content found')
    })
  })

  describe('Error Handling', () => {
    test('should handle 400 invalid request error', async () => {
      const service = new OpenAIService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: jest.fn().mockResolvedValue({
          error: {
            message: 'Invalid model specified',
            type: 'invalid_request_error',
            code: 'model_not_found'
          }
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Invalid request: Invalid model specified')
    })

    test('should handle 401 authentication error', async () => {
      const service = new OpenAIService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: jest.fn().mockResolvedValue({
          error: {
            message: 'Invalid API key',
            type: 'invalid_request_error'
          }
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Authentication failed: Invalid API key')
    })

    test('should handle 404 model not found error', async () => {
      const service = new OpenAIService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: jest.fn().mockResolvedValue({
          error: {
            message: 'Model not found',
            type: 'invalid_request_error'
          }
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('Model not found: Model not found')
    })

    test('should handle 429 rate limit error with retry-after', async () => {
      const service = new OpenAIService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        headers: {
          get: (name: string) => name === 'retry-after' ? '60' : null
        },
        json: jest.fn().mockResolvedValue({
          error: {
            message: 'Rate limit exceeded',
            type: 'rate_limit_error'
          }
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      try {
        await service.generateResponse(request)
      } catch (error) {
        expect(error).toBeInstanceOf(LLMError)
        expect(error.message).toContain('Rate limit exceeded')
        expect((error as any).retryAfter).toBe(60)
        expect((error as LLMError).retryable).toBe(true)
      }
    })

    test('should handle 500 server errors as retryable', async () => {
      const service = new OpenAIService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: jest.fn().mockResolvedValue({
          error: {
            message: 'Internal server error',
            type: 'server_error'
          }
        })
      })

      const request: LLMRequest = { prompt: 'Test prompt' }

      try {
        await service.generateResponse(request)
      } catch (error) {
        expect(error).toBeInstanceOf(LLMError)
        expect(error.message).toContain('OpenAI server error: Internal server error')
        expect((error as LLMError).retryable).toBe(true)
        expect((error as LLMError).statusCode).toBe(500)
      }
    })

    test('should handle network errors', async () => {
      const service = new OpenAIService(validConfig)
      
      mockFetch.mockRejectedValue(new Error('Network error'))

      const request: LLMRequest = { prompt: 'Test prompt' }

      await expect(service.generateResponse(request)).rejects.toThrow(LLMError)
      await expect(service.generateResponse(request)).rejects.toThrow('OpenAI API call failed: Network error')
    })
  })

  describe('testConnection', () => {
    test('should return true for successful connection', async () => {
      const service = new OpenAIService(validConfig)
      
      mockFetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({
          choices: [{
            message: { content: 'Test', role: 'assistant' },
            finish_reason: 'stop',
            index: 0
          }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 }
        })
      })

      const result = await service.testConnection()
      
      expect(result).toBe(true)
    })

    test('should return false for failed connection', async () => {
      const service = new OpenAIService(validConfig)
      
      mockFetch.mockRejectedValue(new Error('Connection failed'))

      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation()
      const result = await service.testConnection()
      
      expect(result).toBe(false)
      expect(consoleSpy).toHaveBeenCalledWith('OpenAI connection test failed:', expect.any(Error))
      consoleSpy.mockRestore()
    })
  })

  describe('Configuration', () => {
    test('should return safe configuration', () => {
      const service = new OpenAIService(validConfig)
      const config = service.getConfiguration()
      
      expect(config).toEqual({
        provider: 'openai',
        endpoint: validConfig.endpoint,
        model: validConfig.model,
        temperature: validConfig.temperature,
        maxTokens: validConfig.maxTokens
      })
      
      // Ensure API key is not included
      expect(config).not.toHaveProperty('apiKey')
    })

    test('should update configuration successfully', () => {
      const service = new OpenAIService(validConfig)
      
      service.updateConfiguration({
        temperature: 0.9,
        maxTokens: 2000
      })
      
      const config = service.getConfiguration()
      expect(config.temperature).toBe(0.9)
      expect(config.maxTokens).toBe(2000)
      expect(config.model).toBe(validConfig.model) // Should preserve existing
    })
  })
}) 