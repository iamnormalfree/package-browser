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
  
  // Master config state
  const [masterConfig, setMasterConfig] = useState({ apiKey: '', baseId: '', tableId: 'tblConfigurations' })
  const [showMasterConfig, setShowMasterConfig] = useState(false)
  const [testingMaster, setTestingMaster] = useState(false)
  
  // Tab management
  const [activeTab, setActiveTab] = useState<'connections' | 'master-config' | 'import-export'>('connections')
  
  // Form state for new/edit configuration
  const [formConfig, setFormConfig] = useState({
    name: '',
    description: '',
    apiKey: '',
    baseId: '',
    tableId: ''
  })

  // Initialize on component mount
  useEffect(() => {
    initializeMasterConfig()
    loadConfigurations()
  }, [])

  const initializeMasterConfig = () => {
    const storedMasterConfig = localStorage.getItem('master_airtable_config')
    if (storedMasterConfig) {
      try {
        const masterCfg = JSON.parse(storedMasterConfig)
        setMasterConfig(masterCfg)
      } catch (error) {
        console.error('Failed to parse stored master config:', error)
        setShowMasterConfig(true)
      }
    } else {
      setShowMasterConfig(true)
    }
  }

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

  // Helper functions for configuration management
  const testConnection = async (config: AirtableConfig) => {
    setTestingConnection(config.id)
    try {
      console.log('Testing Airtable config connection...', config.name)
      
      // Validate and clean inputs
      const cleanApiKey = config.apiKey.trim()
      const cleanBaseId = config.baseId.trim()
      const cleanTableId = config.tableId.trim()
      
      // Validate formats
      if (!cleanApiKey.startsWith('pat')) {
        throw new Error('API key must start with "pat" (Personal Access Token)')
      }
      
      if (!cleanBaseId.startsWith('app')) {
        throw new Error('Base ID must start with "app"')
      }
      
      if (!cleanTableId.startsWith('tbl')) {
        throw new Error('Table ID must start with "tbl"')
      }
      
      console.log('API Key format:', cleanApiKey.substring(0, 10) + '...')
      console.log('Base ID:', cleanBaseId)
      console.log('Table ID:', cleanTableId)
      
      // Test connection by fetching the specific table
      const response = await fetch(`https://api.airtable.com/v0/${cleanBaseId}/${cleanTableId}`, {
        headers: { 
          'Authorization': `Bearer ${cleanApiKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      console.log('Response status:', response.status)
      
      if (response.ok) {
        // Update the config with cleaned values and last used timestamp
        await airtableConfigService.updateConfig(config.id, { 
          apiKey: cleanApiKey,
          baseId: cleanBaseId,
          tableId: cleanTableId,
          lastUsed: new Date() 
        })
        loadConfigurations()
        console.log('Connection test successful for:', config.name)
        
        // Show success message with better feedback
        const successMessage = `✅ Connection test successful!\n\nConfiguration: ${config.name}\nBase: ${cleanBaseId}\nTable: ${cleanTableId}`
        alert(successMessage)
        return true
      } else {
        const errorText = await response.text()
        console.error('API Error:', response.status, errorText)
        
        let errorMessage = `❌ Connection test failed for "${config.name}"\n\nHTTP ${response.status}: ${errorText}\n\n`
        
        if (response.status === 401) {
          errorMessage += `Authentication failed. Please check:\n• API key is correct and starts with "pat"\n• API key has access to the base\n• API key hasn't expired`
        } else if (response.status === 404) {
          errorMessage += `Resource not found. Please check:\n• Base ID is correct: ${cleanBaseId}\n• Table ID exists in the base: ${cleanTableId}\n• You have access to this base`
        } else if (response.status === 403) {
          errorMessage += `Access forbidden. Please check:\n• API key has permission to access this base\n• Base sharing settings allow API access`
        } else {
          errorMessage += `Please check:\n• API key is valid\n• Base ID is correct\n• Table ID exists in the base\n• Network connection is stable`
        }
        
        alert(errorMessage)
        return false
      }
    } catch (error) {
      console.error('Connection test failed:', error)
      
      // Show detailed error message
      const errorMessage = `❌ Connection test failed for "${config.name}"\n\nError: ${error.message}\n\nPlease check:\n• API key format (should start with "pat")\n• Base ID format (should start with "app")\n• Table ID format (should start with "tbl")\n• Network connection is stable`
      alert(errorMessage)
      return false
    } finally {
      setTestingConnection(null)
    }
  }

  const setActiveConfiguration = async (config: AirtableConfig) => {
    try {
      await airtableConfigService.setActiveConfig(config.id)
      setActiveConfig(config)
      loadConfigurations()
    } catch (error) {
      console.error('Failed to set active configuration:', error)
    }
  }

  const deleteConfiguration = async (configId: string) => {
    if (confirm('Are you sure you want to delete this configuration?')) {
      try {
        await airtableConfigService.deleteConfig(configId)
        loadConfigurations()
      } catch (error) {
        console.error('Failed to delete configuration:', error)
      }
    }
  }

  const saveConfiguration = async () => {
    try {
      const { name, description, apiKey, baseId, tableId } = formConfig
      
      if (!name || !apiKey || !baseId || !tableId) {
        alert('Please fill in all required fields')
        return
      }

      if (editingConfig) {
        // Update existing configuration
        await airtableConfigService.updateConfig(editingConfig.id, {
          name,
          description,
          apiKey,
          baseId,
          tableId
        })
      } else {
        // Create new configuration
        await airtableConfigService.saveConfig({
          name,
          description,
          apiKey,
          baseId,
          tableId
        })
      }

      // Reset form and reload configurations
      setFormConfig({ name: '', description: '', apiKey: '', baseId: '', tableId: '' })
      setShowAddForm(false)
      setEditingConfig(null)
      loadConfigurations()
    } catch (error) {
      console.error('Failed to save configuration:', error)
      alert('Failed to save configuration')
    }
  }

  const startEdit = (config: AirtableConfig) => {
    setEditingConfig(config)
    setFormConfig({
      name: config.name,
      description: config.description || '',
      apiKey: config.apiKey,
      baseId: config.baseId,
      tableId: config.tableId
    })
    setShowAddForm(true)
  }

  const cancelEdit = () => {
    setEditingConfig(null)
    setFormConfig({ name: '', description: '', apiKey: '', baseId: '', tableId: '' })
    setShowAddForm(false)
  }

  const exportConfigurations = async () => {
    try {
      const exportData = await airtableConfigService.exportConfigs()
      const blob = new Blob([exportData], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `airtable-configs-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Failed to export configurations:', error)
      alert('Failed to export configurations')
    }
  }

  const importConfigurations = async (jsonData: string) => {
    try {
      await airtableConfigService.importConfigs(jsonData)
      loadConfigurations()
      alert('Configurations imported successfully!')
    } catch (error) {
      console.error('Failed to import configurations:', error)
      alert('Failed to import configurations. Please check the file format.')
    }
  }

  const testMasterConfig = async () => {
    setTestingMaster(true)
    try {
      console.log('Testing master config connection...')
      
      // Validate and clean API key
      const cleanApiKey = masterConfig.apiKey.trim()
      const cleanBaseId = masterConfig.baseId.trim()
      const cleanTableId = masterConfig.tableId.trim()
      
      // Validate API key format
      if (!cleanApiKey.startsWith('pat')) {
        throw new Error('API key must start with "pat" (Personal Access Token)')
      }
      
      if (!cleanBaseId.startsWith('app')) {
        throw new Error('Base ID must start with "app"')
      }
      
      if (!cleanTableId.startsWith('tbl')) {
        throw new Error('Table ID must start with "tbl"')
      }
      
      console.log('API Key format:', cleanApiKey.substring(0, 10) + '...')
      console.log('Base ID:', cleanBaseId)
      console.log('Table ID:', cleanTableId)
      
      // Test connection to the master Airtable base
      const response = await fetch(`https://api.airtable.com/v0/${cleanBaseId}/${cleanTableId}`, {
        headers: { 
          'Authorization': `Bearer ${cleanApiKey}`,
          'Content-Type': 'application/json'
        }
      })
      
      console.log('Response status:', response.status)
      
      if (response.ok) {
        // Save cleaned master config to localStorage
        const cleanedConfig = {
          apiKey: cleanApiKey,
          baseId: cleanBaseId,
          tableId: cleanTableId
        }
        localStorage.setItem('master_airtable_config', JSON.stringify(cleanedConfig))
        setMasterConfig(cleanedConfig)
        setShowMasterConfig(false)
        console.log('Master configuration saved successfully')
        
        // Show success message with better feedback
        const successMessage = `✅ Master configuration saved and tested successfully!\n\nBase: ${cleanBaseId}\nTable: ${cleanTableId}`
        alert(successMessage)
      } else {
        const errorText = await response.text()
        console.error('API Error:', response.status, errorText)
        
        let errorMessage = `❌ Failed to connect with master configuration.\n\nHTTP ${response.status}: ${errorText}\n\n`
        
        if (response.status === 401) {
          errorMessage += `Authentication failed. Please check:\n• API key is correct and starts with "pat"\n• API key has access to the base\n• API key hasn't expired`
        } else if (response.status === 404) {
          errorMessage += `Resource not found. Please check:\n• Base ID is correct: ${cleanBaseId}\n• Table ID exists in the base: ${cleanTableId}\n• You have access to this base`
        } else if (response.status === 403) {
          errorMessage += `Access forbidden. Please check:\n• API key has permission to access this base\n• Base sharing settings allow API access`
        } else {
          errorMessage += `Please check:\n• API key is valid\n• Base ID is correct\n• Table ID exists in the base\n• Network connection is stable`
        }
        
        alert(errorMessage)
      }
    } catch (error) {
      console.error('Master config test failed:', error)
      
      // Show detailed error message
      const errorMessage = `❌ Failed to connect with master configuration.\n\nError: ${error.message}\n\nPlease check:\n• API key format (should start with "pat")\n• Base ID format (should start with "app")\n• Table ID format (should start with "tbl")\n• Network connection is stable`
      alert(errorMessage)
    } finally {
      setTestingMaster(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Configuration Management</h1>
        <p className="text-gray-600">
          Manage your Airtable connections and configuration settings
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('connections')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'connections'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Airtable Connections
          </button>
          <button
            onClick={() => setActiveTab('master-config')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'master-config'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Master Config
          </button>
          <button
            onClick={() => setActiveTab('import-export')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'import-export'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Import/Export
          </button>
        </nav>
      </div>

      {/* Connections Tab */}
      {activeTab === 'connections' && (
        <div>
          {/* Add Configuration Button */}
          <div className="mb-6">
            <button
              onClick={() => setShowAddForm(true)}
              className="btn-primary"
            >
              Add New Configuration
            </button>
          </div>

          {/* Add/Edit Configuration Form */}
          {showAddForm && (
            <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingConfig ? 'Edit Configuration' : 'Add New Configuration'}
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Configuration Name *
                  </label>
                  <input
                    type="text"
                    value={formConfig.name}
                    onChange={(e) => setFormConfig({ ...formConfig, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="My Airtable Config"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={formConfig.description}
                    onChange={(e) => setFormConfig({ ...formConfig, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Optional description"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    API Key *
                  </label>
                  <input
                    type="password"
                    value={formConfig.apiKey}
                    onChange={(e) => setFormConfig({ ...formConfig, apiKey: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="pat..."
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Base ID *
                  </label>
                  <input
                    type="text"
                    value={formConfig.baseId}
                    onChange={(e) => setFormConfig({ ...formConfig, baseId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="app..."
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Table ID *
                  </label>
                  <input
                    type="text"
                    value={formConfig.tableId}
                    onChange={(e) => setFormConfig({ ...formConfig, tableId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="tbl..."
                  />
                </div>
              </div>
              
              <div className="flex space-x-2 mt-4">
                <button
                  onClick={saveConfiguration}
                  className="btn-primary"
                >
                  {editingConfig ? 'Update Configuration' : 'Save Configuration'}
                </button>
                <button
                  onClick={cancelEdit}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Configurations List */}
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="text-gray-500">Loading configurations...</div>
              </div>
            ) : airtableConfigs.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-500">No configurations found. Add your first configuration above.</div>
              </div>
            ) : (
              airtableConfigs.map((config) => (
                <div
                  key={config.id}
                  className={`bg-white p-4 rounded-lg border ${
                    activeConfig?.id === config.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="text-lg font-medium text-gray-900">{config.name}</h3>
                        {activeConfig?.id === config.id && (
                          <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
                            Active
                          </span>
                        )}
                      </div>
                      {config.description && (
                        <p className="text-sm text-gray-600 mt-1">{config.description}</p>
                      )}
                      <div className="text-sm text-gray-500 mt-1">
                        Base: {config.baseId} | Table: {config.tableId}
                        {config.lastUsed && (
                          <span className="ml-2">
                            Last used: {new Date(config.lastUsed).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => testConnection(config)}
                        disabled={testingConnection === config.id}
                        className={`btn-secondary text-sm ${testingConnection === config.id ? 'opacity-75 cursor-not-allowed' : ''}`}
                      >
                        {testingConnection === config.id && (
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-600 inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        )}
                        {testingConnection === config.id ? 'Testing...' : 'Test'}
                      </button>
                      
                      {activeConfig?.id !== config.id && (
                        <button
                          onClick={() => setActiveConfiguration(config)}
                          className="btn-primary text-sm"
                        >
                          Set Active
                        </button>
                      )}
                      
                      <button
                        onClick={() => startEdit(config)}
                        className="btn-secondary text-sm"
                      >
                        Edit
                      </button>
                      
                      <button
                        onClick={() => deleteConfiguration(config.id)}
                        className="btn-danger text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Master Config Tab */}
      {activeTab === 'master-config' && (
        <div>
          <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Master Configuration</h3>
            <p className="text-sm text-gray-600 mb-6">
              Configure the master Airtable connection where other configurations are stored and managed.
            </p>

            {showMasterConfig && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">Master Configuration Required</h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <p>Please configure your master Airtable connection to manage configurations.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Master API Key *
                </label>
                <input
                  type="password"
                  value={masterConfig.apiKey}
                  onChange={(e) => setMasterConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="pat****************************"
                />
                <p className="text-xs text-gray-500 mt-1">Your main Airtable API key</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Master Base ID *
                </label>
                <input
                  type="text"
                  value={masterConfig.baseId}
                  onChange={(e) => setMasterConfig(prev => ({ ...prev, baseId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="appXXXXXXXXXXXXXX"
                />
                <p className="text-xs text-gray-500 mt-1">Base where configurations are stored</p>
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Configurations Table ID *
                </label>
                <input
                  type="text"
                  value={masterConfig.tableId}
                  onChange={(e) => setMasterConfig(prev => ({ ...prev, tableId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="tblConfigurations"
                />
                <p className="text-xs text-gray-500 mt-1">Table ID where configuration records are stored</p>
              </div>
            </div>
            
            <div className="flex space-x-2 mt-6">
              <button
                onClick={testMasterConfig}
                disabled={testingMaster || !masterConfig.apiKey || !masterConfig.baseId}
                className={`btn-primary ${testingMaster ? 'opacity-75 cursor-not-allowed' : ''}`}
              >
                {testingMaster && (
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                )}
                {testingMaster ? 'Testing Connection...' : 'Test & Save'}
              </button>
              {!showMasterConfig && (
                <button
                  onClick={() => setShowMasterConfig(true)}
                  className="btn-secondary"
                >
                  Edit Configuration
                </button>
              )}
            </div>

            {!showMasterConfig && masterConfig.apiKey && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-green-800">Master Configuration Active</h3>
                    <div className="mt-2 text-sm text-green-700">
                      <p>Base: {masterConfig.baseId} | Table: {masterConfig.tableId}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Import/Export Tab */}
      {activeTab === 'import-export' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Export Configurations</h3>
            <p className="text-sm text-gray-600 mb-4">
              Export all your Airtable configurations to a JSON file for backup or sharing.
            </p>
            <button
              onClick={exportConfigurations}
              className="btn-primary"
            >
              Export Configurations
            </button>
          </div>

          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Import Configurations</h3>
            <p className="text-sm text-gray-600 mb-4">
              Import configurations from a previously exported JSON file.
            </p>
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  const reader = new FileReader()
                  reader.onload = (event) => {
                    const content = event.target?.result as string
                    importConfigurations(content)
                  }
                  reader.readAsText(file)
                }
              }}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default ConfigurationManager
