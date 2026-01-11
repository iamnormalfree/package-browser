import { z } from 'zod'

// Airtable field types matching user's actual schema
export interface MortgagePackage {
  id?: string
  bankName: string
  packageName: string
  lockInPeriod: number
  minLoanAmount: number
  year1Interest: number
  year1InterestType: string
  year2Interest?: number
  year2InterestType?: string
  year3Interest?: number
  year3InterestType?: string
  year4Interest?: number
  year4InterestType?: string
  year5Interest?: number
  year5InterestType?: string
  thereafterInterest?: number
  thereafterInterestType?: string
  legalSubsidy?: boolean
  refFeeNew?: number
  refFeeRefinance?: number
  remarks?: string
  additionalInfo?: string
  archiveDate?: string
  canonicalKey?: string
  // Array fields for filtering
  ownershipType?: string[]
  propertyType?: string[]
  loanType?: string[]
  rateType?: string[]
  rateMethod?: string[]
  propertyCategory?: string
}

// AI Parsing input and output types
export interface AIParsingInput {
  whatsappText: string
  bankerAlias: string
  maxLength?: number // Default 10KB
}

export interface AIParsingResult {
  success: boolean
  packages: ParsedPackageCandidate[]
  detectedBank?: string
  bankConfidence?: number
  error?: string
  processingTime?: number
  messageClassification?: MessageClassification
}

export interface ParsedPackageCandidate {
  confidence: number // 0-1 score
  extractedData: Partial<MortgagePackage>
  matchedRecords: MatchedAirtableRecord[]
  rawExtraction: string // Original extracted text snippet
}

export interface MatchedAirtableRecord {
  id: string
  similarity: number // 0-1 score
  currentData: MortgagePackage
  proposedChanges: Partial<MortgagePackage>
  changeDescription: string
}

// LLM Provider types
export type LLMProvider = 'openai' | 'huggingface'

export interface LLMConfig {
  provider: LLMProvider
  apiKey: string
  endpoint?: string
  model?: string
  temperature?: number
  maxTokens?: number
}

// Service Worker Message types
export interface ServiceWorkerMessage {
  type: 'PARSE_WHATSAPP_TEXT' | 'PING' | 'UPDATE_AIRTABLE' | 'GET_SETTINGS'
  data?: any
  requestId?: string
}

export interface ServiceWorkerResponse {
  success: boolean
  data?: any
  error?: string
  requestId?: string
}

// Types for parsing history
export interface ParseHistory {
  id: string
  timestamp: number
  whatsappText: string
  selectedBanker: string
  detectedBank: string
  bankConfidence: number
  extractedPackages: any[]
  processingTime?: number
}

// Types for persistent app state
export interface AppState {
  lastWhatsappText: string
  lastSelectedBanker: string
  lastResults: any[]
  lastDetectedBank: string
  lastBankConfidence: number
  showResults: boolean
}

// Zod schemas for validation
export const MortgagePackageSchema = z.object({
  id: z.string().optional(),
  bankName: z.string().min(1),
  packageName: z.string().min(1),
  lockInPeriod: z.number().min(0),
  minLoanAmount: z.number().min(0),
  year1Interest: z.number().min(0),
  year1InterestType: z.string(),
  year2Interest: z.number().min(0).optional(),
  year2InterestType: z.string().optional(),
  year3Interest: z.number().min(0).optional(),
  year3InterestType: z.string().optional(),
  year4Interest: z.number().min(0).optional(),
  year4InterestType: z.string().optional(),
  year5Interest: z.number().min(0).optional(),
  year5InterestType: z.string().optional(),
  thereafterInterest: z.number().min(0).optional(),
  thereafterInterestType: z.string().optional(),
  legalSubsidy: z.boolean().optional(),
  refFeeNew: z.number().optional(),
  refFeeRefinance: z.number().optional(),
  remarks: z.string().optional(),
  additionalInfo: z.string().optional(),
  archiveDate: z.string().optional(),
  canonicalKey: z.string().optional(),
  // Array fields for filtering
  ownershipType: z.array(z.string()).optional(),
  propertyType: z.array(z.string()).optional(),
  loanType: z.array(z.string()).optional(),
  rateType: z.array(z.string()).optional(),
  rateMethod: z.array(z.string()).optional(),
  propertyCategory: z.string().optional(),
})

export const AIParsingInputSchema = z.object({
  whatsappText: z.string().max(10000), // 10KB limit
  bankerAlias: z.string().min(1),
  maxLength: z.number().optional(),
})

export const ParsedPackageCandidateSchema = z.object({
  confidence: z.number().min(0).max(1),
  extractedData: MortgagePackageSchema.partial(),
  matchedRecords: z.array(z.object({
    id: z.string(),
    similarity: z.number().min(0).max(1),
    currentData: MortgagePackageSchema,
    proposedChanges: MortgagePackageSchema.partial(),
    changeDescription: z.string(),
  })),
  rawExtraction: z.string(),
})

export const AIParsingResultSchema = z.object({
  success: z.boolean(),
  packages: z.array(ParsedPackageCandidateSchema),
  error: z.string().optional(),
  processingTime: z.number().optional(),
})

// Helper type for form validation
export type ValidationResult<T> = {
  success: boolean
  data?: T
  errors?: string[]
} 

