import type { 
  AIParsingInput, 
  AIParsingResult, 
  LLMConfig,
  LLMProvider,
  ParsedPackageCandidate,
  MortgagePackage
} from '../utils/types'
import { AIParsingInputSchema } from '../utils/types'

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
  private config: LLMConfig | null = null
  private isInitialized = false

  /**
   * Initialize the AI Parser with LLM configuration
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

      this.isInitialized = true
      console.log(`${LOG_MESSAGES.INITIALIZED_WITH} ${this.config.provider}`)
    } catch (error) {
      console.error(LOG_MESSAGES.INIT_FAILED, error)
      this.isInitialized = true // Allow mock mode
    }
  }

  /**
   * Parse WhatsApp text and extract mortgage package information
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

      // NEW: Attempt fast rule-based extraction first (handles Pte/HDB split lines)
      const rulePackages = this.ruleBasedParse(optimizedInput.whatsappText, optimizedInput.bankerAlias)
      if (rulePackages.length > 0) {
        console.log(`${LOG_MESSAGES.RULE_BASED_SUCCESS} ${rulePackages.length} ${LOG_MESSAGES.SKIPPING_LLM}`)
        return {
          success: true,
          packages: rulePackages,
          detectedBank: optimizedInput.bankerAlias,
          bankConfidence: CONFIDENCE_SCORES.RULE_BASED,
          processingTime: Date.now() - startTime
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

    const prompt = this.buildPrompt(input.whatsappText, input.bankerAlias, bankSuggestions)
    
    try {
      let response: string

      if (this.config.provider === 'openai') {
        response = await this.callOpenAI(prompt)
      } else if (this.config.provider === 'huggingface') {
        response = await this.callHuggingFace(prompt)
      } else {
        throw new Error(`Unsupported LLM provider: ${this.config.provider}`)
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
      return {
        packages: [{
          confidence: 0.8,
          extractedData: this.sanitizePackage(parsed),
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
      .map(pkg => this.sanitizePackage(pkg))
      .filter(pkg => pkg.bankName || pkg.packageName) // Must have at least one key field
  }

  /**
   * Sanitize individual package data
   */
  private sanitizePackage(pkg: Record<string, unknown>): Partial<MortgagePackage> {
    const sanitized: Partial<MortgagePackage> = {}
    
    // String fields
    const stringFields = ['bankName', 'packageName', 'year1InterestType', 'year2InterestType', 
                         'year3InterestType', 'year4InterestType', 'year5InterestType', 
                         'thereafterInterestType', 'remarks', 'additionalInfo']
    
    for (const field of stringFields) {
      if (pkg[field] !== undefined && pkg[field] !== null) {
        (sanitized as Record<string, unknown>)[field] = String(pkg[field]).trim()
      }
    }
    
    // Number fields
    const numberFields = ['lockInPeriod', 'minLoanAmount', 'year1Interest', 'year2Interest',
                         'year3Interest', 'year4Interest', 'year5Interest', 'thereafterInterest',
                         'refFeeNew', 'refFeeRefinance']
    
    for (const field of numberFields) {
      if (pkg[field] !== undefined && pkg[field] !== null) {
        const num = Number(pkg[field])
        if (!isNaN(num) && isFinite(num)) {
          (sanitized as Record<string, unknown>)[field] = num
        }
      }
    }
    
    // Boolean field
    if (pkg.legalSubsidy !== undefined && pkg.legalSubsidy !== null) {
      sanitized.legalSubsidy = Boolean(pkg.legalSubsidy)
    }
    
    return sanitized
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
   * Quick rule-based extractor for simple rate-sheet style messages.
   * If it detects more than one package it returns them and skips the LLM entirely.
   * This handles lines like:
   *   3 years Fixed Flex
   *   Y1-3: 2.30% (Pte >500k / HDB >500k)
   *   - Free conversion after 12 months
   */
  private ruleBasedParse(text: string, bankerAlias: string): ParsedPackageCandidate[] {
    const results: ParsedPackageCandidate[] = []

    // Map key => mutable extraction object so we can update across multiple rate rows
    const pkgMap: Record<string, Partial<MortgagePackage>> = {}
    const featureMap: Record<string,string[]> = {}

    const lines = text.split(/\n+/).map(l=>l.trim()).filter(Boolean)

    let currentHeader = ''
    let currentLock: number | undefined
    let currentFeatures: string[] = []

    const pushSection = () => {
      // push all accumulated packages for this header
      Object.entries(pkgMap).forEach(([k, obj]) => {
        const remarks = [...(featureMap[k]||[]), ...(currentFeatures)].join(' | ')
        if(remarks) obj.remarks = remarks
        results.push({
          confidence: 0.7,
          extractedData: obj,
          matchedRecords: [],
          rawExtraction: k
        })
      })
      // reset maps for next section
      Object.keys(pkgMap).forEach(k=>delete pkgMap[k])
      Object.keys(featureMap).forEach(k=>delete featureMap[k])
    }

    const sectionHeader = (hdr:string, lock:number|undefined)=>{
      // before switching header push current section pkgs
      if(currentHeader) pushSection()
      currentHeader = hdr
      currentLock = lock
      currentFeatures = []
    }

    const yearRange = (label:string): number[] | 'thereafter' => {
      if(/thereafter/i.test(label)) return 'thereafter'
      const m = label.match(/^Y(\d+)(?:-(\d+))?$/i)
      if(!m) return []
      const start = parseInt(m[1])
      const end = m[2]?parseInt(m[2]):start
      const years:number[]=[]
      for(let y=start;y<=end;y++) years.push(y)
      return years
    }

    for(const rawLine of lines){
      const line = rawLine.trim()
      // headers
      let m = line.match(/^(\d+)\s+years?\s+(.+)$/i)
      if(m){
        sectionHeader(line, parseInt(m[1]))
        continue
      }
      m = line.match(/^Completed.*?\((\d+)\s*years?/i)
      if(m){
        sectionHeader(line, parseInt(m[1]))
        continue
      }
      // features bullets
      if(line.startsWith('-')){
        currentFeatures.push(line.replace(/^-\s*/,''))
        continue
      }
      // rate lines
      m = line.match(/^(Y\d+(?:-\d+)?|Thereafter):\s*([^()]*)\(([^)]+)\)/i)
      if(!m) continue
      const yearLabel = m[1]
      const rateText = m[2].trim()
      const segments = m[3].split(/\s*\/\s*/)

      const yrs = yearRange(yearLabel)
      const isFloating = /SORA|Board/i.test(rateText)
      const numericMatch = rateText.match(/([\d.]+)%/)
      const numericRate = numericMatch? parseFloat(numericMatch[1]):undefined

      let lastType: 'Private'|'HDB' = 'Private'
      for(const seg of segments){
        const sm = seg.match(/(Pte|Private|HDB)?\s*>\s*([\d.]+)(k|m)?/i)
        if(!sm) continue
        let pKeyword = sm[1]
        if(!pKeyword) pKeyword = lastType==='Private'? 'HDB':'Pte'
        const propType = /hdb/i.test(pKeyword!)? 'HDB':'Private'
        lastType = propType
        const minRaw = parseFloat(sm[2])
        const unit = (sm[3]||'k').toLowerCase()
        const minLoan = minRaw * (unit==='m'?1_000_000:1_000)

        const key = `${currentHeader}|${propType}|${minLoan}`
        if(!pkgMap[key]){
          pkgMap[key]={
            bankName: bankerAlias,
            packageName: `${currentHeader} - ${propType} >${minRaw}${unit}`,
            lockInPeriod: currentLock,
            minLoanAmount: minLoan,
            ownershipType: [propType]
          }
          featureMap[key]=[]
        }
        // apply rate to years
        const pkg = pkgMap[key]
        const applyRateToYear = (yr: number) => {
          const field = `year${yr}Interest${isFloating ? 'Type' : ''}`;
          (pkg as Record<string, unknown>)[field] = isFloating ? rateText : (numericRate ?? 0);
          if(!isFloating) (pkg as Record<string, unknown>)[`year${yr}InterestType`] = 'Fixed';
        }
        if(!Array.isArray(yrs)){
          if(isFloating){
            (pkg as Record<string, unknown>).thereafterInterestType = rateText;
          }else{
            (pkg as Record<string, unknown>).thereafterInterest = numericRate ?? 0;
            (pkg as Record<string, unknown>).thereafterInterestType = 'Fixed';
          }
        }else{
          (yrs as number[]).forEach(applyRateToYear)
        }
      }
    }
    // push remaining section packages
    if(currentHeader) pushSection()

    return results
  }

  /**
   * Get default model for LLM provider
   */
  private getDefaultModel(provider: LLMProvider): string {
    switch (provider) {
      case 'openai':
        return DEFAULT_MODELS.OPENAI
      case 'huggingface':
        return DEFAULT_MODELS.HUGGINGFACE
      default:
        return DEFAULT_MODELS.OPENAI
    }
  }

  /**
   * Build comprehensive AI prompt with domain knowledge
   */
  private buildPrompt(whatsappText: string, bankerAlias: string, bankSuggestions: string[]): string {
    const suggestionsText = bankSuggestions.length > 0 ? `\n\nADDITIONAL BANK SUGGESTIONS (based on historical patterns): ${bankSuggestions.join(', ')}` : '';
    
    // Get bank-specific features for the selected bank
    const bankSpecificFeatures = this.getBankSpecificFeatures(bankerAlias);
    
    return `You are an expert mortgage package analyzer for Singapore banks. Parse the following WhatsApp message from a mortgage banker and extract ALL mortgage packages mentioned. The message may contain multiple packages with different terms.

IMPORTANT CONTEXT:
- PRIMARY BANK HINT: This message is from a banker representing "${bankerAlias}" bank
- Since WhatsApp messages typically don't mention bank names explicitly, strongly consider "${bankerAlias}" as the most likely bank${suggestionsText}

🚨 MANDATORY REQUIREMENT: NEVER COMBINE PROPERTY TYPES IN ARRAYS!
📋 RULE: "Y1-3: 2.30% (Pte >500k / HDB >500k)" = EXTRACT AS 2 SEPARATE OBJECTS
🚫 FORBIDDEN: "ownershipType": ["Private", "HDB"] in same package
✅ REQUIRED: Create separate package objects for each property type

VIOLATION OF THIS RULE WILL RESULT IN PARSING FAILURE!

COMPREHENSIVE SINGAPORE BANKING DOMAIN KNOWLEDGE:
[Domain knowledge loaded from external configuration files]

SELECTED BANK FEATURES (${bankerAlias}):
${bankSpecificFeatures}

CRITICAL PARSING INSTRUCTIONS:
1. BANK DETECTION: 
   - PRIMARY: Use "${bankerAlias}" as the most likely bank (95% confidence unless contradicted)
   - SECONDARY: Look for specific product names, banker signatures, or explicit bank mentions
   - If uncertain between banks, default to "${bankerAlias}" rather than guessing

IMPORTANT: EACH UNIQUE COMBINATION = SEPARATE PACKAGE
Examples of how to count packages correctly:
- "Y1-3: 2.30% (Pte >500k / HDB >500k)" = 2 packages (one for Private, one for HDB)
- "Y1-3: 2.28% (Pte >300k / HDB >200k)" = 2 packages (different property types AND minimums)
- "5 years Fixed Y1-5: 2.45% (HDB >400k)" + "Y1-5: 2.35% (HDB >600k)" = 2 packages (different rates/minimums)
- "1M SORA + 0.5%" vs "3M SORA + 0.5%" = 2 packages (different SORA terms)

COUNT EVERY UNIQUE COMBINATION OF:
- Package type/name
- Property type (HDB vs Private)  
- Minimum loan amount
- Interest rate
- SORA term (1M vs 3M)
- Lock-in period differences

2. PACKAGE IDENTIFICATION:
   - Extract each distinct package as separate entry based on ALL differentiating factors:
     * Package name/type (e.g., "3 years Fixed", "2 years Fixed Flex", "Completed 3M SORA")
     * Property type (HDB vs Private/Pte - treat as separate packages)
     * Minimum loan amount tiers (>200k, >300k, >400k, >500k, >600k, >1m - each is a separate package)
     * Interest rate differences (even same package type with different rates = separate packages)
     * SORA terms (1M SORA vs 3M SORA are different packages)
   - A single line like "Y1-3: 2.30% (Pte >500k / HDB >500k)" represents TWO packages
   - A line like "Y1-3: 2.28% (Pte >300k / HDB >200k)" represents TWO packages with different minimums
   - Look for package names, promotional labels, or tier descriptions
   - Identify rate structures (Year 1, Year 2, Thereafter rates)

3. RATE EXTRACTION:
   - Fixed rates: Usually for initial 1-3 years (e.g., "2.5% fixed Year 1")
   - Floating rates: Benchmark + spread (e.g., "3M SORA + 1.2%")
   - Promotional rates: Special introductory rates with expiry

4. TERMS & CONDITIONS:
   - Lock-in period (commitment duration)
   - Minimum loan amount (qualification threshold from Pte >XXXk, HDB >XXXk)
   - Legal subsidy availability (free legal fees)
   - Processing/refinancing fees

5. ELIGIBILITY & FEATURES:
   - Property types eligible (HDB, Private/Pte, EC)
   - Loan purposes (Purchase, Refinancing, Top-up)
   - Special features (Free conversion, waiver due to sale, partial payment allowances)

6. COMMON RATE SHEET PATTERNS TO RECOGNIZE:
   - "Y1-X: A.BC% (Pte >XXXk / HDB >XXXk)" = Extract as 2 separate packages
   - "Y1-X: A.BC% (Pte >XXXk)" and "Y1-X: A.BC% (HDB >YYYk)" on same line = 2 packages
   - Each section header (e.g., "5 years Fixed", "3 years Fixed Flex") creates package groups
   - Features listed after rates apply to ALL packages in that group
   - Different minimum amounts within same package type = separate packages

WHATSAPP MESSAGE TO PARSE:
${whatsappText}

STEP-BY-STEP EXTRACTION PROCESS:
1. Read each line like "Y1-3: 2.30% (Pte >500k / HDB >500k)"
2. COUNT: This represents 2 packages (Pte + HDB = 2)
3. CREATE: Two separate JSON objects 
4. ASSIGN: First object gets "ownershipType": ["Private"]
5. ASSIGN: Second object gets "ownershipType": ["HDB"]
6. REPEAT: For every line with multiple property types

EXAMPLE STEP-BY-STEP:
Line: "Y1-3: 2.30% (Pte >500k / HDB >500k)"
Result: TWO separate objects in packages array

YOU MUST EXTRACT EVERY UNIQUE COMBINATION AS SEPARATE PACKAGES:
- Multiple sections (5 years Fixed, 3 years Fixed Flex, 3 years Fixed, 2 years Fixed, etc.)
- Multiple property types per line (Pte and HDB are separate packages)
- Multiple minimum amounts (>200k, >300k, >400k, >500k, >600k, >1m are all different)
- Do NOT group them - extract each unique combination individually

REQUIRED OUTPUT FORMAT (JSON only, no other text):
{
  "detectedBank": "${bankerAlias}",
  "confidence": 0.95,
  "packages": [
    {
      "bankName": "UOB",
      "packageName": "5 years Fixed - HDB >400k",
      "lockInPeriod": 5,
      "minLoanAmount": 400000,
      "year1Interest": 2.45,
      "year1InterestType": "Fixed",
      "year2Interest": 2.45,
      "year2InterestType": "Fixed",
      "year3Interest": 2.45,
      "year3InterestType": "Fixed",
      "year4Interest": 2.45,
      "year4InterestType": "Fixed",
      "year5Interest": 2.45,
      "year5InterestType": "Fixed",
      "remarks": "Allows 10% partial payment per year - 50% waiver due to sale",
             "ownershipType": ["HDB"],
       "propertyType": ["Resale", "New"],
       "loanType": ["Purchase", "Refinance"]
     },
     {
       "bankName": "UOB",
       "packageName": "5 years Fixed - HDB >600k",
       "lockInPeriod": 5,
       "minLoanAmount": 600000,
       "year1Interest": 2.35,
       "year1InterestType": "Fixed",
       "year2Interest": 2.35,
       "year2InterestType": "Fixed",
       "year3Interest": 2.35,
       "year3InterestType": "Fixed",
       "year4Interest": 2.35,
       "year4InterestType": "Fixed",
       "year5Interest": 2.35,
       "year5InterestType": "Fixed",
       "remarks": "Allows 10% partial payment per year - 50% waiver due to sale",
       "ownershipType": ["HDB"],
       "propertyType": ["Resale", "New"],
       "loanType": ["Purchase", "Refinance"]
     },
     {
       "bankName": "UOB",
       "packageName": "3 years Fixed Flex - Private >500k",
       "lockInPeriod": 3,
       "minLoanAmount": 500000,
       "year1Interest": 2.30,
       "year1InterestType": "Fixed",
       "year2Interest": 2.30,
       "year2InterestType": "Fixed",
       "year3Interest": 2.30,
       "year3InterestType": "Fixed",
       "remarks": "Free conversion after 12 months - 50% waiver due to sale within lock in - Allows 10% partial payment per year",
       "ownershipType": ["Private"],
       "propertyType": ["Resale", "New"],
       "loanType": ["Purchase", "Refinance"]
     },
     {
       "bankName": "UOB",
       "packageName": "3 years Fixed Flex - HDB >500k",
       "lockInPeriod": 3,
       "minLoanAmount": 500000,
       "year1Interest": 2.30,
       "year1InterestType": "Fixed",
       "year2Interest": 2.30,
       "year2InterestType": "Fixed",
       "year3Interest": 2.30,
       "year3InterestType": "Fixed",
       "remarks": "Free conversion after 12 months - 50% waiver due to sale within lock in - Allows 10% partial payment per year",
       "ownershipType": ["HDB"],
       "propertyType": ["Resale", "New"],
       "loanType": ["Purchase", "Refinance"]
     }
  ]
}

CRITICAL: NEVER combine property types in ownershipType arrays!
FOR EVERY LINE like "Y1-3: 2.30% (Pte >500k / HDB >500k)", CREATE TWO SEPARATE PACKAGE OBJECTS:

Package 1:
{
  "bankName": "UOB",
  "packageName": "3 years Fixed Flex - Private >500k",
  "minLoanAmount": 500000,
  "ownershipType": ["Private"],  // ← ONLY Private, not both!
  ...
}

Package 2:
{
  "bankName": "UOB", 
  "packageName": "3 years Fixed Flex - HDB >500k",
  "minLoanAmount": 500000,
  "ownershipType": ["HDB"],     // ← ONLY HDB, not both!
  ...
}

DO NOT use ["Private", "HDB"] in ownershipType - create separate packages instead!

PACKAGE COUNT VERIFICATION:
- If you see 7 distinct rate lines, you should extract AT LEAST 14-22 packages
- Every "/" between property types doubles the package count
- "Pte >500k / HDB >500k" = 2 packages minimum
- If parsing results in less than 10 packages from this UOB text, YOU ARE DOING IT WRONG!

FINAL CHECK: Count your packages. UOB rate sheet should yield 15+ packages, not 1!`
  }

  /**
   * Get bank-specific features for the selected bank
   */
  private getBankSpecificFeatures(bankerAlias: string): string {
    const bankFeatures: Record<string, string> = {
      'OCBC': `- OCBC 360 Account integration for rate discounts
- MyHome.sg digital platform
- FlexiRate and FlexiHome packages
- Monthly rest calculation method
- Offset account features`,

      'CIMB': `- StarSaver promotional rates
- CIMB Preferred relationship benefits
- Malaysian parent bank heritage
- Competitive refinancing packages
- FastTrack approval process`,

      'HSBC': `- HSBC Premier premium banking tiers
- HSBC Advance mid-tier banking
- Global banking network benefits
- Mortgage protection insurance
- Relationship-based pricing`,

      'DBS': `- DBS Easy Switch refinancing program
- DBS Treasures wealth management integration
- digibank digital-first approach
- Fixed deposit rate linkages
- PropertyGuru partnership features`,

      'UOB': `- UOB One Account savings integration
- UOB Privilege Private Client benefits
- ASEAN Plus regional benefits
- Home loan calculator tools
- Mortgage insurance partnerships`,

      'Standard Chartered': `- Priority Banking premium services
- Manhattan Mortgage packages
- Smart Credit revolving facilities
- Global bank network benefits
- Investment linkage options`,

      'Maybank': `- Global Priority Banking services
- Islamic banking Shariah-compliant options
- Malaysian heritage and expertise
- Relationship manager support
- Regional ASEAN connectivity`
    };

    return bankFeatures[bankerAlias] || `- Standard mortgage features
- Competitive rates and terms
- Professional banking services`;
  }
}

// Export singleton instance
export const aiParser = new AIParser() 