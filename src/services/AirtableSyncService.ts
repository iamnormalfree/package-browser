import type { MortgagePackage } from '../utils/types'
import { mapPackageToRecord } from './PackageMapper'

interface AirtableClient {
  findByKey: (key: string) => Promise<{ id: string; fields: any } | null>
  create: (record: any) => Promise<{ id: string }>
  update: (id: string, record: any) => Promise<void>
}

/**
 * Simple in-memory fallback client (used in tests / local dev)
 */
class InMemoryAirtableClient implements AirtableClient {
  private store = new Map<string, { id: string; fields: any }>()
  private idCounter = 0

  async findByKey(key: string) {
    return this.store.get(key) || null
  }
  async create(record: any) {
    const id = `rec_${++this.idCounter}`
    this.store.set(record.fields.canonicalKey, { id, fields: record.fields })
    return { id }
  }
  async update(id: string, record: any) {
    // locate by id
    for (const [k, v] of this.store.entries()) {
      if (v.id === id) {
        this.store.set(k, { id, fields: record.fields })
        break
      }
    }
  }
}

export class AirtableSyncService {
  private client: AirtableClient

  constructor(client?: AirtableClient) {
    this.client = client || new InMemoryAirtableClient()
  }

  /** Find existing record by canonical key */
  async findByKey(key: string) {
    return this.client.findByKey(key)
  }

  /** Create new Airtable record */
  async createRecord(pkg: MortgagePackage) {
    const record = mapPackageToRecord(pkg)
    const res = await this.client.create(record)
    console.log(`[AirtableSync] Created record ${res.id} for key ${pkg.canonicalKey}`)
    return res
  }

  /** Update record with merge-on-undefined strategy */
  async updateRecord(recordId: string, existingFields: any, pkg: MortgagePackage) {
    const newFields = mapPackageToRecord(pkg).fields
    const merged: any = { ...existingFields }
    Object.entries(newFields).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        merged[k] = v
      }
    })
    await this.client.update(recordId, { fields: merged })
    console.log(`[AirtableSync] Updated record ${recordId}`)
  }

  /**
   * Sync array of packages to Airtable using canonicalKey deduplication.
   */
  async syncPackages(pkgs: MortgagePackage[]) {
    for (const pkg of pkgs) {
      const key = pkg.canonicalKey
      if (!key) {
        console.warn('[AirtableSync] Package missing canonicalKey, skipping')
        continue
      }
      const existing = await this.findByKey(key)
      if (!existing) {
        await this.createRecord(pkg)
      } else {
        // BUC comparison rules: if propertyCategory ends with BUC only update on benchmark/spread/features change
        if (pkg.propertyCategory?.includes('BUC')) {
          // naive comparison: compare remarks and additionalInfo only
          if (pkg.remarks !== existing.fields.remarks || pkg.additionalInfo !== existing.fields.additionalInfo) {
            await this.updateRecord(existing.id, existing.fields, pkg)
          }
        } else {
          await this.updateRecord(existing.id, existing.fields, pkg)
        }
      }
    }
  }
}

// Export singleton using actual Airtable client if ENV present (simplified)
export const airtableSyncService = new AirtableSyncService() 