import { mapPackageToRecord } from '../PackageMapper'
import type { MortgagePackage } from '../../utils/types'

describe('PackageMapper', () => {
  it('maps scalar and array fields correctly and includes canonicalKey', () => {
    const pkg: MortgagePackage = {
      bankName: 'UOB',
      packageName: '3M SORA',
      lockInPeriod: 3,
      minLoanAmount: 300000,
      year1Interest: 1.5,
      year1InterestType: 'Floating',
      remarks: '- Free conversion',
      ownershipType: ['Private'],
      propertyType: ['Condo'],
      loanType: ['Refinancing'],
      rateType: ['Floating'],
      canonicalKey: 'U*****B|3M SORA|Condo|Refinancing|300000'
    }

    const record = mapPackageToRecord(pkg)
    expect(record.fields.bankName).toBe('UOB')
    expect(record.fields.ownershipType).toEqual(['Private'])
    expect(record.fields.canonicalKey).toBe(pkg.canonicalKey)
    expect(record.fields.minLoanAmount).toBe(300000)
  })
}) 