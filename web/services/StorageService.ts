/**
 * Storage Service for Schema Inspector Web App
 * Handles CRUD operations for configurations, field mappings, and package sessions
 * Uses Airtable as the backend storage
 */

export interface StorageConfig {
  apiKey: string
  baseId: string
  configurationsTableId: string
  fieldMappingsTableId: string
  packageSessionsTableId: string
  packagesTableId: string
}

export interface Configuration {
  configId: string
  name: string
  description?: string
  apiKey: string
  baseId: string
  tableId: string
  createdAt: string
  updatedAt: string
  active: boolean
  lastTested?: string
}

export interface FieldMapping {
  mappingId: string
  configId: string
  codeField: string
  airtableField: string
  fieldType: 'string' | 'number' | 'boolean' | 'date' | 'array' | 'object'
  required: boolean
  validated: boolean
  validationDate?: string
  createdAt: string
  updatedAt: string
}

export interface PackageSession {
  sessionId: string
  name: string
  source: 'WhatsApp Extension' | 'Manual Entry' | 'API Import' | 'Bulk Upload'
  configId: string
  packageCount: number
  status: 'pending' | 'synced' | 'partial' | 'error'
  createdAt: string
  updatedAt: string
  syncedAt?: string
  errorMessage?: string
  metadata?: string
}

export interface StoragePackage {
  packageId: string
  sessionId: string
  bank: string
  packageName: string
  propertyType: 'HDB' | 'Private' | 'Both'
  minLoanAmount: number
  year1InterestType?: string
  year2InterestType?: string
  year3InterestType?: string
  year4InterestType?: string
  year5InterestType?: string
  thereafterInterestType?: string
  lockInPeriod?: number
  remarks?: string
  status: 'pending' | 'synced' | 'conflict' | 'error'
  createdAt: string
  syncedAt?: string
  conflictReason?: string
  rawData?: string
}

export class StorageService {
  private config: StorageConfig
  private baseUrl: string

  constructor(config: StorageConfig) {
    this.config = config
    this.baseUrl = 'https://api.airtable.com/v0'
  }

