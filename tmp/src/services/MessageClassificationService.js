/**
 * Service for classifying WhatsApp messages to determine optimal parsing strategy
 */
export class MessageClassificationService {
    examples = null;
    isInitialized = false;
    /**
     * Initialize the service by loading message examples
     */
    async initialize() {
        try {
            const response = await fetch('/config/messageExamples.json');
            if (!response.ok) {
                throw new Error('Failed to load message examples');
            }
            this.examples = await response.json();
            this.isInitialized = true;
            console.log('MessageClassificationService initialized with examples from', this.examples?.metadata.totalExamples, 'messages');
        }
        catch (error) {
            console.error('Failed to initialize MessageClassificationService:', error);
            throw error;
        }
    }
    /**
     * Classify a WhatsApp message to determine its type and parsing strategy
     */
    classifyMessage(text, bankerAlias) {
        if (!this.isInitialized || !this.examples) {
            throw new Error('MessageClassificationService not initialized');
        }
        const bankExamples = this.examples.banks[bankerAlias];
        if (!bankExamples) {
            return this.getDefaultClassification();
        }
        // Analyze message patterns
        const patterns = this.analyzePatterns(text, bankExamples);
        const structureScore = this.calculateStructureScore(text);
        const contentType = this.determineContentType(text, patterns);
        const complexity = this.assessComplexity(text, patterns);
        return {
            primaryType: contentType,
            confidence: patterns.confidence,
            structureScore,
            suggestedParser: this.determineBestParser(contentType, structureScore, complexity),
            detectedPatterns: patterns.matchedPatterns,
            tags: {
                structure: structureScore > 0.7 ? 'structured' : structureScore > 0.4 ? 'semi_structured' : 'unstructured',
                content: contentType === 'promotional' ? 'promotional' : contentType === 'quick_update' ? 'quick_update' : 'rate_sheet',
                complexity,
                packageCount: this.estimatePackageCount(text, patterns),
                bankStyle: this.determineBankStyle(text, patterns, bankerAlias),
                hasNewIndicators: this.hasNewIndicators(text),
                hasPromotional: this.hasPromotionalContent(text),
                timeContext: this.determineTimeContext(text),
                isTimeSensitive: this.isTimeSensitive(text),
                // New purpose and property type detection
                targetsPurchase: this.targetsPurchase(text),
                targetsRefinancing: this.targetsRefinancing(text),
                targetsBUC: this.targetsBUC(text),
                hasLegalSubsidy: this.hasLegalSubsidy(text),
                hasConstructionLoan: this.hasConstructionLoan(text),
                hasConversionFeatures: this.hasConversionFeatures(text),
                hasSaleWaiver: this.hasSaleWaiver(text),
                // New format and structure detection
                hasPropertyTypesMerged: this.hasPropertyTypesMerged(text),
                hasVariableConversion: this.hasVariableConversion(text),
                hasExplicitRefinancing: this.hasExplicitRefinancing(text),
                hasBUCPackages: this.hasBUCPackages(text),
                hasLegalSubsidyInfo: this.hasLegalSubsidyInfo(text),
                hasAbbreviations: this.hasAbbreviations(text),
                hasFlexPackages: this.hasFlexPackages(text),
                hasDualRates: this.hasDualRates(text)
            },
            metadata: {
                textLength: text.length,
                lineCount: text.split('\n').length,
                rateLineCount: this.countRateLines(text),
                sectionCount: this.countSections(text)
            }
        };
    }
    /**
     * Analyze text for known patterns from examples
     */
    analyzePatterns(text, bankExamples) {
        if (!bankExamples.patterns) {
            return { confidence: 0.5, matchedPatterns: [] };
        }
        const patterns = bankExamples.patterns;
        const matchedPatterns = [];
        let totalMatches = 0;
        let totalPatterns = 0;
        // Check common headers
        if (patterns.commonHeaders) {
            for (const header of patterns.commonHeaders) {
                totalPatterns++;
                if (text.includes(header)) {
                    matchedPatterns.push(`header:${header}`);
                    totalMatches++;
                }
            }
        }
        // Check rate line patterns
        if (patterns.rateLinePatterns) {
            for (const pattern of patterns.rateLinePatterns) {
                totalPatterns++;
                const regex = this.convertPatternToRegex(pattern);
                if (regex.test(text)) {
                    matchedPatterns.push(`rate_pattern:${pattern}`);
                    totalMatches++;
                }
            }
        }
        // Check section headers
        if (patterns.sectionHeaders) {
            for (const header of patterns.sectionHeaders) {
                totalPatterns++;
                const regex = this.convertSectionHeaderToRegex(header);
                if (regex.test(text)) {
                    matchedPatterns.push(`section:${header}`);
                    totalMatches++;
                }
            }
        }
        // Check feature patterns
        if (patterns.featurePatterns) {
            for (const feature of patterns.featurePatterns) {
                totalPatterns++;
                const regex = this.convertPatternToRegex(feature);
                if (regex.test(text)) {
                    matchedPatterns.push(`feature:${feature}`);
                    totalMatches++;
                }
            }
        }
        const confidence = totalPatterns > 0 ? totalMatches / totalPatterns : 0.5;
        return { confidence, matchedPatterns };
    }
    /**
     * Convert pattern template to regex
     */
    convertPatternToRegex(pattern) {
        const regexPattern = pattern
            .replace(/\{number\}/g, '\\d+')
            .replace(/\{rate\}/g, '\\d+\\.\\d+')
            .replace(/\{amount\}/g, '\\d+')
            .replace(/\{percentage\}/g, '\\d+')
            .replace(/[()]/g, '\\$&')
            .replace(/\s+/g, '\\s+');
        return new RegExp(regexPattern, 'i');
    }
    /**
     * Convert section header pattern to regex
     */
    convertSectionHeaderToRegex(header) {
        const regexPattern = header
            .replace(/\{number\}/g, '\\d+')
            .replace(/\s+/g, '\\s*');
        return new RegExp(regexPattern, 'i');
    }
    /**
     * Calculate structure score based on formatting consistency
     */
    calculateStructureScore(text) {
        let score = 0;
        const lines = text.split('\n').filter(line => line.trim());
        // Check for consistent rate line format
        const rateLineRegex = /Y\d+(-\d+)?:\s*[\d.]+%/;
        const rateLines = lines.filter(line => rateLineRegex.test(line));
        if (rateLines.length > 0)
            score += 0.3;
        // Check for section headers
        const sectionHeaderRegex = /^\s*\d+\s+years?\s+/i;
        const sectionHeaders = lines.filter(line => sectionHeaderRegex.test(line));
        if (sectionHeaders.length > 0)
            score += 0.3;
        // Check for consistent bullet points
        const bulletRegex = /^\s*-\s+/;
        const bulletLines = lines.filter(line => bulletRegex.test(line));
        if (bulletLines.length > 2)
            score += 0.2;
        // Check for property type splits
        const propertyTypeRegex = /\(Pte\s*[>].*?\/.*?HDB\s*[>]/;
        if (propertyTypeRegex.test(text))
            score += 0.2;
        return Math.min(score, 1.0);
    }
    /**
     * Determine content type based on text analysis
     */
    determineContentType(text, patterns) {
        // Check for promotional indicators
        if (this.hasPromotionalContent(text)) {
            return 'promotional';
        }
        // Check for structured rate sheet
        if (patterns.confidence > 0.6 && this.countRateLines(text) > 3) {
            return 'rate_sheet';
        }
        // Check for quick update patterns
        if (text.toLowerCase().includes('immediate effect') ||
            text.toLowerCase().includes('latest updates') ||
            this.countRateLines(text) <= 2) {
            return 'quick_update';
        }
        return 'inquiry';
    }
    /**
     * Assess message complexity
     */
    assessComplexity(text, patterns) {
        const rateLineCount = this.countRateLines(text);
        const sectionCount = this.countSections(text);
        if (rateLineCount <= 2 && sectionCount <= 1)
            return 'simple';
        if (rateLineCount <= 5 && sectionCount <= 3)
            return 'moderate';
        return 'complex';
    }
    /**
     * Determine best parsing strategy
     */
    determineBestParser(contentType, structureScore, complexity) {
        if (contentType === 'promotional')
            return 'promotional_parser';
        if (contentType === 'rate_sheet' && structureScore > 0.7)
            return 'rule_based';
        if (complexity === 'simple' && structureScore < 0.4)
            return 'llm_required';
        if (complexity === 'complex')
            return 'hybrid';
        return 'llm_required';
    }
    /**
     * Count rate lines in text
     */
    countRateLines(text) {
        const rateLineRegex = /Y\d+(-\d+)?:\s*[\d.]+%/g;
        const matches = text.match(rateLineRegex);
        return matches ? matches.length : 0;
    }
    /**
     * Count sections in text
     */
    countSections(text) {
        const sectionRegex = /^\s*\d+\s+years?\s+/gim;
        const matches = text.match(sectionRegex);
        return matches ? matches.length : 0;
    }
    /**
     * Estimate package count
     */
    estimatePackageCount(text, patterns) {
        const rateLineCount = this.countRateLines(text);
        const propertyTypeSplits = (text.match(/\(Pte\s*[>].*?\/.*?HDB\s*[>]/g) || []).length;
        const estimatedPackages = rateLineCount + propertyTypeSplits;
        if (estimatedPackages <= 1)
            return 'single';
        if (estimatedPackages <= 10)
            return 'multiple';
        return 'many';
    }
    /**
     * Determine bank-specific style
     */
    determineBankStyle(text, patterns, bankerAlias) {
        if (this.hasPromotionalContent(text))
            return `${bankerAlias.toLowerCase()}_promo`;
        if (patterns.confidence > 0.7)
            return `${bankerAlias.toLowerCase()}_standard`;
        return `${bankerAlias.toLowerCase()}_informal`;
    }
    /**
     * Check for new package indicators
     */
    hasNewIndicators(text) {
        return /\s*-\s*New\s*$/im.test(text) || text.toLowerCase().includes('new package');
    }
    /**
     * Check for promotional content
     */
    hasPromotionalContent(text) {
        const promoWords = ['promo', 'promotion', 'special', 'limited', 'offer', 'subsidy', 'cashback', 'bonus'];
        return promoWords.some(word => text.toLowerCase().includes(word));
    }
    /**
     * Determine time context
     */
    determineTimeContext(text) {
        if (text.toLowerCase().includes('immediate effect'))
            return 'immediate_effect';
        if (text.toLowerCase().includes('latest updated'))
            return 'latest_update';
        if (text.toLowerCase().includes('until') || text.toLowerCase().includes('valid till'))
            return 'limited_time';
        return 'general';
    }
    /**
     * Check if message is time sensitive
     */
    isTimeSensitive(text) {
        const timeWords = ['until', 'valid till', 'expires', 'deadline', 'limited time'];
        return timeWords.some(word => text.toLowerCase().includes(word));
    }
    /**
     * Check if message targets purchase (new property acquisition)
     */
    targetsPurchase(text) {
        const purchaseIndicators = [
            'building under construction', 'buc', 'purchase price', 'new property',
            'buy house', 'buy condo', 'property acquisition', 'home purchase',
            'interest commencement', 'progressive payment'
        ];
        return purchaseIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check if message targets refinancing (loan switching)
     */
    targetsRefinancing(text) {
        const refinancingIndicators = [
            'refinance', 'refinancing', 'loan switch', 'bank switch',
            'repricing', 'cash rebate', 'waiver due to sale'
        ];
        return refinancingIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check if message targets BUC (Building Under Construction)
     */
    targetsBUC(text) {
        const bucIndicators = [
            'building under construction', 'buc', 'bto', 'build-to-order',
            'ec buc', 'hdb buc', 'construction', 'progressive payment'
        ];
        return bucIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check for legal subsidy mentions
     */
    hasLegalSubsidy(text) {
        const subsidyIndicators = [
            'legal subsidy', 'legal fees', 'free legal', 'legal rebate',
            'legal assistance', 'subsidy'
        ];
        return subsidyIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check for construction loan features
     */
    hasConstructionLoan(text) {
        const constructionIndicators = [
            'construction', 'progressive payment', 'interest commencement',
            'completion period', 'building under construction'
        ];
        return constructionIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check for conversion features
     */
    hasConversionFeatures(text) {
        const conversionIndicators = [
            'free conversion', 'conversion after', 'free switch', 'convert to'
        ];
        return conversionIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check for sale waiver features
     */
    hasSaleWaiver(text) {
        const waiverIndicators = [
            'waiver due to sale', 'sale waiver', 'waiver within lock in',
            '50% waiver', 'full waiver'
        ];
        return waiverIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check if property types are merged (no explicit Pte/HDB splits)
     */
    hasPropertyTypesMerged(text) {
        const hasPteSplit = /pte\s*>.*?\/.*?hdb\s*>/i.test(text);
        const hasMinOnly = /min\s*>/i.test(text);
        return hasMinOnly && !hasPteSplit;
    }
    /**
     * Check for variable conversion periods
     */
    hasVariableConversion(text) {
        const conversionMatches = (text.match(/fc\s*\d+|conversion after \d+/gi) || []);
        const uniquePeriods = new Set(conversionMatches.map(m => m.match(/\d+/)?.[0]));
        return uniquePeriods.size > 1;
    }
    /**
     * Check for explicit refinancing language
     */
    hasExplicitRefinancing(text) {
        const refinancingIndicators = [
            'refinancing only', 'for refinancing', 'cash rebates for refinancing',
            'refi only', 'refinance customers'
        ];
        return refinancingIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check for BUC packages in rate sheet
     */
    hasBUCPackages(text) {
        const bucSectionIndicators = [
            'buc (building under construction', 'buc packages', 'buc rates',
            'building under construction', 'construction packages'
        ];
        return bucSectionIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check for legal subsidy information headers
     */
    hasLegalSubsidyInfo(text) {
        const legalSubsidyHeaders = [
            'legal sub for', 'legal subsidy for', '(legal sub',
            'legal fees threshold', 'legal assistance eligibility'
        ];
        return legalSubsidyHeaders.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check for abbreviations usage
     */
    hasAbbreviations(text) {
        const abbreviations = [
            'fc:', 'fc ', 'fc)', 'pte/', 'hdb/', 'yrs ', 'mths)',
            'y1:', 'y2:', 'y3:', 'buc (', '>100k', '>200k'
        ];
        return abbreviations.some(abbr => text.toLowerCase().includes(abbr));
    }
    /**
     * Check for Fixed Flex package variants
     */
    hasFlexPackages(text) {
        const flexIndicators = [
            'fixed flex', 'flex packages', 'flexible fixed',
            'flexi fixed', 'flex rate'
        ];
        return flexIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    /**
     * Check for dual rate structures (e.g., "2.55% / 2.40%")
     */
    hasDualRates(text) {
        const dualRatePattern = /\d+\.\d+%\s*\/\s*\d+\.\d+%/;
        return dualRatePattern.test(text);
    }
    /**
     * Get default classification for unknown patterns
     */
    getDefaultClassification() {
        return {
            primaryType: 'inquiry',
            confidence: 0.3,
            structureScore: 0.3,
            suggestedParser: 'llm_required',
            detectedPatterns: [],
            tags: {
                structure: 'unstructured',
                content: 'inquiry',
                complexity: 'simple',
                packageCount: 'single',
                bankStyle: 'unknown',
                hasNewIndicators: false,
                hasPromotional: false,
                timeContext: 'general',
                isTimeSensitive: false,
                targetsPurchase: false,
                targetsRefinancing: false,
                targetsBUC: false,
                hasLegalSubsidy: false,
                hasConstructionLoan: false,
                hasConversionFeatures: false,
                hasSaleWaiver: false,
                hasPropertyTypesMerged: false,
                hasVariableConversion: false,
                hasExplicitRefinancing: false,
                hasBUCPackages: false,
                hasLegalSubsidyInfo: false,
                hasAbbreviations: false,
                hasFlexPackages: false,
                hasDualRates: false
            },
            metadata: {
                textLength: 0,
                lineCount: 0,
                rateLineCount: 0,
                sectionCount: 0
            }
        };
    }
    /**
     * Get examples for a specific bank
     */
    getBankExamples(bankAlias) {
        if (!this.examples?.banks[bankAlias])
            return [];
        return this.examples.banks[bankAlias].examples;
    }
    /**
     * Get statistics for examples
     */
    getExampleStatistics(bankAlias) {
        if (!this.examples)
            return null;
        if (bankAlias && this.examples.banks[bankAlias]) {
            return this.examples.banks[bankAlias].statistics;
        }
        return this.examples.metadata;
    }
}
// Export singleton instance
export const messageClassificationService = new MessageClassificationService();
