import React, { useState, useEffect } from 'react'
import { airtableConfigService, AirtableConfig } from '../../src/services/AirtableConfigService'

const ConfigurationManager: React.FC = () => {
  // State for Airtable configurations
  const [airtableConfigs, setAirtableConfigs] = useState<AirtableConfig[]>([])
  const [activeConfig, setActiveConfig] = useState<AirtableConfig | null>(null)
  const [loading, setLoading] = useState(false)
  const [testingConnection, setTestingConnection] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingConfig, setEditingConfig] = useState<AirtableConfig | null>(null)
  
  // Tab management
  const [activeTab, setActiveTab] = useState<'connections' | 'import-export'>('connections')
  
  // Form state for new/edit configuration
  const [formConfig, setFormConfig] = useState({
    name: '',
    description: '',
    apiKey: '',
    baseId: '',
    tableId: ''
  })

  // Export/Import state
  const [showImportModal, setShowImportModal] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [importData, setImportData] = useState<string>('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingConfig, setEditingConfig] = useState<AirtableConfig | null>(null)
  const [testingConnection, setTestingConnection] = useState<string | null>(null)

  // Form state for new/edit configuration
  const [formConfig, setFormConfig] = useState({
    name: '',
    description: '',
    apiKey: '',
    baseId: '',
    tableId: ''
  })

  useEffect(() => {
    loadConfigurations()
  }, [])

  const loadConfigurations = async () => {
    setLoading(true)
    try {
      const savedConfigs = await airtableConfigService.getConfigs()
      setAirtableConfigs(savedConfigs.configs)
      
      // Load active configuration if available
      if (savedConfigs.activeConfigId) {
        const active = savedConfigs.configs.find(c => c.id === savedConfigs.activeConfigId)
        if (active) {
          setActiveConfig(active)
        }
      }
    } catch (error) {
      console.error('Failed to load configurations:', error)
      setAirtableConfigs([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    initializeService()
  }, [])

  const initializeService = async () => {
    // Check if master configuration exists in localStorage
    const storedMasterConfig = localStorage.getItem('master_airtable_config')
    if (storedMasterConfig) {
      const masterCfg = JSON.parse(storedMasterConfig)
      setMasterConfig(masterCfg)
      
      const service = new ConfigurationService({
        masterApiKey: masterCfg.apiKey,
        masterBaseId: masterCfg.baseId,
        configurationsTableId: masterCfg.tableId
      })
      setConfigService(service)
      loadAirtableConfigurations(service)
    } else {
      setShowMasterConfig(true)
    }
  }

  const loadAirtableConfigurations = async (service?: ConfigurationService) => {
    const configServiceToUse = service || configService
    if (!configServiceToUse) return
    
    setLoading(true)
    try {
      const configs = await configServiceToUse.loadConfigurations()
      setAirtableConfigs(configs)
      
      const active = configs.find(c => c.active)
      if (active) {
        setActiveConfig(active)
      }
    } catch (error) {
      console.error('Failed to load Airtable configurations:', error)
    } finally {
      setLoading(false)
    }
  }

  const testMasterConfig = async () => {
    setTestingMaster(true)
    try {
      const service = new ConfigurationService({
        masterApiKey: masterConfig.apiKey,
        masterBaseId: masterConfig.baseId,
        configurationsTableId: masterConfig.tableId
      })
      
      // Test the connection by trying to fetch configurations
      await service.loadConfigurations()
      
      // If successful, save to localStorage and set service
      localStorage.setItem('master_airtable_config', JSON.stringify(masterConfig))
      setConfigService(service)
      setShowMasterConfig(false)
      
      // Load configurations after successful setup
      loadAirtableConfigurations(service)
      
      alert('Master configuration saved successfully!')
    } catch (error) {
      console.error('Master config test failed:', error)
      alert('Failed to connect with master configuration. Please check your credentials.')
    } finally {
      setTestingMaster(false)
    }
  }

  const loadConfigurations = async () => {
    try {
      await new Promise(resolve => setTimeout(resolve, 300))
      
      const mockConfigs: Configuration[] = [
        {
          id: 'config-1',
          name: 'Production Environment',
          description: 'Main production Airtable configuration',
          airtableConfig: {
            apiKey: 'pat****************************',
            baseId: 'appXXXXXXXXXXXXXX',
            tableId: 'tblYYYYYYYYYYYYYY'
          },
          fieldMappings: {
            packageName: 'Package Name',
            bank: 'Bank',
            propertyType: 'Property Type',
            minLoanAmount: 'Min Loan Amount',
            year1InterestType: 'Year 1 Interest',
            lockInPeriod: 'Lock-in Period',
            remarks: 'Remarks'
          },
          settings: {
            autoSync: true,
            conflictResolution: 'manual',
            batchSize: 50,
            syncInterval: 300
          },
          createdAt: '2024-01-10T09:00:00Z',
          updatedAt: '2024-01-15T14:30:00Z',
          version: '1.2.0'
        },
        {
          id: 'config-2',
          name: 'Staging Environment',
          description: 'Testing configuration for development',
          airtableConfig: {
            apiKey: 'pat****************************',
            baseId: 'appZZZZZZZZZZZZZZ',
            tableId: 'tblAAAAAAAAAAAA'
          },
          fieldMappings: {
            packageName: 'Package Name',
            bank: 'Bank',
            propertyType: 'Property Type',
            minLoanAmount: 'Min Loan Amount'
          },
          settings: {
            autoSync: false,
            conflictResolution: 'auto_local',
            batchSize: 10,
            syncInterval: 60
          },
          createdAt: '2024-01-12T11:20:00Z',
          updatedAt: '2024-01-14T16:45:00Z',
          version: '1.1.0'
        }
      ]
      
      setConfigurations(mockConfigs)
    } catch (error) {
      console.error('Failed to load configurations:', error)
    }
  }

  const exportConfigurations = () => {
    const selectedConfigurations = configurations.filter(config => 
      selectedConfigs.size === 0 || selectedConfigs.has(config.id)
    )

    const exportData: ExportData = {
      configurations: selectedConfigurations.map(config => ({
        ...config,
        airtableConfig: {
          ...config.airtableConfig,
          apiKey: exportOptions.includeApiKeys ? config.airtableConfig.apiKey : '[REDACTED]'
        }
      })),
      fieldMappings: exportOptions.includeFieldMappings ? 
        selectedConfigurations.reduce((acc, config) => ({ ...acc, ...config.fieldMappings }), {}) : {},
      settings: exportOptions.includeSettings ?
        selectedConfigurations.reduce((acc, config) => ({ ...acc, ...config.settings }), {}) : {},
      exportedAt: new Date().toISOString(),
      version: '1.0.0'
    }

    const filename = `schema-inspector-config-${new Date().toISOString().split('T')[0]}`
    
    if (exportOptions.format === 'json') {
      const dataStr = JSON.stringify(exportData, null, 2)
      downloadFile(dataStr, `${filename}.json`, 'application/json')
    } else {
      // Simple YAML conversion for demo
      const yamlStr = convertToYaml(exportData)
      downloadFile(yamlStr, `${filename}.yaml`, 'text/yaml')
    }

    setShowExportModal(false)
  }

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const convertToYaml = (data: ExportData): string => {
    // Simple YAML conversion for demo purposes
    return `# Schema Inspector Configuration Export
# Exported at: ${data.exportedAt}
# Version: ${data.version}

configurations:
${data.configurations.map(config => `  - id: ${config.id}
    name: "${config.name}"
    description: "${config.description}"
    airtableConfig:
      apiKey: "${config.airtableConfig.apiKey}"
      baseId: "${config.airtableConfig.baseId}"
      tableId: "${config.airtableConfig.tableId}"
    settings:
      autoSync: ${config.settings.autoSync}
      conflictResolution: "${config.settings.conflictResolution}"
      batchSize: ${config.settings.batchSize}
      syncInterval: ${config.settings.syncInterval}
    createdAt: "${config.createdAt}"
    updatedAt: "${config.updatedAt}"
    version: "${config.version}"`).join('\n')}

fieldMappings:
${Object.entries(data.fieldMappings).map(([key, value]) => `  ${key}: "${value}"`).join('\n')}

settings:
${Object.entries(data.settings).map(([key, value]) => `  ${key}: ${typeof value === 'string' ? `"${value}"` : value}`).join('\n')}
`
  }

  const validateImportData = (data: string): { valid: boolean, errors: string[], parsedData?: ExportData } => {
    const errors: string[] = []
    
    try {
      const parsedData = JSON.parse(data) as ExportData
      
      // Validate structure
      if (!parsedData.configurations || !Array.isArray(parsedData.configurations)) {
        errors.push('Invalid format: configurations array is required')
      }
      
      if (!parsedData.version) {
        errors.push('Invalid format: version is required')
      }
      
      // Validate each configuration
      parsedData.configurations?.forEach((config, index) => {
        if (!config.id || !config.name) {
          errors.push(`Configuration ${index + 1}: id and name are required`)
        }
        
        if (!config.airtableConfig?.baseId || !config.airtableConfig?.tableId) {
          errors.push(`Configuration ${index + 1}: Airtable baseId and tableId are required`)
        }
        
        if (!config.settings) {
          errors.push(`Configuration ${index + 1}: settings are required`)
        }
      })
      
      return { valid: errors.length === 0, errors, parsedData: errors.length === 0 ? parsedData : undefined }
    } catch (error) {
      return { valid: false, errors: ['Invalid JSON format'] }
    }
  }

  const importConfigurations = async () => {
    setImportStatus('validating')
    
    const validation = validateImportData(importData)
    
    if (!validation.valid) {
      setImportErrors(validation.errors)
      setImportStatus('error')
      return
    }
    
    setImportStatus('importing')
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const importedConfigs = validation.parsedData!.configurations.map(config => ({
        ...config,
        id: `imported-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: `${config.name} (Imported)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      
      setConfigurations(prev => [...prev, ...importedConfigs])
      setImportStatus('success')
      
      setTimeout(() => {
        setShowImportModal(false)
        setImportData('')
        setImportStatus('idle')
        setImportErrors([])
      }, 2000)
      
    } catch (error) {
      setImportErrors(['Failed to import configurations'])
      setImportStatus('error')
    }
  }

  const deleteConfiguration = async (configId: string) => {
    if (!confirm('Are you sure you want to delete this configuration?')) return
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      setConfigurations(prev => prev.filter(config => config.id !== configId))
    } catch (error) {
      console.error('Failed to delete configuration:', error)
    }
  }

  const duplicateConfiguration = async (config: Configuration) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const duplicatedConfig: Configuration = {
        ...config,
        id: `dup-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: `${config.name} (Copy)`,
        description: `Copy of ${config.description}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      setConfigurations(prev => [...prev, duplicatedConfig])
    } catch (error) {
      console.error('Failed to duplicate configuration:', error)
    }
  }

  const toggleConfigSelection = (configId: string) => {
    setSelectedConfigs(prev => {
      const newSet = new Set(prev)
      if (newSet.has(configId)) {
        newSet.delete(configId)
      } else {
        newSet.add(configId)
      }
      return newSet
    })
  }

  const selectAllConfigs = () => {
    setSelectedConfigs(new Set(configurations.map(config => config.id)))
  }

  const deselectAllConfigs = () => {
    setSelectedConfigs(new Set())
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString()
  }

  const maskApiKey = (apiKey: string) => {
    if (apiKey.length <= 8) return apiKey
    return apiKey.substring(0, 4) + '*'.repeat(apiKey.length - 8) + apiKey.substring(apiKey.length - 4)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Configuration Manager</h2>
        <p className="mt-2 text-gray-600">
          Manage your Airtable connections, configurations, and settings
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('connections')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'connections'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            🔌 Airtable Connections
          </button>
          <button
            onClick={() => setActiveTab('import-export')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'import-export'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            📁 Import/Export
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'connections' && (
        <div className="space-y-6">
          {/* Master Configuration */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Master Configuration</h3>
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <span className="text-blue-600 text-xl">⚙️</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-blue-900">Master Airtable Configuration</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Configure the master Airtable base where all configurations will be stored
                    </p>
                  </div>
                </div>
              </div>
              
              {showMasterConfig ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Master API Key
                    </label>
                    <input
                      type="password"
                      value={masterConfig.apiKey}
                      onChange={(e) => setMasterConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="pat****************************"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Master Base ID
                    </label>
                    <input
                      type="text"
                      value={masterConfig.baseId}
                      onChange={(e) => setMasterConfig(prev => ({ ...prev, baseId: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="appXXXXXXXXXXXXXX"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Configurations Table ID
                    </label>
                    <input
                      type="text"
                      value={masterConfig.tableId}
                      onChange={(e) => setMasterConfig(prev => ({ ...prev, tableId: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="tblConfigurations"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={testMasterConfig}
                      disabled={testingMaster || !masterConfig.apiKey || !masterConfig.baseId}
                      className="btn-primary"
                    >
                      {testingMaster ? 'Testing...' : 'Test & Save'}
                    </button>
                    <button
                      onClick={() => setShowMasterConfig(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-600">
                    {masterConfig.apiKey ? (
                      <span className="text-green-600">✓ Master configuration set</span>
                    ) : (
                      <span className="text-yellow-600">⚠️ Master configuration required</span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowMasterConfig(true)}
                    className="btn-secondary text-sm"
                  >
                    {masterConfig.apiKey ? 'Edit' : 'Setup'} Master Config
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Airtable Configurations */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Airtable Configurations</h3>
              <button
                onClick={() => setShowAddForm(true)}
                disabled={!masterConfig.apiKey}
                className="btn-primary"
              >
                ➕ Add Configuration
              </button>
            </div>
            
            {!masterConfig.apiKey ? (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-4">⚠️</div>
                <p>Master configuration required</p>
                <p className="text-sm">Set up your master Airtable configuration first</p>
              </div>
            ) : loading ? (
              <div className="text-center py-8">
                <div className="loading-spinner"></div>
              </div>
            ) : airtableConfigs.length > 0 ? (
              <div className="space-y-3">
                {airtableConfigs.map((config) => (
                  <div key={config.configId} className={`p-4 border rounded-lg ${
                    config.active ? 'border-blue-200 bg-blue-50' : 'border-gray-200'
                  }`}>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{config.name}</h4>
                        {config.description && (
                          <p className="text-sm text-gray-600 mt-1">{config.description}</p>
                        )}
                        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                          <span>Base: {config.baseId}</span>
                          <span>Table: {config.tableId}</span>
                          {config.lastTested && (
                            <span>Tested: {new Date(config.lastTested).toLocaleDateString()}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {config.active && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            Active
                          </span>
                        )}
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          config.connectionStatus === 'success' ? 'bg-green-100 text-green-800' :
                          config.connectionStatus === 'error' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {config.connectionStatus === 'success' ? '✓ Connected' :
                           config.connectionStatus === 'error' ? '✗ Error' : '⏳ Testing'}
                        </span>
                        <button
                          onClick={() => setEditingConfig(config)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          ✏️
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-4">📋</div>
                <p>No configurations saved</p>
                <p className="text-sm">Add your first Airtable configuration to get started</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'import-export' && (
        <div className="space-y-6">
          {/* Action Buttons */}
          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              <button
                onClick={selectAllConfigs}
                className="btn-secondary text-sm"
                disabled={configurations.length === 0}
              >
                Select All
              </button>
              <button
                onClick={deselectAllConfigs}
                className="btn-secondary text-sm"
                disabled={selectedConfigs.size === 0}
              >
                Deselect All
              </button>
            </div>
            
            <div className="flex space-x-2">
              <button
                onClick={() => setShowImportModal(true)}
                className="btn-secondary"
              >
                📥 Import Configurations
              </button>
              <button
                onClick={() => setShowExportModal(true)}
                className="btn-primary"
                disabled={configurations.length === 0}
              >
                📤 Export Configurations
              </button>
            </div>
          </div>

          {/* Selection Summary */}
      {selectedConfigs.size > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            {selectedConfigs.size} configuration{selectedConfigs.size !== 1 ? 's' : ''} selected for export
          </p>
        </div>
      )}

      {/* Configurations List */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Configurations ({configurations.length})
        </h3>

        {configurations.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">No configurations found. Create your first configuration in the Schema Inspector.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {configurations.map((config) => (
              <div
                key={config.id}
                className={`border rounded-lg p-4 transition-colors ${
                  selectedConfigs.has(config.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start space-x-4">
                  <input
                    type="checkbox"
                    checked={selectedConfigs.has(config.id)}
                    onChange={() => toggleConfigSelection(config.id)}
                    className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900">{config.name}</h4>
                      <span className="text-sm text-gray-500">v{config.version}</span>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-3">{config.description}</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Airtable Base:</span>
                        <div className="font-mono text-xs">{config.airtableConfig.baseId}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">API Key:</span>
                        <div className="font-mono text-xs">{maskApiKey(config.airtableConfig.apiKey)}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Field Mappings:</span>
                        <div>{Object.keys(config.fieldMappings).length} mappings</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Auto Sync:</span>
                        <div>{config.settings.autoSync ? 'Enabled' : 'Disabled'}</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
                      <div className="text-xs text-gray-500">
                        Created: {formatTimestamp(config.createdAt)} • 
                        Updated: {formatTimestamp(config.updatedAt)}
                      </div>
                      
                      <div className="flex space-x-2">
                        <button
                          onClick={() => duplicateConfiguration(config)}
                          className="text-sm text-blue-600 hover:text-blue-800"
                        >
                          Duplicate
                        </button>
                        <button
                          onClick={() => deleteConfiguration(config.id)}
                          className="text-sm text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Export Configurations</h3>
            </div>
            
            <div className="px-6 py-4 space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-4">
                  {selectedConfigs.size === 0 ? 'All configurations' : `${selectedConfigs.size} selected configuration${selectedConfigs.size !== 1 ? 's' : ''}`} will be exported.
                </p>
                
                <div className="space-y-3">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={exportOptions.includeApiKeys}
                      onChange={(e) => setExportOptions(prev => ({ ...prev, includeApiKeys: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Include API keys (sensitive data)</span>
                  </label>
                  
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={exportOptions.includeFieldMappings}
                      onChange={(e) => setExportOptions(prev => ({ ...prev, includeFieldMappings: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Include field mappings</span>
                  </label>
                  
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={exportOptions.includeSettings}
                      onChange={(e) => setExportOptions(prev => ({ ...prev, includeSettings: e.target.checked }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Include settings</span>
                  </label>
                </div>
                
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Export Format</label>
                  <select
                    value={exportOptions.format}
                    onChange={(e) => setExportOptions(prev => ({ ...prev, format: e.target.value as 'json' | 'yaml' }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="json">JSON</option>
                    <option value="yaml">YAML</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-2">
              <button
                onClick={() => setShowExportModal(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={exportConfigurations}
                className="btn-primary"
              >
                Export
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Import Configurations</h3>
            </div>
            
            <div className="px-6 py-4 max-h-[calc(90vh-120px)] overflow-y-auto">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Configuration Data (JSON format)
                  </label>
                  <textarea
                    value={importData}
                    onChange={(e) => setImportData(e.target.value)}
                    placeholder="Paste your exported configuration JSON here..."
                    rows={12}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                    disabled={importStatus === 'importing'}
                  />
                </div>
                
                {importStatus === 'error' && importErrors.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <h4 className="font-medium text-red-800 mb-2">Import Errors:</h4>
                    <ul className="text-sm text-red-700 space-y-1">
                      {importErrors.map((error, index) => (
                        <li key={index}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {importStatus === 'success' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-sm text-green-800">✅ Configurations imported successfully!</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-2">
              <button
                onClick={() => {
                  setShowImportModal(false)
                  setImportData('')
                  setImportStatus('idle')
                  setImportErrors([])
                }}
                className="btn-secondary"
                disabled={importStatus === 'importing'}
              >
                Cancel
              </button>
              <button
                onClick={importConfigurations}
                className="btn-primary"
                disabled={!importData.trim() || importStatus === 'importing' || importStatus === 'validating'}
              >
                {importStatus === 'importing' ? 'Importing...' :
                 importStatus === 'validating' ? 'Validating...' :
                 'Import'}
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  )
}

export default ConfigurationManager