  private async makeRequest(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    tableId: string,
    endpoint = '',
    data?: any
  ): Promise<any> {
    const url = `${this.baseUrl}/${this.config.baseId}/${tableId}${endpoint}`
    
    const response = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: data ? JSON.stringify(data) : undefined,
    })

    if (!response.ok) {
      throw new Error(`Storage API error: ${response.status} ${response.statusText}`)
    }

    return response.json()
  }

  // Configuration Management
  async createConfiguration(config: Omit<Configuration, 'configId' | 'createdAt' | 'updatedAt'>): Promise<Configuration> {
    const configId = `config_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const now = new Date().toISOString()

    // First, let's check what fields actually exist in the table
    try {
      const schemaResponse = await fetch(`https://api.airtable.com/v0/meta/bases/${this.config.baseId}/tables`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (schemaResponse.ok) {
        const schemaData = await schemaResponse.json()
        const table = schemaData.tables?.find((t: any) => t.id === this.config.configurationsTableId)
        
        if (table) {
          console.log('Available fields in table:', table.fields.map((f: any) => f.name))
        }
      }
    } catch (error) {
      console.log('Could not fetch schema, proceeding with standard field names')
    }

    // Try with minimal required fields first
    const data = {
      fields: {
        'Config ID': configId,
        'Name': config.name,
        'Description': config.description || '',
        'API Key': config.apiKey,
        'Base ID': config.baseId,
        'Table ID': config.tableId,
        'Active': config.active || false
      }
    }

    console.log('Attempting to create configuration with data:', data)
    const response = await this.makeRequest('POST', this.config.configurationsTableId, '', data)
    return this.mapConfigurationFromAirtable(response)
  }

  async getConfigurations(): Promise<Configuration[]> {
    const response = await this.makeRequest('GET', this.config.configurationsTableId)
    return response.records.map((record: any) => this.mapConfigurationFromAirtable(record))
  }

  async getConfiguration(configId: string): Promise<Configuration | null> {
    const response = await this.makeRequest('GET', this.config.configurationsTableId, `?filterByFormula={Config ID}="${configId}"`)
    if (response.records.length === 0) return null
    return this.mapConfigurationFromAirtable(response.records[0])
  }

  async updateConfiguration(configId: string, updates: Partial<Configuration>): Promise<Configuration> {
    const configurations = await this.getConfigurations()
    const config = configurations.find(c => c.configId === configId)
    
    if (!config) {
      throw new Error(`Configuration with ID ${configId} not found`)
    }

    const data = {
      fields: {
        'Name': updates.name ?? config.name,
        'Description': updates.description ?? config.description,
        'API Key': updates.apiKey ?? config.apiKey,
        'Base ID': updates.baseId ?? config.baseId,
        'Table ID': updates.tableId ?? config.tableId,
        'Active': updates.active ?? config.active,
        'Last Tested': updates.lastTested ?? config.lastTested,
        'Updated At': new Date().toISOString()
      }
    }

    // Get the Airtable record ID for this configuration
    const allRecords = await this.makeRequest('GET', this.config.configurationsTableId)
    const record = allRecords.records.find((r: any) => r.fields['Config ID'] === configId)
    
    if (!record) {
      throw new Error(`Configuration record with ID ${configId} not found`)
    }

    const response = await this.makeRequest('PATCH', this.config.configurationsTableId, `/${record.id}`, data)
    return this.mapConfigurationFromAirtable(response)
  }

  async deleteConfiguration(configId: string): Promise<void> {
    // Get all records to find the Airtable record ID
    const response = await this.makeRequest('GET', this.config.configurationsTableId)
    const record = response.records.find((r: any) => r.fields['Config ID'] === configId)
    
    if (!record) {
      throw new Error(`Configuration with ID ${configId} not found`)
    }

    await this.makeRequest('DELETE', this.config.configurationsTableId, `/${record.id}`)
  }

  // Field Mapping Management
  async createFieldMapping(mapping: Omit<FieldMapping, 'mappingId' | 'createdAt' | 'updatedAt'>): Promise<FieldMapping> {
    const mappingId = `mapping_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const now = new Date().toISOString()

    const data = {
      fields: {
        'Mapping ID': mappingId,
        'Config ID': mapping.configId,
        'Code Field': mapping.codeField,
        'Airtable Field': mapping.airtableField,
        'Field Type': mapping.fieldType,
        'Required': mapping.required,
        'Validated': mapping.validated,
        'Validation Date': mapping.validationDate || null,
        'Created At': now,
        'Updated At': now
      }
    }

    const response = await this.makeRequest('POST', this.config.fieldMappingsTableId, '', data)
    return this.mapFieldMappingFromAirtable(response)
  }

  async getFieldMappings(configId: string): Promise<FieldMapping[]> {
    const response = await this.makeRequest('GET', this.config.fieldMappingsTableId, `?filterByFormula={Config ID}="${configId}"`)
    return response.records.map((record: any) => this.mapFieldMappingFromAirtable(record))
  }

  async updateFieldMapping(mappingId: string, updates: Partial<FieldMapping>): Promise<FieldMapping> {
    const data = {
      fields: {
        'Airtable Field': updates.airtableField,
        'Field Type': updates.fieldType,
        'Required': updates.required,
        'Validated': updates.validated,
        'Validation Date': updates.validationDate,
        'Updated At': new Date().toISOString()
      }
    }

    const response = await this.makeRequest('PATCH', this.config.fieldMappingsTableId, `/${mappingId}`, data)
    return this.mapFieldMappingFromAirtable(response)
  }

  async deleteFieldMapping(mappingId: string): Promise<void> {
    await this.makeRequest('DELETE', this.config.fieldMappingsTableId, `/${mappingId}`)
  }

  // Package Session Management
  async createPackageSession(session: Omit<PackageSession, 'sessionId' | 'createdAt' | 'updatedAt'>): Promise<PackageSession> {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const now = new Date().toISOString()

    const data = {
      fields: {
        'Session ID': sessionId,
        'Name': session.name,
        'Source': session.source,
        'Config ID': session.configId,
        'Package Count': session.packageCount,
        'Status': session.status,
        'Created At': now,
        'Updated At': now,
        'Synced At': session.syncedAt || null,
        'Error Message': session.errorMessage || '',
        'Metadata': session.metadata || ''
      }
    }

    const response = await this.makeRequest('POST', this.config.packageSessionsTableId, '', data)
    return this.mapPackageSessionFromAirtable(response)
  }

  async getPackageSessions(): Promise<PackageSession[]> {
    const response = await this.makeRequest('GET', this.config.packageSessionsTableId)
    return response.records.map((record: any) => this.mapPackageSessionFromAirtable(record))
  }

  async updatePackageSession(sessionId: string, updates: Partial<PackageSession>): Promise<PackageSession> {
    const data = {
      fields: {
        'Name': updates.name,
        'Status': updates.status,
        'Package Count': updates.packageCount,
        'Updated At': new Date().toISOString(),
        'Synced At': updates.syncedAt,
        'Error Message': updates.errorMessage || ''
      }
    }

    const response = await this.makeRequest('PATCH', this.config.packageSessionsTableId, `/${sessionId}`, data)
    return this.mapPackageSessionFromAirtable(response)
  }

  // Package Management
  async createPackages(packages: Omit<StoragePackage, 'packageId' | 'createdAt'>[]): Promise<StoragePackage[]> {
    const records = packages.map(pkg => {
      const packageId = `pkg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      return {
        fields: {
          'Package ID': packageId,
          'Session ID': pkg.sessionId,
          'Bank': pkg.bank,
          'Package Name': pkg.packageName,
          'Property Type': pkg.propertyType,
          'Min Loan Amount': pkg.minLoanAmount,
          'Year 1 Interest Type': pkg.year1InterestType || '',
          'Year 2 Interest Type': pkg.year2InterestType || '',
          'Year 3 Interest Type': pkg.year3InterestType || '',
          'Year 4 Interest Type': pkg.year4InterestType || '',
          'Year 5 Interest Type': pkg.year5InterestType || '',
          'Thereafter Interest Type': pkg.thereafterInterestType || '',
          'Lock In Period': pkg.lockInPeriod || null,
          'Remarks': pkg.remarks || '',
          'Status': pkg.status,
          'Created At': new Date().toISOString(),
          'Synced At': pkg.syncedAt || null,
          'Conflict Reason': pkg.conflictReason || '',
          'Raw Data': pkg.rawData || ''
        }
      }
    })

    const data = { records }
    const response = await this.makeRequest('POST', this.config.packagesTableId, '', data)
    return response.records.map((record: any) => this.mapPackageFromAirtable(record))
  }

  async getPackagesBySession(sessionId: string): Promise<StoragePackage[]> {
    const response = await this.makeRequest('GET', this.config.packagesTableId, `?filterByFormula={Session ID}="${sessionId}"`)
    return response.records.map((record: any) => this.mapPackageFromAirtable(record))
  }

  async updatePackageStatus(packageId: string, status: StoragePackage['status'], conflictReason?: string): Promise<StoragePackage> {
    const data = {
      fields: {
        'Status': status,
        'Synced At': status === 'synced' ? new Date().toISOString() : null,
        'Conflict Reason': conflictReason || ''
      }
    }

    const response = await this.makeRequest('PATCH', this.config.packagesTableId, `/${packageId}`, data)
    return this.mapPackageFromAirtable(response)
  }

  // Helper methods to map Airtable records to our interfaces
  private mapConfigurationFromAirtable(record: any): Configuration {
    return {
      configId: record.fields['Config ID'],
      name: record.fields['Name'],
      description: record.fields['Description'],
      apiKey: record.fields['API Key'],
      baseId: record.fields['Base ID'],
      tableId: record.fields['Table ID'],
      createdAt: record.fields['Created At'],
      updatedAt: record.fields['Updated At'],
      active: record.fields['Active'],
      lastTested: record.fields['Last Tested']
    }
  }

  private mapFieldMappingFromAirtable(record: any): FieldMapping {
    return {
      mappingId: record.fields['Mapping ID'],
      configId: record.fields['Config ID'],
      codeField: record.fields['Code Field'],
      airtableField: record.fields['Airtable Field'],
      fieldType: record.fields['Field Type'],
      required: record.fields['Required'],
      validated: record.fields['Validated'],
      validationDate: record.fields['Validation Date'],
      createdAt: record.fields['Created At'],
      updatedAt: record.fields['Updated At']
    }
  }

  private mapPackageSessionFromAirtable(record: any): PackageSession {
    return {
      sessionId: record.fields['Session ID'],
      name: record.fields['Name'],
      source: record.fields['Source'],
      configId: record.fields['Config ID'],
      packageCount: record.fields['Package Count'],
      status: record.fields['Status'],
      createdAt: record.fields['Created At'],
      updatedAt: record.fields['Updated At'],
      syncedAt: record.fields['Synced At'],
      errorMessage: record.fields['Error Message'],
      metadata: record.fields['Metadata']
    }
  }

  private mapPackageFromAirtable(record: any): StoragePackage {
    return {
      packageId: record.fields['Package ID'],
      sessionId: record.fields['Session ID'],
      bank: record.fields['Bank'],
      packageName: record.fields['Package Name'],
      propertyType: record.fields['Property Type'],
      minLoanAmount: record.fields['Min Loan Amount'],
      year1InterestType: record.fields['Year 1 Interest Type'],
      year2InterestType: record.fields['Year 2 Interest Type'],
      year3InterestType: record.fields['Year 3 Interest Type'],
      year4InterestType: record.fields['Year 4 Interest Type'],
      year5InterestType: record.fields['Year 5 Interest Type'],
      thereafterInterestType: record.fields['Thereafter Interest Type'],
      lockInPeriod: record.fields['Lock In Period'],
      remarks: record.fields['Remarks'],
      status: record.fields['Status'],
      createdAt: record.fields['Created At'],
      syncedAt: record.fields['Synced At'],
      conflictReason: record.fields['Conflict Reason'],
      rawData: record.fields['Raw Data']
    }
  }
}
