/**
 * Configuration Service
 * Manages Schema Inspector configurations using Airtable as the backend
 */

import { StorageService, Configuration } from './StorageService'
import { AirtableProxy, ConnectionTestResult } from './AirtableProxy'

export interface ConfigurationServiceConfig {
  // Master Airtable credentials for storing configurations
  masterApiKey: string
  masterBaseId: string
  configurationsTableId: string
}

export interface ConfigurationWithStatus extends Configuration {
  connectionStatus: 'success' | 'error' | 'untested'
  lastConnectionTest?: string
  connectionError?: string
}

export class ConfigurationService {
  private storageService: StorageService
  private config: ConfigurationServiceConfig

  constructor(config: ConfigurationServiceConfig) {
    this.config = config
    this.storageService = new StorageService({
      apiKey: config.masterApiKey,
      baseId: config.masterBaseId,
      configurationsTableId: config.configurationsTableId,
      fieldMappingsTableId: 'tblFieldMappings', // Default values
      packageSessionsTableId: 'tblPackageSessions',
      packagesTableId: 'tblPackages'
    })
  }

  /**
   * Load all configurations from Airtable
   */
  async loadConfigurations(): Promise<ConfigurationWithStatus[]> {
    try {
      console.log('ConfigurationService: Attempting to load from Airtable...')
      const configurations = await this.storageService.getConfigurations()
      console.log('ConfigurationService: Loaded from Airtable:', configurations.length, 'configurations')
      
      // Add connection status from localStorage (for client-side caching)
      const storedStatus = localStorage.getItem('connection_status')
      const statusMap = storedStatus ? JSON.parse(storedStatus) : {}
      
      // Clean up localStorage backup since Airtable is working
      localStorage.removeItem('airtable_configurations')
      
      return configurations.map(config => ({
        ...config,
        connectionStatus: statusMap[config.configId] || 'untested',
        lastConnectionTest: statusMap[`${config.configId}_lastTest`],
        connectionError: statusMap[`${config.configId}_error`]
      }))
    } catch (error) {
      console.error('Failed to load configurations from Airtable:', error)
      
      // Only use localStorage as fallback if Airtable is completely unavailable
      // and warn the user
      const storedConfigs = localStorage.getItem('airtable_configurations')
      console.log('ConfigurationService: Checking localStorage fallback...', storedConfigs ? 'Found' : 'Not found')
      
      if (storedConfigs) {
        console.warn('Using localStorage fallback - Airtable may be unavailable')
        const configs = JSON.parse(storedConfigs) as Configuration[]
        console.log('ConfigurationService: localStorage configs:', configs.length)
        
        const storedStatus = localStorage.getItem('connection_status')
        const statusMap = storedStatus ? JSON.parse(storedStatus) : {}
        
        return configs.map(config => ({
          ...config,
          connectionStatus: statusMap[config.configId] || 'untested',
          lastConnectionTest: statusMap[`${config.configId}_lastTest`],
          connectionError: statusMap[`${config.configId}_error`]
        }))
      }
      
      console.log('ConfigurationService: No configurations found in localStorage either')
      return []
    }
  }

  /**
   * Save configuration to Airtable
   */
  async saveConfiguration(config: Omit<Configuration, 'configId' | 'createdAt' | 'updatedAt'>): Promise<Configuration> {
    try {
      const newConfig = await this.storageService.createConfiguration(config)
      return newConfig
    } catch (error) {
      console.error('Failed to save configuration to Airtable:', error)
      throw new Error('Failed to save configuration to Airtable. Please check your master configuration.')
    }
  }

  /**
   * Update an existing configuration
   */
  async updateConfiguration(configId: string, updates: Partial<Configuration>): Promise<void> {
    try {
      await this.storageService.updateConfiguration(configId, {
        ...updates,
        updatedAt: new Date().toISOString()
      })
    } catch (error) {
      console.error('Failed to update configuration:', error)
      throw new Error('Failed to update configuration in Airtable. Please check your master configuration.')
    }
  }

  /**
   * Delete configuration from Airtable
   */
  async deleteConfiguration(configId: string): Promise<void> {
    try {
      await this.storageService.deleteConfiguration(configId)
      
      // Remove connection status
      const statusMap = JSON.parse(localStorage.getItem('connection_status') || '{}')
      delete statusMap[configId]
      delete statusMap[`${configId}_lastTest`]
      delete statusMap[`${configId}_error`]
      localStorage.setItem('connection_status', JSON.stringify(statusMap))
      
    } catch (error) {
      console.error('Failed to delete configuration from Airtable:', error)
      throw new Error('Failed to delete configuration from Airtable. Please check your master configuration.')
    }
  }

