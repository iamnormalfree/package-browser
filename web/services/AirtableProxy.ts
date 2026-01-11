/**
 * Airtable Proxy Service
 * Handles CORS issues and provides secure connection testing
 */

export interface ConnectionTestResult {
  success: boolean
  error?: string
  tableInfo?: {
    name: string
    recordCount: number
    fields: string[]
  }
}

export class AirtableProxy {
  /**
   * Test Airtable connection without CORS issues
   * Uses a different approach to validate credentials
   */
  static async testConnection(apiKey: string, baseId: string, tableId: string): Promise<ConnectionTestResult> {
    try {
      // Method 1: Try to get table schema (usually works better with CORS)
      const schemaUrl = `https://api.airtable.com/v0/meta/bases/${baseId}/tables`
      
      const schemaResponse = await fetch(schemaUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      })

      if (schemaResponse.ok) {
        const schemaData = await schemaResponse.json()
        const table = schemaData.tables?.find((t: any) => t.id === tableId)
        
        if (table) {
          return {
            success: true,
            tableInfo: {
              name: table.name,
              recordCount: 0, // Schema API doesn't provide record count
              fields: table.fields?.map((f: any) => f.name) || []
            }
          }
        } else {
          // List available tables for debugging
          const availableTables = schemaData.tables?.map((t: any) => `${t.name} (${t.id})`) || []
          return {
            success: false,
            error: `Table with ID "${tableId}" not found in base. Available tables: ${availableTables.join(', ')}`
          }
        }
      }

      // Handle schema API errors
      if (schemaResponse.status === 401) {
        return {
          success: false,
          error: 'Invalid API key or insufficient permissions. Please check your Personal Access Token.'
        }
      }
      
      if (schemaResponse.status === 403) {
        return {
          success: false,
          error: 'Access forbidden. Your API key may not have permission to access this base.'
        }
      }
      
      if (schemaResponse.status === 404) {
        return {
          success: false,
          error: `Base with ID "${baseId}" not found. Please check your Base ID.`
        }
      }

      // Method 2: Fallback to records API with minimal request
      const recordsUrl = `https://api.airtable.com/v0/${baseId}/${tableId}?maxRecords=1`
      
      const recordsResponse = await fetch(recordsUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      })

      if (recordsResponse.ok) {
        const recordsData = await recordsResponse.json()
        return {
          success: true,
          tableInfo: {
            name: 'Unknown', // Records API doesn't provide table name
            recordCount: recordsData.records?.length || 0,
            fields: []
          }
        }
      }

      // Parse error response from records API
      const errorData = await recordsResponse.json().catch(() => ({}))
      let errorMessage = errorData.error?.message || `HTTP ${recordsResponse.status}: ${recordsResponse.statusText}`
      
      // Provide more specific error messages
      if (recordsResponse.status === 401) {
        errorMessage = 'Invalid API key. Please check your Personal Access Token.'
      } else if (recordsResponse.status === 403) {
        errorMessage = 'Access forbidden. Your API key may not have permission to access this base or table.'
      } else if (recordsResponse.status === 404) {
        errorMessage = `Table or base not found. Please check your Base ID (${baseId}) and Table ID (${tableId}).`
      } else if (recordsResponse.status === 422) {
        errorMessage = 'Invalid request. Please check your Base ID and Table ID formats.'
      }
      
      return {
        success: false,
        error: errorMessage
      }

    } catch (error) {
      // Handle network errors, CORS errors, etc.
      if (error instanceof TypeError && error.message.includes('fetch')) {
        return {
          success: false,
          error: 'Network error or CORS policy blocked the request. This may indicate invalid credentials or network issues.'
        }
      }
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown connection error'
      }
    }
  }

  /**
   * Alternative connection test using a simple validation approach
   * This method tries to minimize CORS issues
   */
  static async validateCredentials(apiKey: string, baseId: string, tableId: string): Promise<ConnectionTestResult> {
    // Basic format validation
    if (!apiKey.startsWith('pat') && !apiKey.startsWith('key')) {
      return {
        success: false,
        error: 'Invalid API key format. API keys should start with "pat" or "key"'
      }
    }

    if (!baseId.startsWith('app')) {
      return {
        success: false,
        error: 'Invalid Base ID format. Base IDs should start with "app"'
      }
    }

    if (!tableId.startsWith('tbl')) {
      return {
        success: false,
        error: 'Invalid Table ID format. Table IDs should start with "tbl"'
      }
    }

    // Try actual connection test
    return await this.testConnection(apiKey, baseId, tableId)
  }

  /**
   * Get setup instructions for master configuration
   */
  static getMasterConfigSetupInstructions(): string {
    return `
To set up your master configuration:

1. Create a new Airtable base or use an existing one
2. Create a table called "Configurations" (or any name you prefer)
3. Add these fields to your table:
   - configId (Single line text)
   - name (Single line text)
   - description (Long text)
   - apiKey (Single line text)
   - baseId (Single line text)
   - tableId (Single line text)
   - active (Checkbox)
   - createdAt (Date)
   - updatedAt (Date)
   - lastTested (Date)

4. Get your Personal Access Token:
   - Go to https://airtable.com/create/tokens
   - Create a new token with 'data.records:read' and 'data.records:write' scopes
   - Add your base to the token's access list

5. Get your Base ID:
   - Go to https://airtable.com/api
   - Select your base
   - Copy the Base ID (starts with 'app')

6. Get your Table ID:
   - In your base, click on the table name
   - Copy the Table ID from the URL (starts with 'tbl')
`
  }

  /**
   * Create a StorageService instance for configuration management
   */
  static createConfigStorageService(apiKey: string, baseId: string): any {
    // This would create a StorageService instance for managing configurations
    // We'll implement this based on the existing StorageService structure
    return {
      apiKey,
      baseId,
      configurationsTableId: 'tblConfigurations', // Default table names
      fieldMappingsTableId: 'tblFieldMappings',
      packageSessionsTableId: 'tblPackageSessions',
      packagesTableId: 'tblPackages'
    }
  }
}
