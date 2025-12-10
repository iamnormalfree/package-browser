import type { 
  AIParsingInput, 
  AIParsingResult, 
  LLMConfig,
  LLMProvider,
  ParsedPackageCandidate,
  MortgagePackage
} from '../utils/types'
import { AIParsingInputSchema } from '../utils/types'
import { promptBuilder } from './PromptBuilder'
import type { ILLMService } from './LLMService'
import { RuleBasedParser } from './RuleBasedParser'
import { PackageValidator } from './PackageValidator'
import type { PromptBuilder } from './PromptBuilder'
import { LLMServiceFactory } from './LLMServiceFactory'
import { messageClassificationService } from '../services/MessageClassificationService'
import type { MessageClassification } from '../utils/types'

// Chrome extension API types
/// <reference types="chrome"/>
import {
  TEXT_PROCESSING,
  LLM_CONFIG,
  CONFIDENCE_SCORES,
  MOCK_TIMING,
  STORAGE_KEYS,
  API_ENDPOINTS,
  DEFAULT_MODELS,
  HTTP,
  REGEX_PATTERNS,
  ERROR_MESSAGES,
  LOG_MESSAGES,
  MOCK_PACKAGES,
  PROPERTY_TYPES,
  PACKAGE_TEMPLATES
} from '../config/constants'

// TypeScript interfaces for proper typing
interface ValidationError {
  message: string;
  code?: string;
  path?: (string | number)[];
}

interface ValidationResult {
  success: boolean;
  error?: {
    issues: ValidationError[];
  };
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

interface HuggingFaceResponse {
  generated_text?: string;
  0?: {
    generated_text: string;
  };
}

interface ParsedLLMResponse {
  detectedBank?: string;
  confidence?: number;
  packages?: unknown[];
  bankName?: string;
  packageName?: string;
  [key: string]: unknown;
}

interface ParseResult {
  packages: ParsedPackageCandidate[];
  detectedBank?: string;
  confidence?: number;
}

interface EmergencyParseResult {
  packages: ParsedPackageCandidate[];
}

// Chrome storage type definitions
interface ChromeStorageSettings {
  llmProvider?: LLMProvider;
  llmApiKey?: string;
  llmEndpoint?: string;
  llmModel?: string;
}

interface ChromeStorageDebugData {
  [STORAGE_KEYS.LAST_RAW_RESPONSE]?: string;
  lastParseError?: string;
}

export class AIParser {
  private llmService?: ILLMService
  private ruleBasedParser?: RuleBasedParser
  private packageValidator?: PackageValidator
  private promptBuilderService?: PromptBuilder
  private config: LLMConfig | null = null
  private isInitialized = false

  constructor(
    llmService?: ILLMService,
    ruleBasedParser?: RuleBasedParser,
    packageValidator?: PackageValidator,
    promptBuilderService?: PromptBuilder
  ) {
    this.llmService = llmService
    this.ruleBasedParser = ruleBasedParser
    this.packageValidator = packageValidator
    this.promptBuilderService = promptBuilderService
  }

  /**
   * Initialize the AI Parser with LLM configuration
   * 
   * PUBLIC API - This method is part of the stable public interface
   * and is maintained for backward compatibility.
   * 
   * @returns Promise that resolves when initialization is complete
   */
  async initialize(): Promise<void> {
    try {
      // Load configuration from Chrome storage
      const settings = await chrome.storage.sync.get([
        STORAGE_KEYS.LLM_PROVIDER,
        STORAGE_KEYS.LLM_API_KEY, 
        STORAGE_KEYS.LLM_ENDPOINT,
        STORAGE_KEYS.LLM_MODEL
      ]) as ChromeStorageSettings

      // Default to mock mode if no configuration
      if (!settings.llmProvider || !settings.llmApiKey) {
        console.log(LOG_MESSAGES.NO_LLM_CONFIG)
        console.log(LOG_MESSAGES.LLM_PROVIDER, settings.llmProvider)
        console.log(LOG_MESSAGES.API_KEY_PRESENT, !!settings.llmApiKey)
        this.isInitialized = true
        return
      }

      this.config = {
        provider: settings.llmProvider as LLMProvider,
        apiKey: settings.llmApiKey,
        endpoint: settings.llmEndpoint,
        model: settings.llmModel || this.getDefaultModel(settings.llmProvider),
        temperature: LLM_CONFIG.DEFAULT_TEMPERATURE, // Low temperature for consistent extraction
        maxTokens: LLM_CONFIG.DEFAULT_MAX_TOKENS // Increased to handle multiple packages
      }

      // Initialize message classification service
      await messageClassificationService.initialize()

      this.isInitialized = true
      console.log(`${LOG_MESSAGES.INITIALIZED_WITH} ${this.config.provider} (with message classification)`)
    } catch (error) {
      console.error(LOG_MESSAGES.INIT_FAILED, error)
      this.isInitialized = true // Allow mock mode
    }
  }

