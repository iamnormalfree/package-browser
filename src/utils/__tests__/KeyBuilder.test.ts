import { buildCanonicalKey, maskBankName, snapToTier } from '../KeyBuilder'

describe('KeyBuilder Utility', () => {
  test('maskBankName masks correctly', () => {
    expect(maskBankName('DBS')).toBe('D*****S')
    expect(maskBankName('OCBC')).toBe('O*****C')
  })

  test('snapToTier keeps exact bank threshold (rounded to nearest 1,000)', () => {
    expect(snapToTier(100000)).toBe(100000)
    expect(snapToTier(260000)).toBe(260000)
    expect(snapToTier(450123)).toBe(450000)
  })

  test('multi-value arrays are sorted and joined deterministically', () => {
    const pkg = {
      bankName: 'Maybank',
      packageName: '3-Yrs Fixed',
      propertyType: ['Private', 'EC'],
      loanType: ['Refinancing', 'Purchase'],
      minLoanAmount: 450000,
    }

    const key = buildCanonicalKey(pkg as any)
    expect(key).toBe('M*****k|3-Yrs Fixed|EC+Private|Purchase+Refinancing|450000')
  })

  test('buildCanonicalKey builds deterministic key', () => {
    const pkg = {
      bankName: 'UOB',
      packageName: '3M SORA',
      propertyType: ['Private', 'HDB'],
      loanType: ['Refinancing'],
      minLoanAmount: 260000,
    }

    const key = buildCanonicalKey(pkg as any)
    expect(key).toBe('U*****B|3M SORA|HDB+Private|Refinancing|260000')
  })
}) 