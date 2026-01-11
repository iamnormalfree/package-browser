import React, { useState, useEffect } from 'react'
import { Configuration } from '../services/StorageService'
import { ConfigurationService } from '../services/ConfigurationService'
import { AirtableService } from '../../src/services/AirtableService'

interface DashboardStats {
  totalConfigurations: number
  activeMappings: number
  pendingPackages: number
  lastSync: string | null
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalConfigurations: 0,
    activeMappings: 0,
    pendingPackages: 0,
    lastSync: null
  })
  const [loading, setLoading] = useState(true)
  const [activeConnection, setActiveConnection] = useState<Configuration | null>(null)
  const [configService, setConfigService] = useState<ConfigurationService | null>(null)
  const [schemaData, setSchemaData] = useState<{
    totalFields: number
    mappedFields: number
    unmappedFields: number
    fieldsList: Array<{ name: string; type: string; mapped: boolean }>
  } | null>(null)
  const [schemaLoading, setSchemaLoading] = useState(false)

  const loadDashboardStats = async (connection: Configuration | null) => {
    try {
      // Reduce artificial delay for better UX
      await new Promise(resolve => setTimeout(resolve, 200))
      
      setStats({
        totalConfigurations: 3,
        activeMappings: connection ? 12 : 0,
        pendingPackages: connection ? 0 : 0,
        lastSync: connection ? new Date().toISOString() : null
      })
    } catch (error) {
      console.error('Failed to load dashboard stats:', error)
    }
  }

  const refreshSchema = async () => {
    if (!activeConnection) {
      console.warn('No active connection available for schema refresh')
      return
    }

    setSchemaLoading(true)
    try {
      // Create AirtableService with the active configuration
      const airtableService = new AirtableService({
        apiKey: activeConnection.apiKey,
        baseId: activeConnection.baseId,
        tableId: activeConnection.tableId
      })

      // Test connection first
      const connectionTest = await airtableService.testConnection()
      if (!connectionTest.success) {
        throw new Error(connectionTest.message || 'Connection test failed')
      }

      // Get the field schema from the real Airtable
      const schemaResult = await airtableService.safeGetFieldSchema(20)
      if (!schemaResult.success || !schemaResult.schema) {
        throw new Error(schemaResult.error?.userFriendlyMessage || 'Failed to retrieve schema')
      }

      // Convert schema to dashboard format
      const fields = Object.entries(schemaResult.schema.fields)
      const fieldsList = fields.map(([fieldName, fieldSchema]) => ({
        name: fieldName,
        type: fieldSchema.type,
        mapped: ['bank', 'name', 'propertyType', 'minLoanAmount'].includes(fieldName.toLowerCase().replace(/\s+/g, ''))
      }))

      const mappedCount = fieldsList.filter(f => f.mapped).length
      const totalCount = fieldsList.length

      setSchemaData({
        totalFields: totalCount,
        mappedFields: mappedCount,
        unmappedFields: totalCount - mappedCount,
        fieldsList
      })

      console.log('Schema refreshed successfully:', {
        totalFields: totalCount,
        mappedFields: mappedCount,
        unmappedFields: totalCount - mappedCount
      })
    } catch (error) {
      console.error('Failed to refresh schema:', error)
      // You could add error state handling here if needed
    } finally {
      setSchemaLoading(false)
    }
  }

  // Load master configuration and active Airtable configuration
  useEffect(() => {
    const loadActiveConfiguration = async () => {
      try {
        // Load master configuration from localStorage
        const storedMasterConfig = localStorage.getItem('master_airtable_config')
        console.log('Dashboard: Stored master config:', storedMasterConfig ? 'Found' : 'Not found')
        
        if (!storedMasterConfig) {
          console.warn('No master configuration found. Please configure master settings first.')
          return
        }

        const masterCfg = JSON.parse(storedMasterConfig)
        console.log('Dashboard: Master config parsed:', { 
          hasApiKey: !!masterCfg.apiKey, 
          hasBaseId: !!masterCfg.baseId, 
          hasTableId: !!masterCfg.tableId 
        })
        
        // Initialize ConfigurationService with master config
        const service = new ConfigurationService({
          masterApiKey: masterCfg.apiKey,
          masterBaseId: masterCfg.baseId,
          configurationsTableId: masterCfg.tableId
        })
        setConfigService(service)

        // Load the active Airtable configuration
        console.log('Dashboard: Loading active configuration...')
        const activeConfig = await service.getActiveConfiguration()
        console.log('Dashboard: Active config result:', activeConfig ? 'Found' : 'Not found')
        
        if (activeConfig) {
          console.log('Dashboard: Setting active connection:', { 
            name: activeConfig.name, 
            configId: activeConfig.configId 
          })
          setActiveConnection(activeConfig)
        } else {
          console.warn('No active Airtable configuration found. Please set an active configuration.')
        }
      } catch (error) {
        console.error('Failed to load active configuration:', error)
      }
    }

    loadActiveConfiguration()
  }, [])

  useEffect(() => {
    const initializeDashboard = async () => {
      setLoading(true)
      await loadDashboardStats(activeConnection)
      setLoading(false)
    }
    
    initializeDashboard()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
        <p className="mt-2 text-gray-600">
          Manage your Airtable configurations and field mappings
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-blue-100 rounded-md flex items-center justify-center">
                <span className="text-blue-600 text-lg">🔧</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Configurations</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalConfigurations}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-100 rounded-md flex items-center justify-center">
                <span className="text-green-600 text-lg">🔗</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Field Mappings</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.activeMappings}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-yellow-100 rounded-md flex items-center justify-center">
                <span className="text-yellow-600 text-lg">📦</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Pending Packages</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.pendingPackages}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-purple-100 rounded-md flex items-center justify-center">
                <span className="text-purple-600 text-lg">🔄</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Last Sync</p>
              <p className="text-sm font-semibold text-gray-900">
                {stats.lastSync ? 'Just now' : 'Never'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Schema Inspector */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">Schema Inspector</h3>
          <div className="flex space-x-2">
            <button
              onClick={() => window.location.href = '/config'}
              className="btn-secondary text-sm"
            >
              ⚙️ Manage Connections
            </button>
            <button
              onClick={() => window.location.href = '/mapping'}
              className="btn-primary text-sm"
              disabled={!activeConnection}
            >
              Configure Field Mappings →
            </button>
          </div>
        </div>
        
        {!activeConnection ? (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-4">🔌</div>
            <p>Connect to an Airtable base to inspect its schema</p>
            <p className="text-sm mt-2">
              <button 
                onClick={() => window.location.href = '/config'}
                className="text-blue-600 hover:text-blue-800 underline"
              >
                Set up your first connection
              </button>
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Connected to: <strong>{activeConnection.name}</strong></span>
              <div className="flex items-center space-x-2">
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  ✓ Connected
                </span>
                <button 
                  onClick={refreshSchema}
                  disabled={schemaLoading}
                  className="btn-secondary text-sm"
                >
                  {schemaLoading ? '⏳ Refreshing...' : '🔍 Refresh Schema'}
                </button>
              </div>
            </div>
            
            {/* Schema Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span className="text-blue-600 text-lg">📊</span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-blue-900">Total Fields</p>
                    <p className="text-lg font-semibold text-blue-900">
                      {schemaData ? schemaData.totalFields : '—'}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="bg-green-50 rounded-lg p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span className="text-green-600 text-lg">🔗</span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-green-900">Mapped Fields</p>
                    <p className="text-lg font-semibold text-green-900">
                      {schemaData ? schemaData.mappedFields : '—'}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="bg-yellow-50 rounded-lg p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span className="text-yellow-600 text-lg">⚠️</span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-yellow-900">Unmapped</p>
                    <p className="text-lg font-semibold text-yellow-900">
                      {schemaData ? schemaData.unmappedFields : '—'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Key Fields Preview */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Key Fields</h4>
              {!schemaData ? (
                <div className="text-center py-4 text-gray-500">
                  <p className="text-sm">Click "Refresh Schema" to load field information from your Airtable</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {schemaData.fieldsList.slice(0, 6).map((field) => (
                    <div key={field.name} className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">{field.name}</span>
                      <span className={field.mapped ? "text-green-600" : "text-yellow-600"}>
                        {field.mapped ? "✓ Mapped" : "⚠️ Unmapped"}
                      </span>
                    </div>
                  ))}
                  {schemaData.fieldsList.length > 6 && (
                    <div className="text-sm text-gray-500 text-center pt-2">
                      ... and {schemaData.fieldsList.length - 6} more fields
                    </div>
                  )}
                  <div className="text-center mt-3">
                    <button 
                      onClick={() => window.location.href = '/mapping'}
                      className="text-blue-600 hover:text-blue-800 text-sm underline"
                    >
                      View all fields and configure mappings →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>



      {/* Recent Activity */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
        <div className="space-y-3">
          <div className="flex items-center text-sm text-gray-600">
            <span className="w-2 h-2 bg-green-400 rounded-full mr-3"></span>
            Schema inspection completed for "Mortgage Packages" base
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <span className="w-2 h-2 bg-blue-400 rounded-full mr-3"></span>
            Field mappings updated for HSBC parser
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <span className="w-2 h-2 bg-yellow-400 rounded-full mr-3"></span>
            34 packages parsed from OCBC rate sheet
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
