import type { 
  BankMessageExample,
  AIParsingResult,
  MessageClassification 
} from '../utils/types'
import { messageClassificationService } from './MessageClassificationService'

/**
 * Service for validating message examples against the parser
 * and tracking parsing accuracy across different message types
 */
export class ExamplesValidationService {
  private validationResults: ValidationResult[] = []

  /**
   * Validate a single example against the parser
   */
  async validateExample(
    example: BankMessageExample,
    parseFunction: (text: string, banker: string) => Promise<AIParsingResult>
  ): Promise<ValidationResult> {
    const startTime = Date.now()
    
    try {
      // Get classification for the message
      const classification = messageClassificationService.classifyMessage(
        example.rawMessage, 
        example.expectedResults.detectedBank
      )
      
      // Parse the message
      const parseResult = await parseFunction(example.rawMessage, example.expectedResults.detectedBank)
      
      // Validate results against expectations
      const validation = this.validateResults(example, parseResult, classification)
      
      const result: ValidationResult = {
        exampleId: example.id,
        date: example.date,
        messageType: example.messageType,
        classification,
        parseResult,
        validation,
        processingTime: Date.now() - startTime,
        timestamp: new Date().toISOString()
      }
      
      this.validationResults.push(result)
      return result
      
    } catch (error) {
      const errorResult: ValidationResult = {
        exampleId: example.id,
        date: example.date,
        messageType: example.messageType,
        classification: messageClassificationService.classifyMessage(example.rawMessage, example.expectedResults.detectedBank),
        parseResult: {
          success: false,
          packages: [],
          error: error instanceof Error ? error.message : 'Unknown error',
          processingTime: Date.now() - startTime
        },
        validation: {
          packageCountMatch: false,
          bankDetectionMatch: false,
          parsingStrategyMatch: false,
          overallAccuracy: 0,
          errors: [`Parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`]
        },
        processingTime: Date.now() - startTime,
        timestamp: new Date().toISOString()
      }
      
      this.validationResults.push(errorResult)
      return errorResult
    }
  }

  /**
   * Validate parsing results against expected outcomes
   */
  private validateResults(
    example: BankMessageExample,
    parseResult: AIParsingResult,
    classification: MessageClassification
  ): ResultValidation {
    const errors: string[] = []
    let score = 0
    const totalChecks = 5

    // Check package count accuracy
    const packageCountMatch = parseResult.packages.length === example.expectedResults.expectedPackageCount
    if (packageCountMatch) {
      score++
    } else {
      errors.push(`Package count mismatch: expected ${example.expectedResults.expectedPackageCount}, got ${parseResult.packages.length}`)
    }

    // Check bank detection accuracy
    const bankDetectionMatch = parseResult.detectedBank === example.expectedResults.detectedBank
    if (bankDetectionMatch) {
      score++
    } else {
      errors.push(`Bank detection mismatch: expected ${example.expectedResults.detectedBank}, got ${parseResult.detectedBank}`)
    }

    // Check parsing strategy match
    const parsingStrategyMatch = classification.suggestedParser === example.expectedResults.parsingStrategy
    if (parsingStrategyMatch) {
      score++
    } else {
      errors.push(`Parsing strategy mismatch: expected ${example.expectedResults.parsingStrategy}, suggested ${classification.suggestedParser}`)
    }

    // Check parsing success
    const parsingSuccess = parseResult.success
    if (parsingSuccess) {
      score++
    } else {
      errors.push(`Parsing failed: ${parseResult.error}`)
    }

    // Check canonicalKey uniqueness across packages
    const keys = parseResult.packages.map(p => p.extractedData.canonicalKey).filter(Boolean) as string[]
    const uniqueKeys = new Set(keys)
    const canonicalKeyUnique = keys.length === uniqueKeys.size
    if (canonicalKeyUnique) {
      score++
    } else {
      errors.push('Duplicate canonicalKey values detected')
    }

    return {
      packageCountMatch,
      bankDetectionMatch,
      parsingStrategyMatch,
      parsingSuccess,
      overallAccuracy: score / totalChecks,
      errors,
      score,
      totalChecks
    }
  }