  /**
   * Parse WhatsApp text and extract mortgage package information
   * 
   * PUBLIC API - This method is part of the stable public interface
   * and is maintained for backward compatibility.
   * 
   * @param input The input text and banker alias for parsing.
   * @returns A promise that resolves with the parsing result.
   */
  async parseWhatsAppText(input: AIParsingInput): Promise<AIParsingResult> {
    const startTime = Date.now()

    try {
      // Validate input
      const validation = AIParsingInputSchema.safeParse(input) as ValidationResult
      if (!validation.success) {
        return {
          success: false,
          packages: [],
          error: `Invalid input: ${validation.error!.issues.map((e: ValidationError) => e.message).join(', ')}`,
          processingTime: Date.now() - startTime
        }
      }

      if (!this.isInitialized) {
        await this.initialize()
      }

      // Pre-process text for performance - truncate if too long
      const processedText = this.preprocessText(input.whatsappText)
      const optimizedInput = { ...input, whatsappText: processedText }

      // NEW: Classify message to determine optimal parsing strategy
      let messageClassification: MessageClassification | null = null
      try {
        messageClassification = messageClassificationService.classifyMessage(
          optimizedInput.whatsappText, 
          optimizedInput.bankerAlias
        )
        console.log(`Message classified as: ${messageClassification.primaryType} (confidence: ${messageClassification.confidence})`)
        console.log(`Suggested parser: ${messageClassification.suggestedParser}`)
      } catch (error) {
        console.warn('Message classification failed, proceeding with default strategy:', error)
      }

      // Attempt parsing based on classification or fallback to rule-based first
      const shouldTryRuleBased = !messageClassification || 
        messageClassification.suggestedParser === 'rule_based' ||
        messageClassification.tags.structure === 'structured'

      const rulePackages = (shouldTryRuleBased && this.ruleBasedParser) ? 
        this.ruleBasedParser.parse(optimizedInput.whatsappText, optimizedInput.bankerAlias) :
        []
      
      if (rulePackages.length > 0) {
        console.log(`${LOG_MESSAGES.RULE_BASED_SUCCESS} ${rulePackages.length} ${LOG_MESSAGES.SKIPPING_LLM}`)
        
        // Sanitize rule-based packages using injected service (no fallback needed)
        const sanitizedRulePackages = rulePackages.map(pkg => ({
          ...pkg,
          extractedData: this.packageValidator ? 
            this.packageValidator.sanitizePackage(pkg.extractedData as Record<string, unknown>) :
            pkg.extractedData // No fallback sanitization if service not injected
        }))
        
        return {
          success: true,
          packages: sanitizedRulePackages,
          detectedBank: optimizedInput.bankerAlias,
          bankConfidence: CONFIDENCE_SCORES.RULE_BASED,
          processingTime: Date.now() - startTime,
          messageClassification
        }
      }

      // Use mock parsing if no real LLM configured
      if (!this.config) {
        return this.mockParsing(optimizedInput, startTime)
      }

      // Real LLM parsing
      return await this.performLLMParsing(optimizedInput, startTime)

    } catch (error) {
      console.error('Error in parseWhatsAppText:', error)
      return {
        success: false,
        packages: [],
        error: error instanceof Error ? error.message : ERROR_MESSAGES.UNKNOWN_PARSING_ERROR,
        processingTime: Date.now() - startTime
      }
    }
  }