  /**
   * Test connection to an Airtable configuration
   */
  async testConnection(config: Configuration): Promise<ConnectionTestResult> {
    console.log('🔍 Testing connection for config:', {
      configId: config.configId,
      name: config.name,
      baseId: config.baseId,
      tableId: config.tableId,
      apiKey: config.apiKey ? config.apiKey.substring(0, 10) + '...' : 'Missing'
    })
    
    try {
      const result = await AirtableProxy.testConnection(config.apiKey, config.baseId, config.tableId)
      
      console.log('🔍 Connection test result:', result)
      
      // Update connection status in localStorage
      const statusMap = JSON.parse(localStorage.getItem('connection_status') || '{}')
      statusMap[config.configId] = result.success ? 'success' : 'error'
      statusMap[`${config.configId}_lastTest`] = new Date().toISOString()
      if (result.error) {
        statusMap[`${config.configId}_error`] = result.error
        console.log('❌ Connection test failed:', result.error)
      } else {
        delete statusMap[`${config.configId}_error`]
        console.log('✅ Connection test successful!')
      }
      localStorage.setItem('connection_status', JSON.stringify(statusMap))
      
      // Update last tested time in the configuration
      try {
        await this.updateConfiguration(config.configId, {
          lastTested: new Date().toISOString()
        })
        console.log('✅ Updated lastTested timestamp in Airtable')
      } catch (updateError) {
        console.log('⚠️ Failed to update lastTested timestamp:', updateError)
        // Don't fail the connection test just because we couldn't update the timestamp
      }
      
      return result
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown connection error'
      console.log('❌ Connection test threw error:', errorMessage)
      
      // Update connection status to error
      const statusMap = JSON.parse(localStorage.getItem('connection_status') || '{}')
      statusMap[config.configId] = 'error'
      statusMap[`${config.configId}_lastTest`] = new Date().toISOString()
      statusMap[`${config.configId}_error`] = errorMessage
      localStorage.setItem('connection_status', JSON.stringify(statusMap))
      
      return {
        success: false,
        error: errorMessage
      }
    }
  }

  /**
   * Set a configuration as active
   */
  async setActiveConfiguration(configId: string): Promise<void> {
    try {
      const configurations = await this.loadConfigurations()
      
      // Update all configurations to set only the specified one as active
      for (const config of configurations) {
        await this.updateConfiguration(config.configId, {
          active: config.configId === configId
        })
      }
    } catch (error) {
      console.error('Failed to set active configuration:', error)
      throw new Error('Failed to set active configuration in Airtable. Please check your master configuration.')
    }
  }

  /**
   * Get the currently active configuration
   */
  async getActiveConfiguration(): Promise<ConfigurationWithStatus | null> {
    console.log('ConfigurationService: Loading configurations...')
    const configurations = await this.loadConfigurations()
    console.log('ConfigurationService: Loaded configurations:', configurations.length)
    console.log('ConfigurationService: Configuration details:', configurations.map(c => ({
      name: c.name,
      configId: c.configId,
      active: c.active
    })))
    
    const activeConfig = configurations.find(c => c.active)
    console.log('ConfigurationService: Active configuration found:', activeConfig ? activeConfig.name : 'None')
    
    return activeConfig || null
  }



  /**
   * Clean up old localStorage data and force refresh from Airtable
   */
  async cleanupAndRefresh(): Promise<void> {
    // Clear old localStorage data
    localStorage.removeItem('airtable_configurations')
    
    // Keep connection status but clean up orphaned entries
    const statusMap = JSON.parse(localStorage.getItem('connection_status') || '{}')
    const configurations = await this.loadConfigurations()
    const validConfigIds = new Set(configurations.map(c => c.configId))
    
    // Remove status entries for configs that no longer exist
    Object.keys(statusMap).forEach(key => {
      const configId = key.replace('_lastTest', '').replace('_error', '')
      if (!validConfigIds.has(configId)) {
        delete statusMap[key]
      }
    })
    
    localStorage.setItem('connection_status', JSON.stringify(statusMap))
  }
}
