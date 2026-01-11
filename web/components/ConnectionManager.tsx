import React, { useState, useEffect } from 'react'
import { Configuration } from '../services/StorageService'
import { ConfigurationService, ConfigurationWithStatus } from '../services/ConfigurationService'

interface ConnectionManagerProps {
  onConnectionChange?: (config: Configuration | null) => void
}

const ConnectionManager: React.FC<ConnectionManagerProps> = ({ onConnectionChange }) => {
  const [configurations, setConfigurations] = useState<ConfigurationWithStatus[]>([])
  const [activeConfig, setActiveConfig] = useState<ConfigurationWithStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingConfig, setEditingConfig] = useState<ConfigurationWithStatus | null>(null)
  const [testingConnection, setTestingConnection] = useState<string | null>(null)
  const [testingMaster, setTestingMaster] = useState(false)
  const [configService, setConfigService] = useState<ConfigurationService | null>(null)
  const [masterConfig, setMasterConfig] = useState({ apiKey: '', baseId: '', tableId: 'tblConfigurations' })
  const [showMasterConfig, setShowMasterConfig] = useState(false)
  const [showMasterConfigEdit, setShowMasterConfigEdit] = useState(false)
  const [isCleaningUp, setIsCleaningUp] = useState(false)
  const [showSetupGuide, setShowSetupGuide] = useState(false)

  // Form state for new/edit configuration
  const [formConfig, setFormConfig] = useState({
    name: '',
    description: '',
    apiKey: '',
    baseId: '',
    tableId: ''
  })

  useEffect(() => {
    initializeService()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const initializeService = async () => {
    // Check if master configuration exists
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
      loadConfigurations(service)
    } else {
      setShowMasterConfig(true)
    }
  }

  const loadConfigurations = async (service?: ConfigurationService) => {
    const configServiceToUse = service || configService
    if (!configServiceToUse) return
    
    setLoading(true)
    try {
      const configs = await configServiceToUse.loadConfigurations()
      setConfigurations(configs)
      
      const active = configs.find(c => c.active)
      if (active && active !== activeConfig) {
        setActiveConfig(active)
        // Only call callback if this is a genuine change, not initial load
        if (activeConfig !== null) {
          onConnectionChange?.(active)
        } else {
          // For initial load, use setTimeout to prevent render cycle issues
          setTimeout(() => onConnectionChange?.(active), 100)
        }
      }
    } catch (error) {
      console.error('Failed to load configurations:', error)
    } finally {
      setLoading(false)
    }
  }

  const testConnection = async (config: ConfigurationWithStatus) => {
    if (!configService) return false
    
    setTestingConnection(config.configId)
    
    try {
      const result = await configService.testConnection(config)
      
      // Update local state
      setConfigurations(prev => prev.map(c => 
        c.configId === config.configId 
          ? { 
              ...c, 
              connectionStatus: result.success ? 'success' : 'error',
              lastConnectionTest: new Date().toISOString(),
              connectionError: result.error,
              lastTested: new Date().toISOString()
            }
          : c
      ))
      
      if (!result.success && result.error) {
        alert(`Connection test failed: ${result.error}`)
      } else if (result.success && result.tableInfo) {
        alert(`Connection successful! Table: ${result.tableInfo.name || 'Unknown'}, Fields: ${result.tableInfo.fields.length}`)
      }
      
      return result.success
    } catch (error) {
      console.error('Connection test failed:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown connection error'
      alert(`Connection test failed: ${errorMessage}`)
      return false
    } finally {
      setTestingConnection(null)
    }
  }

  const setAsActive = async (config: ConfigurationWithStatus) => {
    if (!configService) return
    
    try {
      await configService.setActiveConfiguration(config.configId)
      
      // Update local state
      const updatedConfigs = configurations.map(c => ({
        ...c,
        active: c.configId === config.configId
      }))
      
      setConfigurations(updatedConfigs)
      setActiveConfig(config)
      onConnectionChange?.(config)
    } catch (error) {
      console.error('Failed to set active configuration:', error)
    }
  }

  const saveConfiguration = async () => {
    if (!formConfig.name || !formConfig.apiKey || !formConfig.baseId || !formConfig.tableId) {
      alert('Please fill in all required fields')
      return
    }

    if (!configService) {
      console.error('ConfigService is null/undefined. Master config:', masterConfig)
      alert('Configuration service not initialized. Please set up master configuration first.')
      return
    }

    console.log('Attempting to save configuration:', formConfig)
    console.log('Using configService:', !!configService)
    console.log('Master config:', masterConfig)

    try {
      if (editingConfig) {
        // Update existing configuration
        console.log('Updating existing configuration:', editingConfig.configId)
        await configService.updateConfiguration(editingConfig.configId, {
          name: formConfig.name,
          description: formConfig.description,
          apiKey: formConfig.apiKey,
          baseId: formConfig.baseId,
          tableId: formConfig.tableId
        })
      } else {
        // Create new configuration
        console.log('Creating new configuration')
        await configService.saveConfiguration({
          name: formConfig.name,
          description: formConfig.description,
          apiKey: formConfig.apiKey,
          baseId: formConfig.baseId,
          tableId: formConfig.tableId,
          active: configurations.length === 0 // First config is active by default
        })
      }

      console.log('Configuration saved successfully, reloading...')
      // Reload configurations to get updated list
      await loadConfigurations()
      
      // Reset form
      resetForm()
      alert('Configuration saved successfully!')
    } catch (error) {
      console.error('Failed to save configuration:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      alert(`Failed to save configuration: ${errorMessage}\n\nPlease check your master configuration settings and ensure your API key has write permissions.`)
    }
  }

  const resetForm = () => {
    setFormConfig({
      name: '',
      description: '',
      apiKey: '',
      baseId: '',
      tableId: ''
    })
    setShowAddForm(false)
    setEditingConfig(null)
  }

  const startEdit = (config: ConfigurationWithStatus) => {
    setFormConfig({
      name: config.name,
      description: config.description || '',
      apiKey: config.apiKey,
      baseId: config.baseId,
      tableId: config.tableId
    })
    setEditingConfig(config)
    setShowAddForm(true)
  }

  const deleteConfiguration = async (configId: string) => {
    if (!configService) {
      console.error('ConfigService is null/undefined when trying to delete')
      alert('Configuration service not initialized. Please check your master configuration.')
      return
    }
    
    if (!confirm('Are you sure you want to delete this configuration?')) {
      return
    }
    
    console.log('Attempting to delete configuration:', configId)
    console.log('Master config:', masterConfig)
    
    try {
      await configService.deleteConfiguration(configId)
      console.log('Configuration deleted successfully, reloading...')
      await loadConfigurations()
      alert('Configuration deleted successfully!')
    } catch (error) {
      console.error('Failed to delete configuration:', error)
      alert('Failed to delete configuration from Airtable.')
    }
  }

  const testMasterConfig = async () => {
    if (!masterConfig.apiKey || !masterConfig.baseId || !masterConfig.tableId) {
      alert('Please fill in all master configuration fields')
      return
    }

    setTestingMaster(true)
    try {
      const { AirtableProxy } = await import('../services/AirtableProxy')
      const result = await AirtableProxy.validateCredentials(
        masterConfig.apiKey,
        masterConfig.baseId,
        masterConfig.tableId
      )
      
      if (result.success) {
        alert(`Master configuration test successful! ${result.tableInfo ? `Table: ${result.tableInfo.name || 'Unknown'}` : ''}`)
      } else {
        alert(`Master configuration test failed: ${result.error}`)
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      alert(`Master configuration test failed: ${errorMessage}`)
    } finally {
      setTestingMaster(false)
    }
  }

  const saveMasterConfig = () => {
    if (!masterConfig.apiKey || !masterConfig.baseId || !masterConfig.tableId) {
      alert('Please fill in all master configuration fields')
      return
    }
    
    localStorage.setItem('master_airtable_config', JSON.stringify(masterConfig))
    
    const service = new ConfigurationService({
      masterApiKey: masterConfig.apiKey,
      masterBaseId: masterConfig.baseId,
      configurationsTableId: masterConfig.tableId
    })
    setConfigService(service)
    setShowMasterConfig(false)
    setShowMasterConfigEdit(false)
    loadConfigurations(service)
  }

  const cleanupStaleData = async () => {
    if (!configService) {
      console.error('ConfigService is null/undefined when trying to cleanup')
      alert('Configuration service not initialized. Please check your master configuration.')
      return
    }
    
    console.log('Starting cleanup process...')
    console.log('Master config:', masterConfig)
    
    setIsCleaningUp(true)
    try {
      await configService.cleanupAndRefresh()
      console.log('Cleanup completed, reloading configurations...')
      await loadConfigurations()
      alert('Cleanup completed! Stale configurations have been removed.')
    } catch (error) {
      console.error('Failed to cleanup stale data:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      alert(`Failed to cleanup stale data: ${errorMessage}\n\nPlease check your master configuration and API permissions.`)
    } finally {
      setIsCleaningUp(false)
    }
  }

  if (showMasterConfig) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Master Airtable Configuration</h3>
              <p className="text-sm text-gray-600 mt-1">
                Configure the master Airtable base where your Schema Inspector configurations will be stored.
              </p>
            </div>
            <button
              onClick={() => setShowSetupGuide(true)}
              className="btn-secondary text-sm"
            >
              📝 Setup Guide
            </button>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <span className="text-blue-600 text-lg">📊</span>
              </div>
              <div className="ml-3">
                <h4 className="text-sm font-medium text-blue-900">What is Master Configuration?</h4>
                <p className="text-sm text-blue-700 mt-1">
                  This is where Schema Inspector will store all your Airtable configurations. 
                  You need to create a table in Airtable first, then provide the credentials here.
                </p>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Master API Key * <span className="text-xs text-gray-500">(Personal Access Token)</span>
              </label>
              <input
                type="password"
                value={masterConfig.apiKey}
                onChange={(e) => setMasterConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                placeholder="pat1234567890abcdef..."
              />
              <p className="text-xs text-gray-500 mt-1">Create at: https://airtable.com/create/tokens</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Master Base ID * <span className="text-xs text-gray-500">(Airtable Base)</span>
              </label>
              <input
                type="text"
                value={masterConfig.baseId}
                onChange={(e) => setMasterConfig(prev => ({ ...prev, baseId: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                placeholder="appXXXXXXXXXXXXXX"
              />
              <p className="text-xs text-gray-500 mt-1">Find at: https://airtable.com/api (select your base)</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Configurations Table ID * <span className="text-xs text-gray-500">(Table in Base)</span>
              </label>
              <input
                type="text"
                value={masterConfig.tableId}
                onChange={(e) => setMasterConfig(prev => ({ ...prev, tableId: e.target.value }))}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                placeholder="tblXXXXXXXXXXXXXX"
              />
              <p className="text-xs text-gray-500 mt-1">Get from table URL or API documentation</p>
            </div>
            
            <div className="flex space-x-3">
              <button onClick={testMasterConfig} disabled={testingMaster} className="btn-secondary">
                {testingMaster ? (
                  <div className="flex items-center">
                    <div className="loading-spinner w-4 h-4 mr-2"></div>
                    Testing...
                  </div>
                ) : (
                  '🔍 Test Connection'
                )}
              </button>
              <button onClick={saveMasterConfig} className="btn-primary">
                💾 Save Master Configuration
              </button>
            </div>
          </div>
        </div>
        
        {/* Setup Guide Modal */}
        {showSetupGuide && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Master Configuration Setup Guide</h3>
              </div>
              
              <div className="px-6 py-4 max-h-[calc(90vh-120px)] overflow-y-auto">
                <div className="space-y-6">
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <span className="text-yellow-600 text-lg mr-3">⚠️</span>
                      <div>
                        <h4 className="font-medium text-yellow-900">Important</h4>
                        <p className="text-sm text-yellow-800 mt-1">
                          You must create the Airtable table BEFORE setting up the master configuration.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Step 1: Create Airtable Base & Table</h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                      <li>Go to <a href="https://airtable.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">airtable.com</a> and create a new base</li>
                      <li>Create a table called "Configurations" (or any name you prefer)</li>
                      <li>Add these fields to your table:
                        <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                          <li><code className="bg-gray-100 px-1 rounded">configId</code> - Single line text</li>
                          <li><code className="bg-gray-100 px-1 rounded">name</code> - Single line text</li>
                          <li><code className="bg-gray-100 px-1 rounded">description</code> - Long text</li>
                          <li><code className="bg-gray-100 px-1 rounded">apiKey</code> - Single line text</li>
                          <li><code className="bg-gray-100 px-1 rounded">baseId</code> - Single line text</li>
                          <li><code className="bg-gray-100 px-1 rounded">tableId</code> - Single line text</li>
                          <li><code className="bg-gray-100 px-1 rounded">active</code> - Checkbox</li>
                          <li><code className="bg-gray-100 px-1 rounded">createdAt</code> - Date</li>
                          <li><code className="bg-gray-100 px-1 rounded">updatedAt</code> - Date</li>
                          <li><code className="bg-gray-100 px-1 rounded">lastTested</code> - Date</li>
                        </ul>
                      </li>
                    </ol>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Step 2: Create Personal Access Token</h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                      <li>Go to <a href="https://airtable.com/create/tokens" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">airtable.com/create/tokens</a></li>
                      <li>Click "Create new token"</li>
                      <li>Give it a name like "Schema Inspector"</li>
                      <li>Add these scopes:
                        <ul className="list-disc list-inside ml-4 mt-2">
                          <li><code className="bg-gray-100 px-1 rounded">data.records:read</code></li>
                          <li><code className="bg-gray-100 px-1 rounded">data.records:write</code></li>
                          <li><code className="bg-gray-100 px-1 rounded">schema.bases:read</code></li>
                        </ul>
                      </li>
                      <li>Add your base to the token's access list</li>
                      <li>Copy the token (starts with "pat")</li>
                    </ol>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Step 3: Get Base ID</h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                      <li>Go to <a href="https://airtable.com/api" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">airtable.com/api</a></li>
                      <li>Select your base from the list</li>
                      <li>Copy the Base ID (starts with "app")</li>
                    </ol>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Step 4: Get Table ID</h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                      <li>In your Airtable base, click on your "Configurations" table</li>
                      <li>Look at the URL in your browser</li>
                      <li>Copy the Table ID from the URL (starts with "tbl")</li>
                      <li>Alternative: Use the API documentation page to find the Table ID</li>
                    </ol>
                  </div>
                  
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <span className="text-green-600 text-lg mr-3">✅</span>
                      <div>
                        <h4 className="font-medium text-green-900">Ready to Configure</h4>
                        <p className="text-sm text-green-800 mt-1">
                          Once you have all three values (API Key, Base ID, Table ID), enter them in the form and test the connection.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
                <button
                  onClick={() => setShowSetupGuide(false)}
                  className="btn-primary"
                >
                  Got it!
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="card">
        <div className="flex justify-center items-center h-32">
          <div className="loading-spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Master Configuration Status */}
      {configService && (
        <div className="card bg-blue-50 border-blue-200 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-blue-900">Master Configuration</h3>
              <p className="text-blue-700">Storing configurations in: {masterConfig.baseId}</p>
              <p className="text-sm text-blue-600">Table: {masterConfig.tableId}</p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setShowMasterConfigEdit(true)}
                className="btn-secondary text-sm"
              >
                ⚙️ Edit Master Config
              </button>
              <button
                onClick={testMasterConfig}
                disabled={testingMaster}
                className="btn-secondary text-sm"
              >
                {testingMaster ? (
                  <div className="flex items-center">
                    <div className="loading-spinner w-4 h-4 mr-2"></div>
                    Testing...
                  </div>
                ) : (
                  '🔍 Test Master Config'
                )}
              </button>
              <button
                onClick={cleanupStaleData}
                disabled={isCleaningUp}
                className="btn-secondary text-sm"
                title="Clean up old/stale configurations"
              >
                {isCleaningUp ? (
                  <div className="flex items-center">
                    <div className="loading-spinner w-4 h-4 mr-2"></div>
                    Cleaning...
                  </div>
                ) : (
                  '🧹 Cleanup'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Connection Status */}
      {activeConfig && (
        <div className="card bg-green-50 border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-green-900">Active Connection</h3>
              <p className="text-green-700">{activeConfig.name}</p>
              <p className="text-sm text-green-600">
                Last tested: {activeConfig.lastTested ? new Date(activeConfig.lastTested).toLocaleString() : 'Never'}
              </p>
            </div>
            <button
              onClick={() => testConnection(activeConfig)}
              disabled={testingConnection === activeConfig.configId}
              className="btn-secondary"
            >
              {testingConnection === activeConfig.configId ? (
                <div className="flex items-center">
                  <div className="loading-spinner w-4 h-4 mr-2"></div>
                  Testing...
                </div>
              ) : (
                '🔍 Test Connection'
              )}
            </button>
          </div>
        </div>
      )}

      {/* Configurations List */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-lg font-medium text-gray-900">Airtable Configurations</h3>
            {configurations.length > 0 && (
              <p className="text-sm text-gray-600">
                {configurations.length} configuration{configurations.length !== 1 ? 's' : ''} loaded from Airtable
              </p>
            )}
          </div>
          <div className="flex space-x-2">
            {configurations.length > 0 && (
              <button
                onClick={cleanupStaleData}
                disabled={isCleaningUp}
                className="btn-secondary text-sm"
                title="Clean up old/stale configurations"
              >
                {isCleaningUp ? 'Cleaning...' : '🧹 Cleanup'}
              </button>
            )}
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="btn-primary"
            >
              {showAddForm ? '❌ Cancel' : '➕ Add Configuration'}
            </button>
          </div>
        </div>

        {/* Add/Edit Configuration Form */}
        {showAddForm && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
            <h4 className="font-medium text-gray-900 mb-3">
              {editingConfig ? 'Edit Configuration' : 'Add New Configuration'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={formConfig.name}
                  onChange={(e) => setFormConfig(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  placeholder="e.g., Mortgage Packages - Production"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={formConfig.description}
                  onChange={(e) => setFormConfig(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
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
                  onChange={(e) => setFormConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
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
                  onChange={(e) => setFormConfig(prev => ({ ...prev, baseId: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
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
                  onChange={(e) => setFormConfig(prev => ({ ...prev, tableId: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  placeholder="tbl..."
                />
              </div>
            </div>
            <div className="mt-4 flex space-x-3">
              <button onClick={saveConfiguration} className="btn-primary">
                💾 {editingConfig ? 'Update Configuration' : 'Save Configuration'}
              </button>
              <button 
                onClick={resetForm} 
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Configurations Table */}
        {configurations.length > 0 ? (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Base/Table ID</th>
                  <th>Status</th>
                  <th>Last Tested</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {configurations.map((config) => (
                  <tr key={config.configId} className={config.active ? 'bg-green-50' : ''}>
                    <td className="font-medium text-gray-900">
                      {config.name}
                      {config.active && (
                        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="text-sm text-gray-600">{config.description || '—'}</td>
                    <td className="text-sm font-mono text-gray-600">
                      <div>{config.baseId}</div>
                      <div className="text-xs text-gray-400">{config.tableId}</div>
                    </td>
                    <td>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        config.connectionStatus === 'success' 
                          ? 'bg-green-100 text-green-800' 
                          : config.connectionStatus === 'error'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {config.connectionStatus === 'success' ? '✅ Connected' : 
                         config.connectionStatus === 'error' ? '❌ Failed' : 
                         '⏳ Untested'}
                      </span>
                    </td>
                    <td className="text-sm text-gray-600">
                      {config.lastTested 
                        ? new Date(config.lastTested).toLocaleDateString()
                        : '—'
                      }
                    </td>
                    <td>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => testConnection(config)}
                          disabled={testingConnection === config.configId}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          {testingConnection === config.configId ? '⏳' : '🔍'}
                        </button>
                        <button
                          onClick={() => startEdit(config)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                          title="Edit Configuration"
                        >
                          ✏️
                        </button>
                        {!config.active && (
                          <button
                            onClick={() => setAsActive(config)}
                            className="text-green-600 hover:text-green-800 text-sm"
                            title="Set as Active"
                          >
                            ✅
                          </button>
                        )}
                        <button
                          onClick={() => deleteConfiguration(config.configId)}
                          className="text-red-600 hover:text-red-800 text-sm"
                          title="Delete Configuration"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>No configurations found. Add your first Airtable configuration to get started.</p>
          </div>
        )}
      </div>

      {/* Master Configuration Edit Modal */}
      {showMasterConfigEdit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Edit Master Configuration</h3>
            </div>
            
            <div className="px-6 py-4 space-y-4">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-yellow-800">
                  ⚠️ <strong>Warning:</strong> Changing master configuration will affect where all configurations are stored.
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Master API Key * <span className="text-xs text-gray-500">(Personal Access Token)</span>
                </label>
                <input
                  type="password"
                  value={masterConfig.apiKey}
                  onChange={(e) => setMasterConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  placeholder="pat1234567890abcdef..."
                />
                <p className="text-xs text-gray-500 mt-1">Must start with 'pat' or 'key'</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Master Base ID * <span className="text-xs text-gray-500">(Airtable Base)</span>
                </label>
                <input
                  type="text"
                  value={masterConfig.baseId}
                  onChange={(e) => setMasterConfig(prev => ({ ...prev, baseId: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  placeholder="appXXXXXXXXXXXXXX"
                />
                <p className="text-xs text-gray-500 mt-1">Must start with 'app' (17 characters total)</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Configurations Table ID * <span className="text-xs text-gray-500">(Table in Base)</span>
                </label>
                <input
                  type="text"
                  value={masterConfig.tableId}
                  onChange={(e) => setMasterConfig(prev => ({ ...prev, tableId: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  placeholder="tblXXXXXXXXXXXXXX"
                />
                <p className="text-xs text-gray-500 mt-1">Must start with 'tbl' (17 characters total)</p>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-2">
              <button
                onClick={() => setShowMasterConfigEdit(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={testMasterConfig}
                disabled={testingMaster}
                className="btn-secondary"
              >
                {testingMaster ? 'Testing...' : '🔍 Test'}
              </button>
              <button
                onClick={saveMasterConfig}
                className="btn-primary"
              >
                💾 Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ConnectionManager
