import type { MortgagePackage } from '../utils/types'

/**
 * Validator for mortgage package data with type conversion and sanitization
 * Handles validation and cleanup of extracted package information
 */
export class PackageValidator {
  
  /**
   * Validate and sanitize an array of package data
   * @param packages - Array of raw package objects to validate
   * @returns Array of validated and sanitized MortgagePackage objects
   */
  public validatePackages(packages: unknown[]): Partial<MortgagePackage>[] {
    return packages
      .filter((pkg): pkg is Record<string, unknown> => 
        pkg !== null && typeof pkg === 'object' && !Array.isArray(pkg)
      )
      .map(pkg => this.sanitizePackage(pkg))
      .filter(pkg => pkg.bankName || pkg.packageName) // Must have at least one key field
  }

  /**
   * Sanitize individual package data with proper type conversion
   * @param pkg - Raw package object to sanitize
   * @returns Sanitized partial MortgagePackage object
   */
  public sanitizePackage(pkg: Record<string, unknown>): Partial<MortgagePackage> {
    const sanitized: Partial<MortgagePackage> = {}
    
    // String fields - convert to string and trim whitespace
    const stringFields = [
      'bankName', 'packageName', 'year1InterestType', 'year2InterestType', 
      'year3InterestType', 'year4InterestType', 'year5InterestType', 
      'thereafterInterestType', 'remarks', 'additionalInfo'
    ]
    
    for (const field of stringFields) {
      if (pkg[field] !== undefined && pkg[field] !== null) {
        (sanitized as Record<string, unknown>)[field] = String(pkg[field]).trim()
      }
    }
    
    // Number fields - convert to number and validate
    const numberFields = [
      'lockInPeriod', 'minLoanAmount', 'year1Interest', 'year2Interest',
      'year3Interest', 'year4Interest', 'year5Interest', 'thereafterInterest',
      'refFeeNew', 'refFeeRefinance'
    ]
    
    for (const field of numberFields) {
      if (pkg[field] !== undefined && pkg[field] !== null) {
        const num = Number(pkg[field])
        if (!isNaN(num) && isFinite(num)) {
          (sanitized as Record<string, unknown>)[field] = num
        }
      }
    }
    
    // Boolean field - convert to boolean
    if (pkg.legalSubsidy !== undefined && pkg.legalSubsidy !== null) {
      sanitized.legalSubsidy = Boolean(pkg.legalSubsidy)
    }
    
    // Array fields - handle ownership type
    if (pkg.ownershipType !== undefined && pkg.ownershipType !== null) {
      if (Array.isArray(pkg.ownershipType)) {
        sanitized.ownershipType = pkg.ownershipType.filter(
          (type): type is string => typeof type === 'string'
        )
      } else if (typeof pkg.ownershipType === 'string') {
        sanitized.ownershipType = [pkg.ownershipType]
      }
    }
    
    return sanitized
  }

  /**
   * Check if package data meets minimum validation requirements
   * @param pkg - Package object to validate
   * @returns true if package has required fields
   */
  public hasRequiredFields(pkg: Partial<MortgagePackage>): boolean {
    return !!(pkg.bankName || pkg.packageName)
  }

  /**
   * Get validation confidence score based on data completeness
   * @param pkg - Package object to assess
   * @returns Confidence score between 0 and 1
   */
  public getConfidence(pkg: Partial<MortgagePackage>): number {
    let score = 0
    const maxScore = 10
    
    // Core fields (higher weight)
    if (pkg.bankName) score += 2
    if (pkg.packageName) score += 2
    if (pkg.minLoanAmount) score += 1.5
    
    // Interest rate fields
    if (pkg.year1Interest || pkg.year1InterestType) score += 1.5
    if (pkg.thereafterInterest || pkg.thereafterInterestType) score += 1
    
    // Additional fields
    if (pkg.lockInPeriod) score += 1
    if (pkg.ownershipType?.length) score += 0.5
    if (pkg.remarks) score += 0.5
    
    return Math.min(score / maxScore, 1.0)
  }
} 