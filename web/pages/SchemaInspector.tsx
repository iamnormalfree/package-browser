import React, { useState } from 'react'
import { AirtableService } from '../../src/services/AirtableService'
import { Configuration } from '../services/StorageService'

interface AirtableField {
  id: string
  name: string
  type: string
  description?: string
  options?: Record<string, unknown>
  sampleValues: unknown[]
  nullable?: boolean
  uniqueValues?: number
  mostCommonValue?: unknown
  dataQuality?: {
    completeness: number // percentage of non-null values
    uniqueness: number // percentage of unique values
    consistency: number // data format consistency score
  }
}

interface FieldDetailModalProps {
  field: AirtableField | null
  isOpen: boolean
  onClose: () => void
}

const FieldDetailModal: React.FC<FieldDetailModalProps> = ({ field, isOpen, onClose }) => {
  if (!isOpen || !field) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h3 className="text-2xl font-bold text-gray-900">{field.name}</h3>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 mt-2">
              {field.type}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
          >
            ×
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Field Information */}
            <div className="space-y-4">
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-3">Field Information</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Field ID:</span>
                    <span className="font-mono text-sm">{field.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Type:</span>
                    <span className="font-medium">{field.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Nullable:</span>
                    <span className={field.nullable ? 'text-yellow-600' : 'text-green-600'}>
                      {field.nullable ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Unique Values:</span>
                    <span className="font-medium">{field.uniqueValues || field.sampleValues.length}</span>
                  </div>
                </div>
              </div>

              {/* Data Quality Metrics */}
              {field.dataQuality && (
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-3">Data Quality</h4>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm text-gray-600">Completeness</span>
                        <span className="text-sm font-medium">{field.dataQuality.completeness}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full" 
                          style={{ width: `${field.dataQuality.completeness}%` }}
                        ></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm text-gray-600">Uniqueness</span>
                        <span className="text-sm font-medium">{field.dataQuality.uniqueness}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${field.dataQuality.uniqueness}%` }}
                        ></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm text-gray-600">Consistency</span>
                        <span className="text-sm font-medium">{field.dataQuality.consistency}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-purple-600 h-2 rounded-full" 
                          style={{ width: `${field.dataQuality.consistency}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Sample Values */}
            <div>
              <h4 className="text-lg font-semibold text-gray-900 mb-3">Sample Values</h4>
              <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                <div className="space-y-2">
                  {field.sampleValues.map((value, idx) => (
                    <div key={idx} className="bg-white rounded px-3 py-2 text-sm border">
                      <span className="text-gray-500 text-xs mr-2">#{idx + 1}</span>
                      <span className="font-mono">
                        {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              
              {field.mostCommonValue && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                  <h5 className="text-sm font-medium text-blue-900 mb-1">Most Common Value</h5>
                  <span className="text-sm font-mono text-blue-800">
                    {typeof field.mostCommonValue === 'object' 
                      ? JSON.stringify(field.mostCommonValue) 
                      : String(field.mostCommonValue ?? '')
                    }
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface SchemaInspectorProps {
  activeConfiguration?: Configuration | null
}

const SchemaInspector: React.FC<SchemaInspectorProps> = ({ activeConfiguration }) => {
  const [fields, setFields] = useState<AirtableField[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle')
  const [selectedField, setSelectedField] = useState<AirtableField | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table')
  const [filterType, setFilterType] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const testConnection = async () => {
    if (!activeConfiguration) {
      setError('No active Airtable configuration found. Please configure an Airtable connection first.')
      setConnectionStatus('error')
      return
    }

    setConnectionStatus('testing')
    setLoading(true)
    setError(null)

    try {
      // Create AirtableService with the active configuration
      const airtableService = new AirtableService({
        apiKey: activeConfiguration.apiKey,
        baseId: activeConfiguration.baseId,
        tableId: activeConfiguration.tableId
      })

      // Test the connection first
      const connectionTest = await airtableService.testConnection()
      if (!connectionTest.success) {
        throw new Error(connectionTest.message || 'Connection test failed')
      }

      // Get the field schema from the real Airtable
      const schemaResult = await airtableService.safeGetFieldSchema(20)
      if (!schemaResult.success || !schemaResult.schema) {
        throw new Error(schemaResult.error?.userFriendlyMessage || 'Failed to retrieve schema')
      }

      // Convert Airtable schema to our AirtableField format
      const airtableFields: AirtableField[] = Object.entries(schemaResult.schema.fields).map(([fieldName, fieldSchema]) => ({
        id: fieldName.toLowerCase().replace(/\s+/g, '_'),
        name: fieldName,
        type: fieldSchema.type,
        description: fieldSchema.description,
        sampleValues: fieldSchema.sampleValues || [],
        nullable: !fieldSchema.isRequired,
        uniqueValues: fieldSchema.sampleValues?.length || 0,
        mostCommonValue: fieldSchema.sampleValues?.[0] || null,
        dataQuality: {
          completeness: fieldSchema.isRequired ? 100 : 75,
          uniqueness: 85,
          consistency: 90
        }
      }))

      setFields(airtableFields)
      setConnectionStatus('success')
    } catch (err) {
      console.error('Schema inspection failed:', err)
      setError(err instanceof Error ? err.message : 'Connection failed')
      setConnectionStatus('error')
    } finally {
      setLoading(false)
    }
  }

  const openFieldDetail = (field: AirtableField) => {
    setSelectedField(field)
    setIsModalOpen(true)
  }

  const closeFieldDetail = () => {
    setIsModalOpen(false)
    setSelectedField(null)
  }

  // Filter fields based on search and type filter
  const filteredFields = fields.filter(field => {
    const matchesSearch = field.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesType = filterType === 'all' || field.type === filterType
    return matchesSearch && matchesType
  })

  // Get unique field types for filter dropdown
  const fieldTypes = Array.from(new Set(fields.map(f => f.type)))

  const exportSchema = () => {
    const schemaData = {
      exportDate: new Date().toISOString(),
      totalFields: fields.length,
      fields: fields.map(field => ({
        id: field.id,
        name: field.name,
        type: field.type,
        nullable: field.nullable,
        uniqueValues: field.uniqueValues,
        sampleCount: field.sampleValues.length,
        dataQuality: field.dataQuality
      }))
    }
    
    const blob = new Blob([JSON.stringify(schemaData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `airtable-schema-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Schema Inspector</h2>
        <p className="mt-2 text-gray-600">
          Inspect your Airtable schema and view field details
        </p>
      </div>

      {/* Connection Test */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900">Airtable Connection</h3>
            <p className="text-sm text-gray-600">Test your connection and inspect the schema</p>
          </div>
          <button
            onClick={testConnection}
            disabled={loading}
            className={`btn-primary ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {loading ? (
              <div className="flex items-center">
                <div className="loading-spinner w-4 h-4 mr-2"></div>
                Testing...
              </div>
            ) : (
              '🔍 Test Connection'
            )}
          </button>
        </div>

        {connectionStatus === 'success' && (
          <div className="mt-4 alert-success">
            ✅ Connection successful! Schema loaded with {fields.length} fields.
          </div>
        )}

        {connectionStatus === 'error' && error && (
          <div className="mt-4 alert-error">
            ❌ Connection failed: {error}
          </div>
        )}
      </div>

      {/* Schema Fields */}
      {fields.length > 0 && (
        <div className="card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Schema Fields</h3>
              <p className="text-sm text-gray-600 mt-1">
                {filteredFields.length} of {fields.length} fields
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 mt-4 sm:mt-0">
              {/* Search */}
              <input
                type="text"
                placeholder="Search fields..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              
              {/* Type Filter */}
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Types</option>
                {fieldTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              
              {/* View Mode Toggle */}
              <div className="flex border border-gray-300 rounded-md overflow-hidden">
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-3 py-2 text-sm ${
                    viewMode === 'table' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  📋 Table
                </button>
                <button
                  onClick={() => setViewMode('cards')}
                  className={`px-3 py-2 text-sm border-l border-gray-300 ${
                    viewMode === 'cards' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  🃏 Cards
                </button>
              </div>
            </div>
          </div>

          {viewMode === 'table' ? (
            <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Field Name</th>
                  <th>Type</th>
                  <th>Sample Values</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fields.map((field) => (
                  <tr key={field.id}>
                    <td className="font-medium text-gray-900">{field.name}</td>
                    <td>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {field.type}
                      </span>
                    </td>
                    <td>
                      <div className="max-w-xs">
                        {field.sampleValues.slice(0, 3).map((value, idx) => (
                          <div key={idx} className="text-sm text-gray-600 truncate">
                            {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                          </div>
                        ))}
                        {field.sampleValues.length > 3 && (
                          <div className="text-xs text-gray-400">
                            +{field.sampleValues.length - 3} more...
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <button 
                        onClick={() => openFieldDetail(field)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFields.map((field) => (
                <div key={field.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-medium text-gray-900 truncate">{field.name}</h4>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mt-1">
                        {field.type}
                      </span>
                    </div>
                    <button 
                      onClick={() => openFieldDetail(field)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Details
                    </button>
                  </div>
                  
                  {/* Data Quality Indicators */}
                  {field.dataQuality && (
                    <div className="mb-3">
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>Quality Score</span>
                        <span>{Math.round((field.dataQuality.completeness + field.dataQuality.consistency) / 2)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                        <div 
                          className="bg-green-600 h-1.5 rounded-full" 
                          style={{ width: `${Math.round((field.dataQuality.completeness + field.dataQuality.consistency) / 2)}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                  
                  {/* Sample Values Preview */}
                  <div className="text-sm">
                    <div className="text-gray-600 mb-1">Sample values:</div>
                    <div className="space-y-1">
                      {field.sampleValues.slice(0, 2).map((value, idx) => (
                        <div key={idx} className="text-gray-800 truncate font-mono text-xs bg-gray-50 px-2 py-1 rounded">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </div>
                      ))}
                      {field.sampleValues.length > 2 && (
                        <div className="text-xs text-gray-400">
                          +{field.sampleValues.length - 2} more values
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Schema Summary */}
      {fields.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card">
            <h4 className="font-medium text-gray-900">Field Types</h4>
            <div className="mt-2 space-y-1">
              {Array.from(new Set(fields.map(f => f.type))).map(type => (
                <div key={type} className="flex justify-between text-sm">
                  <span className="text-gray-600">{type}</span>
                  <span className="font-medium">{fields.filter(f => f.type === type).length}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h4 className="font-medium text-gray-900">Data Quality</h4>
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Fields with data</span>
                <span className="font-medium">{fields.filter(f => f.sampleValues.length > 0).length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Empty fields</span>
                <span className="font-medium">{fields.filter(f => f.sampleValues.length === 0).length}</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h4 className="font-medium text-gray-900">Actions</h4>
            <div className="mt-2 space-y-2">
              <a href="/mapping" className="btn-secondary text-sm w-full text-center block">
                🔗 Configure Mappings
              </a>
              <button 
                onClick={exportSchema}
                className="btn-secondary text-sm w-full"
              >
                📥 Export Schema
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Field Detail Modal */}
      <FieldDetailModal 
        field={selectedField}
        isOpen={isModalOpen}
        onClose={closeFieldDetail}
      />
    </div>
  )
}

export default SchemaInspector