  /**
   * Validate all examples for a specific bank
   */
  async validateBankExamples(
    bankAlias: string,
    parseFunction: (text: string, banker: string) => Promise<AIParsingResult>
  ): Promise<BankValidationReport> {
    const examples = messageClassificationService.getBankExamples(bankAlias)
    if (examples.length === 0) {
      throw new Error(`No examples found for bank: ${bankAlias}`)
    }

    console.log(`Starting validation of ${examples.length} examples for ${bankAlias}...`)
    
    const results: ValidationResult[] = []
    for (const example of examples) {
      console.log(`Validating example: ${example.id}`)
      const result = await this.validateExample(example, parseFunction)
      results.push(result)
    }

    return this.generateBankReport(bankAlias, results)
  }

  /**
   * Generate a comprehensive validation report for a bank
   */
  private generateBankReport(bankAlias: string, results: ValidationResult[]): BankValidationReport {
    const totalResults = results.length
    const successfulParses = results.filter(r => r.parseResult.success).length
    const packageCountMatches = results.filter(r => r.validation.packageCountMatch).length
    const bankDetectionMatches = results.filter(r => r.validation.bankDetectionMatch).length
    const strategyMatches = results.filter(r => r.validation.parsingStrategyMatch).length
    
    const overallAccuracy = results.reduce((sum, r) => sum + r.validation.overallAccuracy, 0) / totalResults
    const avgProcessingTime = results.reduce((sum, r) => sum + r.processingTime, 0) / totalResults

    // Group by message type
    const byMessageType = results.reduce((acc, result) => {
      const type = result.messageType
      if (!acc[type]) {
        acc[type] = []
      }
      acc[type].push(result)
      return acc
    }, {} as Record<string, ValidationResult[]>)

    const messageTypeStats = Object.entries(byMessageType).map(([type, typeResults]) => ({
      messageType: type,
      totalExamples: typeResults.length,
      successRate: typeResults.filter(r => r.parseResult.success).length / typeResults.length,
      avgAccuracy: typeResults.reduce((sum, r) => sum + r.validation.overallAccuracy, 0) / typeResults.length,
      avgPackageCount: typeResults.reduce((sum, r) => sum + r.parseResult.packages.length, 0) / typeResults.length
    }))

    return {
      bankAlias,
      totalExamples: totalResults,
      overallStats: {
        parsingSuccessRate: successfulParses / totalResults,
        packageCountAccuracy: packageCountMatches / totalResults,
        bankDetectionAccuracy: bankDetectionMatches / totalResults,
        strategyMatchRate: strategyMatches / totalResults,
        overallAccuracy,
        avgProcessingTime
      },
      messageTypeBreakdown: messageTypeStats,
      results,
      generatedAt: new Date().toISOString()
    }
  }

  /**
   * Get validation statistics
   */
  getValidationStatistics() {
    if (this.validationResults.length === 0) {
      return null
    }

    const totalValidations = this.validationResults.length
    const successfulParses = this.validationResults.filter(r => r.parseResult.success).length
    const avgAccuracy = this.validationResults.reduce((sum, r) => sum + r.validation.overallAccuracy, 0) / totalValidations

    return {
      totalValidations,
      successfulParses,
      successRate: successfulParses / totalValidations,
      avgAccuracy,
      lastValidation: this.validationResults[this.validationResults.length - 1]?.timestamp
    }
  }

  /**
   * Clear validation history
   */
  clearResults(): void {
    this.validationResults = []
  }

  /**
   * Export validation results for analysis
   */
  exportResults(): ValidationResult[] {
    return [...this.validationResults]
  }
}

// Types for validation
interface ValidationResult {
  exampleId: string
  date: string
  messageType: string
  classification: MessageClassification
  parseResult: AIParsingResult
  validation: ResultValidation
  processingTime: number
  timestamp: string
}

interface ResultValidation {
  packageCountMatch: boolean
  bankDetectionMatch: boolean
  parsingStrategyMatch: boolean
  parsingSuccess?: boolean
  overallAccuracy: number
  errors: string[]
  score?: number
  totalChecks?: number
}

interface BankValidationReport {
  bankAlias: string
  totalExamples: number
  overallStats: {
    parsingSuccessRate: number
    packageCountAccuracy: number
    bankDetectionAccuracy: number
    strategyMatchRate: number
    overallAccuracy: number
    avgProcessingTime: number
  }
  messageTypeBreakdown: {
    messageType: string
    totalExamples: number
    successRate: number
    avgAccuracy: number
    avgPackageCount: number
  }[]
  results: ValidationResult[]
  generatedAt: string
}

// Export singleton instance
export const examplesValidationService = new ExamplesValidationService() 