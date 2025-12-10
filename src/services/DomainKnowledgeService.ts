import type {
  BankFeatures,
  DomainKnowledge,
  ParsingRules,
  PromptTemplates,
  PermutationRegistry,
} from '../utils/types'

/**
 * Service for loading and managing externalized domain knowledge configuration
 * Implements lazy loading and caching for optimal performance
 */
export class DomainKnowledgeService {
  private static instance: DomainKnowledgeService | null = null
  
  // Cached configuration data
  private domainKnowledge: DomainKnowledge | null = null
  private bankFeatures: BankFeatures | null = null
  private promptTemplates: PromptTemplates | null = null
  private parsingRules: ParsingRules | null = null
  private permutationRegistry: PermutationRegistry | null = null
  
  // Loading states to prevent duplicate requests
  private loadingPromises: Map<string, Promise<any>> = new Map()
  
  private constructor() {}
  
  /**
   * Get singleton instance
   */
  public static getInstance(): DomainKnowledgeService {
    if (!DomainKnowledgeService.instance) {
      DomainKnowledgeService.instance = new DomainKnowledgeService()
    }
    return DomainKnowledgeService.instance
  }
  
  /**
   * Load domain knowledge configuration with lazy loading
   */
  public async getDomainKnowledge(): Promise<DomainKnowledge> {
    if (this.domainKnowledge) {
      return this.domainKnowledge
    }
    
    if (this.loadingPromises.has('domainKnowledge')) {
      return this.loadingPromises.get('domainKnowledge')!
    }
    
    const loadPromise = this.loadDomainKnowledge()
    this.loadingPromises.set('domainKnowledge', loadPromise)
    
    try {
      this.domainKnowledge = await loadPromise
      return this.domainKnowledge
    } finally {
      this.loadingPromises.delete('domainKnowledge')
    }
  }
  
  /**
   * Load bank features configuration with lazy loading
   */
  public async getBankFeatures(): Promise<BankFeatures> {
    if (this.bankFeatures) {
      return this.bankFeatures
    }
    
    if (this.loadingPromises.has('bankFeatures')) {
      return this.loadingPromises.get('bankFeatures')!
    }
    
    const loadPromise = this.loadBankFeatures()
    this.loadingPromises.set('bankFeatures', loadPromise)
    
    try {
      this.bankFeatures = await loadPromise
      return this.bankFeatures
    } finally {
      this.loadingPromises.delete('bankFeatures')
    }
  }
  
  /**
   * Load prompt templates configuration with lazy loading
   */
  public async getPromptTemplates(): Promise<PromptTemplates> {
    if (this.promptTemplates) {
      return this.promptTemplates
    }
    
    if (this.loadingPromises.has('promptTemplates')) {
      return this.loadingPromises.get('promptTemplates')!
    }
    
    const loadPromise = this.loadPromptTemplates()
    this.loadingPromises.set('promptTemplates', loadPromise)
    
    try {
      this.promptTemplates = await loadPromise
      return this.promptTemplates
    } finally {
      this.loadingPromises.delete('promptTemplates')
    }
  }
  
  /**
   * Load parsing rules configuration with lazy loading
   */
  public async getParsingRules(): Promise<ParsingRules> {
    if (this.parsingRules) {
      return this.parsingRules
    }
    
    if (this.loadingPromises.has('parsingRules')) {
      return this.loadingPromises.get('parsingRules')!
    }
    
    const loadPromise = this.loadParsingRules()
    this.loadingPromises.set('parsingRules', loadPromise)
    
    try {
      this.parsingRules = await loadPromise
      return this.parsingRules
    } finally {
      this.loadingPromises.delete('parsingRules')
    }
  }

  /**
   * Load permutation registry with lazy loading
   */
  public async getPermutationRegistry(): Promise<PermutationRegistry> {
    if (this.permutationRegistry) {
      return this.permutationRegistry
    }
    if (this.loadingPromises.has('permutationRegistry')) {
      return this.loadingPromises.get('permutationRegistry')!
    }
    const loadPromise = this.loadPermutationRegistry()
    this.loadingPromises.set('permutationRegistry', loadPromise)
    try {
      this.permutationRegistry = await loadPromise
      return this.permutationRegistry
    } finally {
      this.loadingPromises.delete('permutationRegistry')
    }
  }
  
