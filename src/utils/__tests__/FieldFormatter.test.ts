import { formatLegalBlock, formatRemarks, formatAdditionalInfo } from '../FieldFormatter'

describe('FieldFormatter', () => {
  describe('formatLegalBlock', () => {
    it('formats string input', () => {
      const input = '0.2% of loan / Max $2,000'
      const expected = '- 0.2% of loan\n- Max $2,000'
      expect(formatLegalBlock(input)).toBe(expected)
    })

    it('formats array of strings', () => {
      const input = ['0.15% of loan', 'Cap $1,800']
      const expected = '- 0.15% of loan\n- Cap $1,800'
      expect(formatLegalBlock(input)).toBe(expected)
    })

    it('formats structured tiers', () => {
      const input = [
        { pct: 0.15, cap: 1800 },
        { pct: 0.2, cap: 2000 }
      ]
      const expected = '- 0.15% (cap $1,800)\n- 0.2% (cap $2,000)'
      expect(formatLegalBlock(input)).toBe(expected)
    })
  })

  describe('formatRemarks', () => {
    it('formats remarks string', () => {
      const input = 'Free conversion; Waiver due to sale'
      const expected = '- Free conversion\n- Waiver due to sale'
      expect(formatRemarks(input)).toBe(expected)
    })
  })

  describe('formatAdditionalInfo', () => {
    it('formats additional info array', () => {
      const input = ['Progressive payment allowed', 'ETF waiver']
      const expected = '- Progressive payment allowed\n- ETF waiver'
      expect(formatAdditionalInfo(input)).toBe(expected)
    })
  })
}) 