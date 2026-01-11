import { z } from 'zod';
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
});
export const AIParsingInputSchema = z.object({
    whatsappText: z.string().max(10000), // 10KB limit
    bankerAlias: z.string().min(1),
    maxLength: z.number().optional(),
});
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
});
export const AIParsingResultSchema = z.object({
    success: z.boolean(),
    packages: z.array(ParsedPackageCandidateSchema),
    error: z.string().optional(),
    processingTime: z.number().optional(),
});
