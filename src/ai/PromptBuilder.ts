import { domainKnowledgeService, DomainKnowledgeService } from '../services/DomainKnowledgeService'
import type {
  DomainKnowledge,
  PromptTemplates,
} from '../utils/types'

export class PromptBuilder {
  private domainKnowledgeService: DomainKnowledgeService

  constructor(domainKnowledgeService: DomainKnowledgeService) {
    this.domainKnowledgeService = domainKnowledgeService
  }

  /**
   * Build comprehensive prompt using templates and domain knowledge
   */
  public async buildPrompt(
    whatsappText: string,
    bankerAlias: string,
    bankSuggestions: string[] = []
  ): Promise<string> {
    try {
      const [domainKnowledge, promptTemplates] = await Promise.all([
        this.domainKnowledgeService.getDomainKnowledge(),
        this.domainKnowledgeService.getPromptTemplates(),
      ])

      const bankSpecificFeatures =
        await this.domainKnowledgeService.getBankSpecificFeatures(bankerAlias)
      const suggestionsText =
        bankSuggestions.length > 0
          ? `\n\nADDITIONAL BANK SUGGESTIONS (based on historical patterns): ${bankSuggestions.join(
              ', '
            )}`
          : ''

      // Build domain knowledge sections (with fallback handling)
      const bankingTerminologySection =
        this.buildBankingTerminologySection(domainKnowledge)
      const singaporeContextSection =
        this.buildSingaporeContextSection(domainKnowledge)
      const rateParsingSection = this.buildRateParsingSection(domainKnowledge)

      const packageStructuresSection =
        this.buildPackageStructuresSection(domainKnowledge)

      // Construct the full prompt using template
      return (promptTemplates as PromptTemplates).main.systemPrompt
        .replace('{{BANKER_ALIAS}}', bankerAlias)
        .replace('{{BANK_SUGGESTIONS}}', suggestionsText)
        .replace('{{BANKING_TERMINOLOGY}}', bankingTerminologySection)
        .replace('{{SINGAPORE_CONTEXT}}', singaporeContextSection)
        .replace('{{RATE_PARSING}}', rateParsingSection)
        .replace('{{PACKAGE_STRUCTURES}}', packageStructuresSection)
        .replace('{{BANK_SPECIFIC_FEATURES}}', bankSpecificFeatures)
        .replace('{{WHATSAPP_TEXT}}', whatsappText)
    } catch (error) {
      console.error('Error building prompt, using fallback:', error)
      // Emergency fallback prompt
      const suggestionsText =
        bankSuggestions.length > 0
          ? `\n\nADDITIONAL BANK SUGGESTIONS: ${bankSuggestions.join(', ')}`
          : ''
      return `You are an expert mortgage analyzer for Singapore banks. Parse the following WhatsApp message from BANKER: ${bankerAlias}. Extract mortgage packages from this message: ${whatsappText}${suggestionsText}`
    }
  }

  /**
   * Build banking terminology section for prompt
   */
  private buildBankingTerminologySection(
    domainKnowledge: DomainKnowledge | null
  ): string {
    if (!domainKnowledge || !domainKnowledge.bankingTerminology) return ''
    const { bankingTerminology } = domainKnowledge
    return `**Banking Terminology:**
- Loan Types: ${bankingTerminology.loanTypes?.join(', ') || 'Standard loan types'}
- Property Types: ${bankingTerminology.propertyTypes?.join(', ') || 'HDB, Private'}
- Ownership Types: ${bankingTerminology.ownershipTypes?.join(', ') || 'HDB, Private'}
- Rate Types: ${bankingTerminology.rateTypes?.join(', ') || 'Fixed, Floating'}
- Rate Calculation: ${bankingTerminology.rateCalculationMethods?.join(', ') || 'Monthly Rest'}
- Common Features: ${bankingTerminology.commonFeatures?.join(', ') || 'Standard features'}
- Application Process: ${bankingTerminology.applicationProcesses?.join(', ') || 'Standard process'}`
  }

  /**
   * Build Singapore context section for prompt
   */
  private buildSingaporeContextSection(
    domainKnowledge: DomainKnowledge | null
  ): string {
    if (!domainKnowledge || !domainKnowledge.singaporeBankingContext) return ''
    const { singaporeBankingContext } = domainKnowledge
    return `**Singapore Banking Context:**
- Regulatory Framework: ${singaporeBankingContext.regulatoryFramework?.join(
      ', '
    ) || 'MAS Guidelines'}
- Market Practices: ${singaporeBankingContext.marketPractices?.join(', ') || 'Standard practices'}
- Typical Rate Ranges: ${singaporeBankingContext.typicalRateRanges?.join(', ') || '2.0% - 4.5%'}
- Common Package Structures: ${singaporeBankingContext.commonPackageStructures?.join(
      ', '
    ) || 'Fixed then Floating'}`
  }

  /**
   * Build rate parsing guidance section for prompt
   */
  private buildRateParsingSection(
    domainKnowledge: DomainKnowledge | null
  ): string {
    if (!domainKnowledge || !domainKnowledge.rateParsing) return ''
    const { rateParsing } = domainKnowledge
    return `**Rate Parsing Guidance:**
- Common Patterns: ${rateParsing.commonPatterns?.join(', ') || 'Y1-3: X.XX%'}
- Rate Indicators: ${rateParsing.rateIndicators?.join(', ') || '%, per annum'}
- Term Indicators: ${rateParsing.termIndicators?.join(', ') || 'years, Y1, Y2'}
- Eligibility Indicators: ${rateParsing.eligibilityIndicators?.join(', ') || 'minimum, above'}`
  }

  /**
   * Build package structures section for prompt
   */
  private buildPackageStructuresSection(
    domainKnowledge: DomainKnowledge | null
  ): string {
    if (!domainKnowledge || !domainKnowledge.packageStructures) return ''
    const { packageStructures } = domainKnowledge
    return `**Package Structure Examples:**
- Fixed Rate: ${packageStructures.fixedRatePackages?.join(', ') || '3 years Fixed, 5 years Fixed'}
- Floating Rate: ${packageStructures.floatingRatePackages?.join(', ') || 'SORA + spread'}
- Hybrid: ${packageStructures.hybridPackages?.join(', ') || 'Fixed then Floating'}
- Promotional: ${packageStructures.promotionalPackages?.join(', ') || 'New launch rates'}`
  }
}

export const promptBuilder = new PromptBuilder(domainKnowledgeService) 