  /**
   * Preprocess text for optimal performance
   */
  private preprocessText(text: string): string {
    // Normalise whitespace but KEEP line breaks (required for rule-based parser)
    let processed = text
      .replace(new RegExp(REGEX_PATTERNS.WHITESPACE_COLLAPSE, 'g'), ' ') // Collapse only spaces/tabs
      .replace(new RegExp(REGEX_PATTERNS.BLANK_LINES, 'g'), '\n')      // Collapse multiple blank lines
      .trim()
     
     // Truncate if too long (keep first chars to handle multiple packages)
     if (processed.length > TEXT_PROCESSING.MAX_LENGTH) {
       console.log(`${LOG_MESSAGES.TEXT_TRUNCATED} ${processed.length} ${LOG_MESSAGES.TO_CHARS}`)
       processed = processed.substring(0, TEXT_PROCESSING.MAX_LENGTH) + TEXT_PROCESSING.TRUNCATION_SUFFIX
     }

     return processed
   }

  /**
   * Perform actual LLM parsing (OpenAI or HuggingFace)
   */
  private async performLLMParsing(input: AIParsingInput, startTime: number): Promise<AIParsingResult> {
    if (!this.config) {
      throw new Error(ERROR_MESSAGES.NO_LLM_CONFIG)
    }

    // Get learning service suggestions (non-blocking for performance)
    const bankSuggestions: string[] = []
    // Skip learning suggestions for faster initial response - can be added later if needed

    const prompt = await this.buildPrompt(input.whatsappText, input.bankerAlias, bankSuggestions)
    
    try {
      let response: string

      // Use injected LLM service if available, otherwise fall back to provider-specific calls
      if (this.llmService) {
        const llmResponse = await this.llmService.generateResponse({ prompt, temperature: this.config.temperature, maxTokens: this.config.maxTokens })
        response = llmResponse.content
      } else {
        // Fallback to original provider-specific logic
        if (this.config.provider === 'openai') {
          response = await this.callOpenAI(prompt)
        } else if (this.config.provider === 'huggingface') {
          response = await this.callHuggingFace(prompt)
        } else {
          throw new Error(`Unsupported LLM provider: ${this.config.provider}`)
        }
      }

      // Parse and validate LLM response
      const parseResult = this.parseLLMResponse(response)

      return {
        success: true,
        packages: parseResult.packages,
        detectedBank: parseResult.detectedBank,
        bankConfidence: parseResult.confidence,
        processingTime: Date.now() - startTime
      }

    } catch (error) {
      console.error('LLM parsing error:', error)
      // Fallback to mock parsing
      console.log(LOG_MESSAGES.FALLBACK_TO_MOCK)
      return this.mockParsing(input, startTime)
    }
  }