  /**
   * Get bank-specific features for a given bank
   */
  public async getBankSpecificFeatures(bankName: string): Promise<string> {
    const bankFeatures = await this.getBankFeatures()
    
    const features = bankFeatures[bankName]
    if (!features) {
      console.warn(`No specific features found for bank: ${bankName}`)
      return `- Standard mortgage features
- Competitive rates and terms
- Professional banking services`
    }
    
    const featuresList = [
      ...features.uniqueFeatures,
      ...features.competitiveAdvantages,
      ...features.processingFeatures
    ]
    
    return featuresList.map(feature => `- ${feature}`).join('\n')
  }
  
  /**
   * Loads domain knowledge from a JSON file.
   * @returns A promise that resolves to the domain knowledge object.
   * @private
   */
  private async loadDomainKnowledge(): Promise<DomainKnowledge> {
    try {
      const response = await fetch('/config/domainKnowledge.json')
      if (!response.ok) {
        throw new Error(`Failed to load domain knowledge: ${response.status}`)
      }
      return await response.json()
    } catch (error) {
      console.error('Error loading domain knowledge:', error)
      // Return fallback minimal configuration
      return this.getFallbackDomainKnowledge()
    }
  }
  
  /**
   * Load bank features from JSON file
   */
  private async loadBankFeatures(): Promise<BankFeatures> {
    try {
      const response = await fetch('/config/bankFeatures.json')
      if (!response.ok) {
        throw new Error(`Failed to load bank features: ${response.status}`)
      }
      return await response.json()
    } catch (error) {
      console.error('Error loading bank features:', error)
      // Return fallback minimal configuration
      return this.getFallbackBankFeatures()
    }
  }
  
  /**
   * Load prompt templates from JSON file
   */
  private async loadPromptTemplates(): Promise<PromptTemplates> {
    try {
      const response = await fetch('/config/promptTemplates.json')
      if (!response.ok) {
        throw new Error(`Failed to load prompt templates: ${response.status}`)
      }
      return await response.json()
    } catch (error) {
      console.error('Error loading prompt templates:', error)
      // Return fallback minimal configuration
      return this.getFallbackPromptTemplates()
    }
  }
  
  /**
   * Load parsing rules from JSON file
   */
  private async loadParsingRules(): Promise<ParsingRules> {
    try {
      const response = await fetch('/config/parsingRules.json')
      if (!response.ok) {
        throw new Error(`Failed to load parsing rules: ${response.status}`)
      }
      return await response.json()
    } catch (error) {
      console.warn('Parsing rules not available, using fallback:', error)
      // Return fallback minimal configuration
      return this.getFallbackParsingRules()
    }
  }

  /**
   * Load permutation registry from JSON file
   */
  private async loadPermutationRegistry(): Promise<PermutationRegistry> {
    try {
      const response = await fetch('/config/permutations.json')
      if (!response.ok) {
        throw new Error(`Failed to load permutation registry: ${response.status}`)
      }
      return await response.json()
    } catch (error) {
      console.error('Error loading permutation registry:', error)
      return this.getFallbackPermutationRegistry()
    }
  }
  
