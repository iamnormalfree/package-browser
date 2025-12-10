import type { MortgagePackage } from '../utils/types'

export interface AirtableRecord {
  fields: Record<string, any>
}

/**
 * Utility to map internal MortgagePackage objects to Airtable-ready record format.
 * - Ensures canonicalKey field is present.
 * - Converts arrays to themselves (Airtable multi-select).
 * - Leaves undefined values out of the fields object.
 */
export function mapPackageToRecord(pkg: MortgagePackage): AirtableRecord {
  const fields: Record<string, any> = {}

  // Copy scalar fields directly
  const scalarKeys: (keyof MortgagePackage)[] = [
    'bankName',
    'packageName',
    'lockInPeriod',
    'minLoanAmount',
    'year1Interest',
    'year1InterestType',
    'year2Interest',
    'year2InterestType',
    'year3Interest',
    'year3InterestType',
    'year4Interest',
    'year4InterestType',
    'year5Interest',
    'year5InterestType',
    'thereafterInterest',
    'thereafterInterestType',
    'legalSubsidy',
    'remarks',
    'additionalInfo',
    'propertyCategory',
    'canonicalKey'
  ]

  scalarKeys.forEach(key => {
    const val = pkg[key]
    if (val !== undefined && val !== null) {
      fields[key] = val
    }
  })

  // Array/multi-select fields
  const arrayKeys: (keyof MortgagePackage)[] = [
    'ownershipType',
    'propertyType',
    'loanType',
    'rateType',
    'rateMethod'
  ]
  arrayKeys.forEach(key => {
    const val = pkg[key] as any
    if (Array.isArray(val) && val.length) {
      fields[key] = val
    }
  })

  return { fields }
} 