  /**
   * Call OpenAI API
   */
  private async callOpenAI(prompt: string): Promise<string> {
    if (!this.config) throw new Error(ERROR_MESSAGES.NO_CONFIG_AVAILABLE)

    const endpoint = this.config.endpoint || API_ENDPOINTS.OPENAI_CHAT
    
    const response = await fetch(endpoint, {
      method: HTTP.METHOD_POST,
      headers: {
        'Content-Type': HTTP.CONTENT_TYPE_JSON,
        'Authorization': `${HTTP.BEARER_PREFIX}${this.config.apiKey}`
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: [
          { role: 'user', content: prompt }
        ],
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens
      })
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`)
    }

    const data = await response.json() as OpenAIResponse
    return data.choices[LLM_CONFIG.CHOICE_INDEX]?.message?.content || ''
  }

  /**
   * Call HuggingFace API
   */
  private async callHuggingFace(prompt: string): Promise<string> {
    if (!this.config) throw new Error(ERROR_MESSAGES.NO_CONFIG_AVAILABLE)

    const endpoint = this.config.endpoint || `${API_ENDPOINTS.HUGGINGFACE_INFERENCE}${this.config.model}`
    
    const response = await fetch(endpoint, {
      method: HTTP.METHOD_POST,
      headers: {
        'Content-Type': HTTP.CONTENT_TYPE_JSON,
        'Authorization': `${HTTP.BEARER_PREFIX}${this.config.apiKey}`
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          temperature: this.config.temperature,
          max_new_tokens: this.config.maxTokens
        }
      })
    })

    if (!response.ok) {
      throw new Error(`HuggingFace API error: ${response.status} ${response.statusText}`)
    }

    const data = await response.json() as HuggingFaceResponse | HuggingFaceResponse[]
    if (Array.isArray(data)) {
      return data[LLM_CONFIG.CHOICE_INDEX]?.generated_text || ''
    }
    return data.generated_text || ''
  }

  /**
   * Parse LLM response and extract structured data with bank detection
   */
  private parseLLMResponse(response: string): ParseResult {
    chrome.storage.local.set({ [STORAGE_KEYS.LAST_RAW_RESPONSE]: response } as ChromeStorageDebugData).catch(() => {}) // Store for debugging

    try {
      console.log(LOG_MESSAGES.RAW_LLM_RESPONSE, response.substring(0, TEXT_PROCESSING.LOG_PREVIEW_LENGTH) + TEXT_PROCESSING.TRUNCATION_SUFFIX)
      
      // Step 1: Clean up the response extensively
      const cleanResponse = response
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .replace(/^\s*#+.*$/gm, '') // Remove markdown headers
        .replace(/^\s*\*.*$/gm, '') // Remove bullet points
        .trim()
      
      console.log('Cleaned response:', cleanResponse.substring(0, 200) + '...')
      
      // Step 2: Try multiple approaches to find JSON
      let jsonString = ''
      let parsed: ParsedLLMResponse | null = null
      
      // Approach 1: Find complete JSON object
      const jsonStart = cleanResponse.indexOf('{')
      let jsonEnd = -1
      
      if (jsonStart !== -1) {
        // Find matching closing brace
        let braceCount = 0
        for (let i = jsonStart; i < cleanResponse.length; i++) {
          if (cleanResponse[i] === '{') braceCount++
          if (cleanResponse[i] === '}') {
            braceCount--
            if (braceCount === 0) {
              jsonEnd = i
              break
            }
          }
        }
        
        if (jsonEnd !== -1) {
          jsonString = cleanResponse.substring(jsonStart, jsonEnd + 1)
          console.log('Found JSON bounds:', jsonString.substring(0, 100) + '...')
          
          // Try to parse the extracted JSON
          parsed = this.attemptJsonParse(jsonString)
        }
      }
      
      // Approach 2: If first approach failed, try regex extraction
      if (!parsed) {
        const regexPatterns = [
          /\{[^{}]*"detectedBank"[^{}]*"packages"[^{}]*\[[^\]]*\][^{}]*\}/gs,
          /\{[^{}]*"packages"[^{}]*\[[^\]]*\][^{}]*\}/gs,
          /\{[\s\S]*?\}/g
        ]
        
        for (const pattern of regexPatterns) {
          const matches = cleanResponse.match(pattern)
          if (matches && matches.length > 0) {
            for (const match of matches) {
              parsed = this.attemptJsonParse(match)
              if (parsed) {
                console.log('JSON extracted via regex pattern')
                break
              }
            }
            if (parsed) break
          }
        }
      }
      
      // Step 3: If still no valid JSON, try emergency extraction
      if (!parsed) {
        console.warn('All JSON parsing attempts failed, trying emergency extraction')
        console.warn('Failed response sample:', response.substring(0, 300))
        return this.extractPackagesFromBrokenJson(response)
      }
      
      // Step 4: Process the parsed JSON
      console.log('Successfully parsed JSON, processing...', JSON.stringify(parsed).substring(0, 200))
      const result = this.processValidJson(parsed)
      console.log(`Processed ${result.packages.length} packages from valid JSON`)
      return result
      
    } catch (error) {
      console.error('Critical error in parseLLMResponse:', error)
      chrome.storage.local.set({ lastParseError: (error as Error).message } as ChromeStorageDebugData).catch(() => {})
      return this.extractPackagesFromBrokenJson(response)
    }
  }

  /**
   * Attempt to parse JSON with multiple fix strategies
   */
  private attemptJsonParse(jsonString: string): ParsedLLMResponse | null {
    console.log('Attempting to parse JSON string of length:', jsonString.length)
    console.log('JSON string content:', jsonString)

    // Strategy 1: Parse as-is
    try {
      console.log('Trying strategy 1: Direct JSON parse')
      return JSON.parse(jsonString)
    } catch (error) {
      console.log('Direct JSON parse failed:', error)
    }
    
    // Strategy 2: Fix common issues
    try {
      console.log('Trying strategy 2: Fixing common issues')
      const fixedJson = jsonString
        // Remove trailing commas
        .replace(/,(\s*[}\]])/g, '$1')
        // Fix missing commas between objects
        .replace(/}(\s*){/g, '},$1{')
        // Fix missing commas between array elements  
        .replace(/](\s*)\[/g, '],$1[')
        // Fix missing commas after values
        .replace(/("(?:[^"\\]|\\.)*"|\d+(?:\.\d+)?|true|false|null)(\s+)("(?:[^"\\]|\\.)*"|\d+(?:\.\d+)?|true|false|null|\{|\[)/g, '$1,$2$3')
        // Fix unquoted keys
        .replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":')
        // Fix single quotes to double quotes
        .replace(/'/g, '"')
        // Remove comments
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '')
        
      console.log('Fixed JSON string for strategy 2:', fixedJson)
      return JSON.parse(fixedJson)
    } catch (error) {
      console.log('Fixed JSON parse failed:', error)
    }
    
    // Strategy 3: Try to repair specific structural issues
    try {
      console.log('Trying strategy 3: Repairing specific structural issues')
      let repairedJson = jsonString
      
      // Ensure proper array syntax
      repairedJson = repairedJson.replace(/\[\s*([^[\]]+)\s*\]/g, (match, content) => {
        // If content doesn't look like proper array elements, try to fix
        if (!content.includes(',') && content.includes('}') && content.includes('{')) {
          // Multiple objects without commas
          return '[' + content.replace(/}\s*{/g, '},{') + ']'
        }
        return match
      })
      
      // Fix incomplete objects
      if (repairedJson.endsWith(',')) {
        repairedJson = repairedJson.slice(0, -1)
      }
      
      // Ensure proper closing
      const openBraces = (repairedJson.match(/\{/g) || []).length
      const closeBraces = (repairedJson.match(/\}/g) || []).length
      if (openBraces > closeBraces) {
        repairedJson += '}'.repeat(openBraces - closeBraces)
      }
      
      const openBrackets = (repairedJson.match(/\[/g) || []).length
      const closeBrackets = (repairedJson.match(/\]/g) || []).length
      if (openBrackets > closeBrackets) {
        repairedJson += ']'.repeat(openBrackets - closeBrackets)
      }
      
      console.log('Repaired JSON string for strategy 3:', repairedJson)
      return JSON.parse(repairedJson)
    } catch (error) {
      console.log('Repaired JSON parse failed:', error)
    }
    
    return null
  }

  /**
   * Process valid JSON into expected format
   */
  private processValidJson(parsed: ParsedLLMResponse): ParseResult {
    // Handle new format with bank detection
    if (parsed.detectedBank && parsed.packages) {
      return {
        detectedBank: parsed.detectedBank,
        confidence: parsed.confidence || 0.8,
        packages: this.validatePackages(parsed.packages).map((pkg: Partial<MortgagePackage>) => ({
          confidence: parsed.confidence || 0.8,
          extractedData: pkg,
          matchedRecords: [],
          rawExtraction: JSON.stringify(pkg, null, 2)
        }))
      }
    }
    
    // Handle array of packages
    if (Array.isArray(parsed)) {
      return {
        packages: this.validatePackages(parsed).map((pkg: Partial<MortgagePackage>) => ({
          confidence: 0.8,
          extractedData: pkg,
          matchedRecords: [],
          rawExtraction: JSON.stringify(pkg, null, 2)
        }))
      }
    }
    
    // Handle single package object
    if (parsed.bankName || parsed.packageName) {
      const sanitizedData = this.packageValidator ? 
        this.packageValidator.sanitizePackage(parsed) :
        parsed as Partial<MortgagePackage>
      
      return {
        packages: [{
          confidence: 0.8,
          extractedData: sanitizedData,
          matchedRecords: [],
          rawExtraction: JSON.stringify(parsed, null, 2)
        }]
      }
    }
    
    console.warn('Parsed JSON does not match expected format:', parsed)
    return { packages: [] }
  }

  /**
   * Validate and sanitize package data
   */
  private validatePackages(packages: unknown[]): Partial<MortgagePackage>[] {
    return packages
      .filter((pkg): pkg is Record<string, unknown> => pkg !== null && typeof pkg === 'object' && !Array.isArray(pkg))
      .map(pkg => this.packageValidator ? this.packageValidator.sanitizePackage(pkg) : pkg as Partial<MortgagePackage>)
      .filter(pkg => pkg.bankName || pkg.packageName) // Must have at least one key field
  }



  /**
   * Last resort: try to extract package data from broken JSON
   */
  private extractPackagesFromBrokenJson(response: string): EmergencyParseResult {
    console.log('Attempting to extract packages from broken JSON...')
    console.log('Raw response for emergency extraction:', response.substring(0, 500))
    
    const packages: ParsedPackageCandidate[] = []
    
    // Try to extract multiple packages using more comprehensive patterns
    const bankNameMatches = response.match(/"bankName"\s*:\s*"([^"]+)"/gi) || []
    const packageNameMatches = response.match(/"packageName"\s*:\s*"([^"]+)"/gi) || []
    
    // If we found multiple packages, try to extract them all
    const packageCount = Math.max(bankNameMatches.length, packageNameMatches.length)
    
    if (packageCount > 0) {
      console.log(`Found ${packageCount} potential packages in broken JSON`)
      
      for (let i = 0; i < packageCount; i++) {
        // Extract data for this package index
        const bankNameMatch = bankNameMatches[i]?.match(/"([^"]+)"/)?.[1]
        const packageNameMatch = packageNameMatches[i]?.match(/"([^"]+)"/)?.[1]
        
        if (bankNameMatch || packageNameMatch) {
          const extractedData: Partial<MortgagePackage> = {
            bankName: bankNameMatch || 'UOB',
            packageName: packageNameMatch || `Package ${i + 1}`,
            remarks: 'Extracted from partially malformed response'
          }
          
          packages.push({
            confidence: 0.6, // Lower confidence for emergency extraction
            extractedData,
            matchedRecords: [],
            rawExtraction: `Emergency extraction ${i + 1}: ${JSON.stringify(extractedData, null, 2)}`
          })
        }
      }
    } else {
      // Fallback to single package extraction
      const bankNameMatch = response.match(/"bankName"\s*:\s*"([^"]+)"/i)
      const packageNameMatch = response.match(/"packageName"\s*:\s*"([^"]+)"/i)
      
      if (bankNameMatch && packageNameMatch) {
        const extractedData: Partial<MortgagePackage> = {
          bankName: bankNameMatch[1],
          packageName: packageNameMatch[1],
          remarks: 'Single package emergency extraction'
        }
        
        packages.push({
          confidence: 0.6,
          extractedData,
          matchedRecords: [],
          rawExtraction: `Emergency extraction: ${JSON.stringify(extractedData, null, 2)}`
        })
      }
    }
    
    console.log(`Emergency extraction completed: ${packages.length} packages extracted`)
    return { packages }
  }

  /**
   * Mock parsing for development/testing
   */
  private mockParsing(input: AIParsingInput, startTime: number): Promise<AIParsingResult> {
    console.log(LOG_MESSAGES.USING_MOCK, input.bankerAlias)
    
    // Simulate processing delay
    const delay = Math.random() * MOCK_TIMING.MAX_DELAY + MOCK_TIMING.MIN_DELAY // 500-1500ms

    return new Promise(resolve => {
      setTimeout(() => {
        const mockPackages: ParsedPackageCandidate[] = [
          {
            confidence: CONFIDENCE_SCORES.MOCK_PRIMARY,
            extractedData: {
              bankName: input.bankerAlias,
              packageName: `${input.bankerAlias} ${PACKAGE_TEMPLATES.HOME_LOAN}`,
              lockInPeriod: MOCK_PACKAGES.PRIMARY.LOCK_IN_PERIOD,
              minLoanAmount: MOCK_PACKAGES.PRIMARY.MIN_LOAN_AMOUNT,
              year1Interest: MOCK_PACKAGES.PRIMARY.YEAR1_INTEREST,
              year1InterestType: PACKAGE_TEMPLATES.FIXED_TYPE,
              year2Interest: MOCK_PACKAGES.PRIMARY.YEAR2_INTEREST,
              year2InterestType: PACKAGE_TEMPLATES.FIXED_TYPE,
              year3Interest: MOCK_PACKAGES.PRIMARY.YEAR3_INTEREST,
              year3InterestType: PACKAGE_TEMPLATES.FIXED_TYPE,
              thereafterInterest: MOCK_PACKAGES.PRIMARY.THEREAFTER_INTEREST,
              thereafterInterestType: PACKAGE_TEMPLATES.THEREAFTER_TYPE,
              legalSubsidy: true,
              refFeeNew: MOCK_PACKAGES.PRIMARY.REF_FEE_NEW,
              refFeeRefinance: MOCK_PACKAGES.PRIMARY.REF_FEE_REFINANCE,
              remarks: PACKAGE_TEMPLATES.FREE_LEGAL,
              ownershipType: [...PROPERTY_TYPES.OWNERSHIP],
              propertyType: [...PROPERTY_TYPES.PROPERTY],
              loanType: [...PROPERTY_TYPES.LOAN],
              rateType: [...PROPERTY_TYPES.RATE],
              rateMethod: [...PROPERTY_TYPES.RATE_METHOD]
            },
            matchedRecords: [],
            rawExtraction: `Package found: ${input.bankerAlias} promotional rates`
          },
          {
            confidence: CONFIDENCE_SCORES.MOCK_SECONDARY,
            extractedData: {
              bankName: input.bankerAlias,
              packageName: `${input.bankerAlias} ${PACKAGE_TEMPLATES.PRIME_PACKAGE}`,
              lockInPeriod: MOCK_PACKAGES.SECONDARY.LOCK_IN_PERIOD,
              minLoanAmount: MOCK_PACKAGES.SECONDARY.MIN_LOAN_AMOUNT,
              year1Interest: MOCK_PACKAGES.SECONDARY.YEAR1_INTEREST,
              year1InterestType: PACKAGE_TEMPLATES.FIXED_TYPE,
              year2Interest: MOCK_PACKAGES.SECONDARY.YEAR2_INTEREST,
              year2InterestType: PACKAGE_TEMPLATES.FIXED_TYPE,
              thereafterInterest: MOCK_PACKAGES.SECONDARY.THEREAFTER_INTEREST,
              thereafterInterestType: PACKAGE_TEMPLATES.THEREAFTER_TYPE_ALT,
              legalSubsidy: false,
              refFeeNew: MOCK_PACKAGES.SECONDARY.REF_FEE_NEW,
              refFeeRefinance: MOCK_PACKAGES.SECONDARY.REF_FEE_REFINANCE,
              remarks: PACKAGE_TEMPLATES.MIN_INCOME,
              ownershipType: ['Private'],
              propertyType: ['New'],
              loanType: ['Purchase'],
              rateType: [...PROPERTY_TYPES.RATE],
              rateMethod: [...PROPERTY_TYPES.RATE_METHOD]
            },
            matchedRecords: [],
            rawExtraction: `${PACKAGE_TEMPLATES.SECONDARY_PACKAGE} ${input.bankerAlias} ${PACKAGE_TEMPLATES.PREMIUM_OFFERING}`
          }
        ]

        resolve({
          success: true,
          packages: mockPackages,
          detectedBank: input.bankerAlias,
          bankConfidence: CONFIDENCE_SCORES.HIGH, // High confidence since user selected the bank
          processingTime: Date.now() - startTime
        })
      }, delay)
    })
  }



  /**
   * Get the default model for a given LLM provider
   */
  private getDefaultModel(provider: LLMProvider): string {
    if (provider === 'openai') {
      return DEFAULT_MODELS.OPENAI
    } else if (provider === 'huggingface') {
      return DEFAULT_MODELS.HUGGINGFACE
    }
    return DEFAULT_MODELS.OPENAI // fallback
  }

  /**
   * Build comprehensive AI prompt with domain knowledge using DomainKnowledgeService
   */
  private async buildPrompt(whatsappText: string, bankerAlias: string, bankSuggestions: string[]): Promise<string> {
    // Use injected service if available, otherwise fall back to global instance
    const builder = this.promptBuilderService || promptBuilder
    return builder.buildPrompt(whatsappText, bankerAlias, bankSuggestions)
  }
}

// Factory function to create properly configured AIParser instance
async function createAIParser(): Promise<AIParser> {
  const llmService = await LLMServiceFactory.createFromSettings()
  const ruleBasedParser = new RuleBasedParser()
  const packageValidator = new PackageValidator()
  
  return new AIParser(
    llmService,
    ruleBasedParser,
    packageValidator,
    promptBuilder
  )
}

// Create singleton instance with lazy initialization
let _aiParserInstance: AIParser | null = null

export const getAIParser = async (): Promise<AIParser> => {
  if (!_aiParserInstance) {
    _aiParserInstance = await createAIParser()
  }
  return _aiParserInstance
}

// For backward compatibility, export a promise that resolves to the instance
export const aiParser = createAIParser()

// Export factory function for dependency injection scenarios
export { createAIParser } 