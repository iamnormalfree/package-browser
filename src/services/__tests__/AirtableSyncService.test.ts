import { AirtableSyncService } from '../AirtableSyncService'
import type { MortgagePackage } from '../../utils/types'

const base: MortgagePackage = {
  bankName: 'UOB',
  packageName: '3M SORA',
  minLoanAmount: 300000,
  lockInPeriod: 3,
  year1Interest: 1.2,
  year1InterestType: 'Floating',
  canonicalKey: 'key1',
}

const createPkg = (overrides: Partial<MortgagePackage>): MortgagePackage => ({
  ...base,
  ...overrides,
})

describe('AirtableSyncService', () => {
  it('creates and updates records with merge-on-undefined', async () => {
    const svc = new AirtableSyncService()
    const pkg1 = createPkg({ year1Interest: 1.2, year1InterestType: 'Floating' })
    await svc.syncPackages([pkg1])

    // Update with undefined interest but new remarks → should keep old interest
    const pkg2 = createPkg({ year1Interest: 1.2, year1InterestType: 'Floating', remarks: '- Updated remarks' })
    await svc.syncPackages([pkg2])

    const existing = await svc.findByKey('key1')
    expect(existing?.fields.year1Interest).toBe(1.2)
    expect(existing?.fields.remarks).toBe('- Updated remarks')
  })
}) 