  /**
   * Fallback domain knowledge when file loading fails
   */
  private getFallbackDomainKnowledge(): DomainKnowledge {
    return {
      bankingTerminology: {
        loanTypes: ['Home Loan', 'Refinancing', 'Top-up'],
        propertyTypes: ['HDB', 'Private', 'Executive Condominium'],
        ownershipTypes: ['Private', 'HDB'],
        rateTypes: ['Fixed', 'Floating', 'Hybrid'],
        rateCalculationMethods: ['Monthly Rest', 'Daily Rest'],
        commonFeatures: ['Free Legal', 'Free Valuation', 'Partial Payment'],
        applicationProcesses: ['Online Application', 'Document Submission', 'Approval Process']
      },
      singaporeBankingContext: {
        regulatoryFramework: ['MAS Guidelines', 'TDSR Framework'],
        marketPractices: ['3-year lock-in', 'SORA-based pricing'],
        typicalRateRanges: ['2.0% - 4.5%'],
        commonPackageStructures: ['Fixed then Floating', 'Promotional rates']
      },
      rateParsing: {
        commonPatterns: ['Y1-3: X.XX%', 'Thereafter: SORA + X.XX%'],
        rateIndicators: ['%', 'per annum', 'p.a.'],
        termIndicators: ['years', 'Y1', 'Y2', 'thereafter'],
        eligibilityIndicators: ['minimum', 'above', 'income']
      },
      packageStructures: {
        fixedRatePackages: ['3 years Fixed', '5 years Fixed'],
        floatingRatePackages: ['SORA + spread', 'Board Rate - spread'],
        hybridPackages: ['Fixed then Floating'],
        promotionalPackages: ['New launch rates', 'Refinancing specials']
      }
    }
  }
  
  /**
   * Fallback bank features when file loading fails
   */
  private getFallbackBankFeatures(): BankFeatures {
    return {
      'UOB': {
        uniqueFeatures: ['UOB One Account integration'],
        productNames: ['UOB Home Loan'],
        competitiveAdvantages: ['Competitive rates'],
        eligibilityRequirements: ['Minimum income requirements'],
        processingFeatures: ['Fast approval']
      }
    }
  }
  
  /**
   * Fallback prompt templates when file loading fails
   */
  private getFallbackPromptTemplates(): PromptTemplates {
    return {
      main: {
        systemPrompt: 'You are an expert mortgage analyzer. Parse the following text and extract mortgage packages.',
        contextSection: '{{BANKING_TERMINOLOGY}}\n{{SINGAPORE_CONTEXT}}',
        instructionsSection: 'Extract all mortgage packages from the text.',
        outputFormatSection: 'Return JSON format with packages array.'
      },
      fallback: {
        basicParsing: 'Extract basic mortgage information from: {{WHATSAPP_TEXT}}',
        emergencyExtraction: 'Emergency parsing for {{BANKER_ALIAS}}: {{WHATSAPP_TEXT}}'
      },
      bankSpecific: {}
    }
  }
  
  /**
   * Fallback parsing rules when file loading fails
   */
  private getFallbackParsingRules(): ParsingRules {
    return {
      headerPatterns: [
        {
          pattern: '\\d+\\s+years?\\s+(.+)',
          description: 'Package header with duration',
          example: '3 years Fixed'
        }
      ],
      ratePatterns: [
        {
          pattern: 'Y\\d+(?:-\\d+)?:\\s*([\\d.]+)%',
          type: 'fixed',
          description: 'Year-based fixed rate',
          example: 'Y1-3: 2.30%'
        }
      ],
      propertyTypePatterns: [
        {
          pattern: '\\b(Pte|Private)\\b',
          propertyType: 'Private',
          description: 'Private property indicator'
        },
        {
          pattern: '\\bHDB\\b',
          propertyType: 'HDB',
          description: 'HDB property indicator'
        }
      ],
      minimumLoanPatterns: [
        {
          pattern: '>\\s*([\\d.]+)(k|m)',
          description: 'Minimum loan amount',
          example: '>500k'
        }
      ]
    }
  }

  /**
   * Fallback permutation registry when file loading fails
   */
  private getFallbackPermutationRegistry(): PermutationRegistry {
    return {
      description: 'Fallback canonical permutation types',
      types: [
        '3M SORA',
        '1M SORA',
        'FHR',
        'Board',
        '2-Yrs Fixed',
        '3-Yrs Fixed',
        '5-Yrs Fixed',
        '1-Yr Fixed',
        '2Yrs FixFlex-12',
        '3Yrs FixFlex-12',
        '3Yrs FixFlex-24'
      ]
    }
  }
}

// Export singleton instance for easy usage
export const domainKnowledgeService = DomainKnowledgeService.getInstance() 