// Domain Knowledge and Configuration Types
export interface DomainKnowledge {
  bankingTerminology: {
    loanTypes: string[]
    propertyTypes: string[]
    ownershipTypes: string[]
    rateTypes: string[]
    rateCalculationMethods: string[]
    commonFeatures: string[]
    applicationProcesses: string[]
  }
  singaporeBankingContext: {
    regulatoryFramework: string[]
    marketPractices: string[]
    typicalRateRanges: string[]
    commonPackageStructures: string[]
  }
  rateParsing: {
    commonPatterns: string[]
    rateIndicators: string[]
    termIndicators: string[]
    eligibilityIndicators: string[]
  }
  packageStructures: {
    fixedRatePackages: string[]
    floatingRatePackages: string[]
    hybridPackages: string[]
    promotionalPackages: string[]
  }
}

export interface BankFeatures {
  [bankName: string]: {
    uniqueFeatures: string[]
    productNames: string[]
    competitiveAdvantages: string[]
    eligibilityRequirements: string[]
    processingFeatures: string[]
  }
}

export interface PromptTemplates {
  main: {
    systemPrompt: string
    contextSection: string
    instructionsSection: string
    outputFormatSection: string
  }
  fallback: {
    basicParsing: string
    emergencyExtraction: string
  }
  bankSpecific: {
    [bankName: string]: string
  }
}

export interface ParsingRules {
  headerPatterns: Array<{
    pattern: string
    description: string
    example: string
  }>
  ratePatterns: Array<{
    pattern: string
    type: 'fixed' | 'floating' | 'hybrid'
    description: string
    example: string
  }>
  propertyTypePatterns: Array<{
    pattern: string
    propertyType: 'HDB' | 'Private' | 'EC'
    description: string
  }>
  minimumLoanPatterns: Array<{
    pattern: string
    description: string
    example: string
  }>
} 

// Message Classification and Examples Types
export interface MessageClassification {
  primaryType: 'rate_sheet' | 'promotional' | 'quick_update' | 'inquiry'
  confidence: number
  structureScore: number
  suggestedParser: 'rule_based' | 'llm_required' | 'promotional_parser' | 'hybrid'
  detectedPatterns: string[]
  tags: MessageTags
  metadata: MessageMetadata
}

export interface MessageTags {
  structure: 'structured' | 'semi_structured' | 'unstructured'
  content: 'rate_sheet' | 'promotional' | 'inquiry' | 'comparison' | 'rate_update' | 'quick_update'
  complexity: 'simple' | 'moderate' | 'complex'
  packageCount: 'single' | 'multiple' | 'many'
  bankStyle: string
  hasNewIndicators: boolean
  hasPromotional: boolean
  timeContext: string
  isTimeSensitive?: boolean
  hasChangeIndicators?: boolean
  hasMoreTiers?: boolean
  isQuickUpdate?: boolean
  hasCasualTone?: boolean
  isVersioned?: boolean
  hasAsymmetricTiers?: boolean
  isPartialSheet?: boolean
  isDuplicate?: boolean
  // New loan purpose and property type indicators
  targetsPurchase?: boolean
  targetsRefinancing?: boolean
  targetsBUC?: boolean
  hasLegalSubsidy?: boolean
  hasConstructionLoan?: boolean
  hasConversionFeatures?: boolean
  hasSaleWaiver?: boolean
  // New format and structure indicators
  hasPropertyTypesMerged?: boolean
  hasVariableConversion?: boolean
  hasExplicitRefinancing?: boolean
  hasBUCPackages?: boolean
  hasLegalSubsidyInfo?: boolean
  hasAbbreviations?: boolean
  hasFlexPackages?: boolean
  hasDualRates?: boolean
}

export interface MessageMetadata {
  textLength: number
  lineCount: number
  rateLineCount: number
  sectionCount: number
}

export interface BankMessageExample {
  id: string
  date: string
  messageType: string
  tags: MessageTags
  rawMessage: string
  expectedResults: {
    detectedBank: string
    bankConfidence: number
    expectedPackageCount: number
    parsingStrategy: string
    rateSheetSections?: number
    uniqueRateLines?: number
    propertyTypeSplits?: number
    hasSORAPackages?: boolean
    hasFixedPackages?: boolean
    changeIndicators?: string[]
    additionalTiers?: string[]
    isPromotional?: boolean
    hasExpiryDate?: boolean
    expiryDate?: string
    legalSubsidyTiers?: number
    isInformal?: boolean
    requiresInterpretation?: boolean
  }
  keyFeatures: string[]
  analysisNotes: string
}

export interface BankExamples {
  examples: BankMessageExample[]
  patterns: {
    commonHeaders: string[]
    rateLinePatterns: string[]
    featurePatterns: string[]
    changeIndicators?: string[]
    sectionHeaders: string[]
  }
  statistics: {
    totalMessages: number
    dateRange: {
      earliest: string
      latest: string
    }
    messageTypes: Record<string, number>
    avgPackagesPerRateSheet: number
    commonFeatures: string[]
  }
}

export interface MessageExamples {
  metadata: {
    version: string
    description: string
    lastUpdated: string
    totalExamples: number
    banks: string[]
    dateFormat: string
  }
  banks: Record<string, BankExamples>
  messageTypeDefinitions: Record<string, {
    description: string
    characteristics: string[]
    expectedParsing: string
  }>
} 

export interface PermutationRegistry {
  description?: string
  types: string[]
} 