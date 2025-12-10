import { useState, useEffect } from 'react'

interface SettingsData {
  airtablePAT: string
  n8nWebhookUrl: string
  uploadBackupToWebhook: boolean
  baseId: string
  tableId: string
  llmProvider: 'openai' | 'huggingface' | ''
  llmApiKey: string
  llmEndpoint: string
  llmModel: string
}

interface SettingsProps {
  onClose: () => void
}

export default function Settings({ onClose }: SettingsProps) {
  const [settings, setSettings] = useState<SettingsData>({
    airtablePAT: '',
    n8nWebhookUrl: '',
    uploadBackupToWebhook: false,
    baseId: '',
    tableId: '',
    llmProvider: '',
    llmApiKey: '',
    llmEndpoint: '',
    llmModel: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Load settings from Chrome storage on component mount
  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setIsLoading(true)
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
                const result = await chrome.storage.sync.get([
          'airtablePAT',
          'n8nWebhookUrl',
          'uploadBackupToWebhook',
          'baseId',
          'tableId',
          'llmProvider',
          'llmApiKey',
          'llmEndpoint',
          'llmModel'
        ])
        
        setSettings({
          airtablePAT: result.airtablePAT || '',
          n8nWebhookUrl: result.n8nWebhookUrl || '',
          uploadBackupToWebhook: result.uploadBackupToWebhook || false,
          baseId: result.baseId || '',
          tableId: result.tableId || '',
          llmProvider: result.llmProvider || '',
          llmApiKey: result.llmApiKey || '',
          llmEndpoint: result.llmEndpoint || '',
          llmModel: result.llmModel || ''
        })
      }
    } catch (error) {
      console.error('Error loading settings:', error)
      alert('Error loading settings')
    } finally {
      setIsLoading(false)
    }
  }

  const saveSettings = async () => {
    setIsSaving(true)
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        // TODO: Encrypt the PAT before storing
        await chrome.storage.sync.set({
          airtablePAT: settings.airtablePAT,
          n8nWebhookUrl: settings.n8nWebhookUrl,
          uploadBackupToWebhook: settings.uploadBackupToWebhook,
          baseId: settings.baseId,
          tableId: settings.tableId,
          llmProvider: settings.llmProvider,
          llmApiKey: settings.llmApiKey,
          llmEndpoint: settings.llmEndpoint,
          llmModel: settings.llmModel
        })
        
        alert('Settings saved successfully!')
        onClose()
      }
    } catch (error) {
      console.error('Error saving settings:', error)
      alert('Error saving settings')
    } finally {
      setIsSaving(false)
    }
  }

  const handleInputChange = (field: keyof SettingsData, value: string | boolean) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }))
  }

  if (isLoading) {
    return (
      <div className="w-[480px] min-h-[500px] bg-white">
        <div className="bg-gradient-to-r from-gray-600 to-gray-700 text-white p-6">
          <h1 className="text-xl font-semibold">Settings</h1>
          <p className="text-gray-100 text-sm mt-1">Loading configuration...</p>
        </div>
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading settings...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-[480px] min-h-[500px] bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-600 to-gray-700 text-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Extension Settings</h1>
            <p className="text-gray-100 text-sm mt-1">Configure Airtable and backup options</p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 text-gray-100 hover:text-white hover:bg-gray-600 rounded-lg transition-colors text-lg font-bold"
            title="Close Settings"
          >
            ×
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-8 max-h-[400px] overflow-y-auto">
        {/* Airtable Configuration */}
        <div>
          <div className="flex items-center mb-4">
            <span className="text-blue-600 mr-2 text-sm">📊</span>
            <h2 className="text-lg font-semibold text-gray-800">Airtable Configuration</h2>
          </div>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="baseId" className="block text-sm font-medium text-gray-700 mb-2">
                Base ID
              </label>
              <input
                id="baseId"
                type="text"
                value={settings.baseId}
                onChange={(e) => handleInputChange('baseId', e.target.value)}
                placeholder="appXXXXXXXXXXXXXX"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
              />
            </div>

            <div>
              <label htmlFor="tableId" className="block text-sm font-medium text-gray-700 mb-2">
                Table ID
              </label>
              <input
                id="tableId"
                type="text"
                value={settings.tableId}
                onChange={(e) => handleInputChange('tableId', e.target.value)}
                placeholder="tblXXXXXXXXXXXXXX"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
              />
            </div>

            <div>
              <label htmlFor="airtablePAT" className="block text-sm font-medium text-gray-700 mb-2">
                Personal Access Token (PAT)
              </label>
              <input
                id="airtablePAT"
                type="password"
                value={settings.airtablePAT}
                onChange={(e) => handleInputChange('airtablePAT', e.target.value)}
                placeholder="patXXXXXXXXXXXXXX..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
              />
              <p className="text-xs text-gray-500 mt-1">
                Generate from <a href="https://airtable.com/developers/web/api/introduction" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700">Airtable Developer Hub</a>
              </p>
            </div>
          </div>
        </div>

        {/* LLM Configuration */}
        <div>
          <div className="flex items-center mb-4">
            <span className="text-blue-600 mr-2 text-sm">🤖</span>
            <h2 className="text-lg font-semibold text-gray-800">AI/LLM Configuration</h2>
          </div>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="llmProvider" className="block text-sm font-medium text-gray-700 mb-2">
                LLM Provider
              </label>
              <select
                id="llmProvider"
                value={settings.llmProvider}
                onChange={(e) => handleInputChange('llmProvider', e.target.value as 'openai' | 'huggingface' | '')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
              >
                <option value="">Select provider...</option>
                <option value="openai">OpenAI</option>
                <option value="huggingface">Hugging Face</option>
              </select>
            </div>

            {settings.llmProvider && (
              <>
                <div>
                  <label htmlFor="llmApiKey" className="block text-sm font-medium text-gray-700 mb-2">
                    API Key
                  </label>
                  <input
                    id="llmApiKey"
                    type="password"
                    value={settings.llmApiKey}
                    onChange={(e) => handleInputChange('llmApiKey', e.target.value)}
                    placeholder={settings.llmProvider === 'openai' ? 'sk-...' : 'hf_...'}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {settings.llmProvider === 'openai' ? (
                      <>Get from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700">OpenAI API Keys</a></>
                    ) : (
                      <>Get from <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700">Hugging Face Tokens</a></>
                    )}
                  </p>
                </div>

                <div>
                  <label htmlFor="llmModel" className="block text-sm font-medium text-gray-700 mb-2">
                    Model (optional)
                  </label>
                  <input
                    id="llmModel"
                    type="text"
                    value={settings.llmModel}
                    onChange={(e) => handleInputChange('llmModel', e.target.value)}
                    placeholder={settings.llmProvider === 'openai' ? 'gpt-4 (default)' : 'microsoft/DialoGPT-large (default)'}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
                  />
                </div>

                {settings.llmProvider === 'huggingface' && (
                  <div>
                    <label htmlFor="llmEndpoint" className="block text-sm font-medium text-gray-700 mb-2">
                      Custom Endpoint (optional)
                    </label>
                    <input
                      id="llmEndpoint"
                      type="url"
                      value={settings.llmEndpoint}
                      onChange={(e) => handleInputChange('llmEndpoint', e.target.value)}
                      placeholder="https://api-inference.huggingface.co/models/..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Backup Configuration */}
        <div>
          <div className="flex items-center mb-4">
            <span className="text-green-600 mr-2 text-sm">☁️</span>
            <h2 className="text-lg font-semibold text-gray-800">Backup Configuration</h2>
          </div>
          
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="flex items-center">
                <input
                  id="uploadBackup"
                  type="checkbox"
                  checked={settings.uploadBackupToWebhook}
                  onChange={(e) => handleInputChange('uploadBackupToWebhook', e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="uploadBackup" className="ml-3 block text-sm font-medium text-gray-700">
                  Upload backups to webhook
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-2 ml-7">
                Automatically upload backup snapshots to your n8n webhook endpoint
              </p>
            </div>

            {settings.uploadBackupToWebhook && (
              <div>
                <label htmlFor="webhookUrl" className="block text-sm font-medium text-gray-700 mb-2">
                  n8n Webhook URL
                </label>
                <input
                  id="webhookUrl"
                  type="url"
                  value={settings.n8nWebhookUrl}
                  onChange={(e) => handleInputChange('n8nWebhookUrl', e.target.value)}
                  placeholder="https://your-n8n-instance.com/webhook/..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
                />
                                  <p className="text-xs text-gray-500 mt-1">
                    Webhook endpoint for backup uploads (supports files &gt;5MB)
                  </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 p-6">
        <div className="flex space-x-3">
          <button
            onClick={saveSettings}
            disabled={isSaving}
            className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all duration-200 ${
              isSaving
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md'
            }`}
          >
            {isSaving ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-white mr-2"></div>
                Saving...
              </div>
            ) : (
              'Save Settings'
            )}
          </button>
          
          <button
            onClick={onClose}
            className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
} 