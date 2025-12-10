import { buildCanonicalKey } from '../KeyBuilder'

// Minimal fixture with representative UOB examples (placeholder for 14 real examples)
const fixtures = [
  {
    bankName: 'UOB',
    packageName: '3M SORA',
    propertyType: ['Private'],
    loanType: ['Refinancing'],
    minLoanAmount: 300000,
  },
  {
    bankName: 'UOB',
    packageName: '3M SORA',
    propertyType: ['HDB'],
    loanType: ['Refinancing'],
    minLoanAmount: 300000,
  },
  {
    bankName: 'UOB',
    packageName: '2-Yrs Fixed',
    propertyType: ['Private'],
    loanType: ['Purchase'],
    minLoanAmount: 500000,
  },
]

describe('CanonicalKey uniqueness', () => {
  it('all canonical keys are unique across fixtures', () => {
    const keys = fixtures.map(f => buildCanonicalKey(f as any))
    const unique = new Set(keys)
    expect(unique.size).toBe(keys.length)
  })
}) 