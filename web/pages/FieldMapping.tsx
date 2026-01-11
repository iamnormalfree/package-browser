import React, { useState, useEffect } from 'react'
import { CODE_FIELD_DEFINITIONS, FIELD_CATEGORIES } from '../../src/constants/fieldDefinitions'
import { useWorkflowState } from '../hooks/useWorkflowState'

interface AirtableField {
  id: string
  name: string
  type: string
}

interface FieldMapping {
  codeField: string
  airtableField: string
  validated: boolean
  confidence?: number // AI-suggested mapping confidence score
  suggested?: boolean // Whether this is an AI suggestion
}

interface DragState {
  isDragging: boolean
  draggedField: string | null
  draggedType: 'code' | 'airtable' | null
  dropTarget: string | null
}

const FieldMapping: React.FC = () => {
  const [mappings, setMappings] = useState<FieldMapping[]>([])
  const [airtableFields, setAirtableFields] = useState<AirtableField[]>([])
  const [loading, setLoading] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [viewMode, setViewMode] = useState<'table' | 'visual'>('visual')
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    draggedField: null,
    draggedType: null,
    dropTarget: null
  })


  // Using unified code field definitions
  const codeFields = CODE_FIELD_DEFINITIONS

  useEffect(() => {
    loadExistingMappings()
    loadAirtableFields()
  }, [])

  useEffect(() => {
    // Load existing mappings from localStorage or service
    const saved = localStorage.getItem('fieldMappings')
    if (saved) {
      setMappings(JSON.parse(saved))
    }
  }, [])

  const loadExistingMappings = async () => {
    // TODO: Load from Airtable storage
    const existingMappings: FieldMapping[] = [
      { codeField: 'bank', airtableField: 'Bank', validated: true, confidence: 95 },
      { codeField: 'name', airtableField: 'Package Name', validated: true, confidence: 90 },
      { codeField: 'propertyType', airtableField: 'Property Type', validated: true, confidence: 88 }
    ]
    setMappings(existingMappings)
    
    // Generate AI suggestions for unmapped fields
    generateSuggestions()
  }

  const generateSuggestions = () => {
    const suggestions: FieldMapping[] = [
      { codeField: 'minLoanAmount', airtableField: 'Min Loan Amount', validated: false, confidence: 92, suggested: true },
      { codeField: 'year1', airtableField: 'Year 1 Rate', validated: false, confidence: 85, suggested: true },
      { codeField: 'lockInPeriod', airtableField: 'Lock-in Period', validated: false, confidence: 80, suggested: true },
      { codeField: 'remarks', airtableField: 'Remarks', validated: false, confidence: 75, suggested: true }
    ]
    
    setMappings(prev => {
      const existing = prev.map(m => m.codeField)
      const newSuggestions = suggestions.filter(s => !existing.includes(s.codeField))
      return [...prev, ...newSuggestions]
    })
  }

  const loadAirtableFields = async () => {
    // TODO: Load from schema inspection
    const mockFields: AirtableField[] = [
      { id: 'fld1', name: 'Bank', type: 'singleSelect' },
      { id: 'fld2', name: 'Package Name', type: 'singleLineText' },
      { id: 'fld3', name: 'Property Type', type: 'singleSelect' },
      { id: 'fld4', name: 'Min Loan Amount', type: 'number' },
      { id: 'fld5', name: 'Year 1 Rate', type: 'singleLineText' },
      { id: 'fld6', name: 'Year 2 Rate', type: 'singleLineText' },
      { id: 'fld7', name: 'Year 3 Rate', type: 'singleLineText' },
      { id: 'fld8', name: 'Thereafter Rate', type: 'singleLineText' },
      { id: 'fld9', name: 'Lock-in Period', type: 'number' },
      { id: 'fld10', name: 'Remarks', type: 'longText' }
    ]
    setAirtableFields(mockFields)
  }

  const updateMapping = (codeField: string, airtableField: string, suggested = false) => {
    setMappings(prev => {
      const existing = prev.find(m => m.codeField === codeField)
      if (existing) {
        return prev.map(m => 
          m.codeField === codeField 
            ? { ...m, airtableField, validated: false, suggested }
            : m
        )
      } else {
        return [...prev, { codeField, airtableField, validated: false, suggested }]
      }
    })
  }

  const handleDragStart = (field: string, type: 'code' | 'airtable') => {
    setDragState({
      isDragging: true,
      draggedField: field,
      draggedType: type,
      dropTarget: null
    })
  }

  const handleDragOver = (e: React.DragEvent, targetField: string) => {
    e.preventDefault()
    setDragState(prev => ({ ...prev, dropTarget: targetField }))
  }

  const handleDragLeave = () => {
    setDragState(prev => ({ ...prev, dropTarget: null }))
  }

  const handleDrop = (e: React.DragEvent, targetField: string, targetType: 'code' | 'airtable') => {
    e.preventDefault()
    
    if (dragState.draggedField && dragState.draggedType) {
      if (dragState.draggedType === 'airtable' && targetType === 'code') {
        // Dropping Airtable field onto code field
        updateMapping(targetField, dragState.draggedField)
      } else if (dragState.draggedType === 'code' && targetType === 'airtable') {
        // Dropping code field onto Airtable field
        updateMapping(dragState.draggedField, targetField)
      }
    }
    
    setDragState({
      isDragging: false,
      draggedField: null,
      draggedType: null,
      dropTarget: null
    })
  }

  const handleDragEnd = () => {
    setDragState({
      isDragging: false,
      draggedField: null,
      draggedType: null,
      dropTarget: null
    })
  }

  const acceptSuggestion = (codeField: string) => {
    setMappings(prev => prev.map(m => 
      m.codeField === codeField 
        ? { ...m, suggested: false }
        : m
    ))
  }

  const rejectSuggestion = (codeField: string) => {
    setMappings(prev => prev.filter(m => !(m.codeField === codeField && m.suggested)))
  }

  const clearMapping = (codeField: string) => {
    setMappings(prev => prev.filter(m => m.codeField !== codeField))
  }

  const autoMapSuggestions = () => {
    setMappings(prev => prev.map(m => 
      m.suggested ? { ...m, suggested: false } : m
    ))
  }

  const saveMappings = async () => {
    setSaveStatus('saving')
    try {
      // TODO: Save to Airtable storage
      await new Promise(resolve => setTimeout(resolve, 1500))
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 3000)
    } catch (error) {
      setSaveStatus('error')
    }
  }

  const validateMappings = async () => {
    setLoading(true)
    try {
      // TODO: Test mappings with actual Airtable operations
      await new Promise(resolve => setTimeout(resolve, 2000))
      setMappings(prev => prev.map(m => ({ ...m, validated: true })))
    } catch (err) {
      console.error('Error updating mapping:', err)
    } finally {
      setLoading(false)
    }
  }

  const getMappingForField = (codeField: string): string => {
    return mappings.find(m => m.codeField === codeField)?.airtableField || ''
  }

  const isMappingValidated = (codeField: string): boolean => {
    return mappings.find(m => m.codeField === codeField)?.validated || false
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Field Mapping</h2>
        <p className="mt-2 text-gray-600">
          Map code fields to your Airtable fields for seamless data sync
        </p>
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <span className="text-blue-600 text-xl">ℹ️</span>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">About Code Fields</h3>
              <p className="mt-1 text-sm text-blue-700">
                These code fields represent the structure of mortgage packages parsed from WhatsApp messages.
                They correspond to the data extracted from bank rate sheets and stored in your Airtable.
              </p>
              <p className="mt-2 text-xs text-blue-600">
                Source: MortgagePackage interface from your package parsing system
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={validateMappings}
            disabled={loading || mappings.length === 0}
            className="btn-secondary"
          >
            {loading ? (
              <div className="flex items-center">
                <div className="loading-spinner w-4 h-4 mr-2"></div>
                Validating...
              </div>
            ) : (
              '✅ Validate Mappings'
            )}
          </button>
          <button
            onClick={saveMappings}
            disabled={saveStatus === 'saving' || mappings.length === 0}
            className="btn-primary"
          >
            {saveStatus === 'saving' ? (
              <div className="flex items-center">
                <div className="loading-spinner w-4 h-4 mr-2"></div>
                Saving...
              </div>
            ) : (
              '💾 Save Mappings'
            )}
          </button>
          <button
            onClick={autoMapSuggestions}
            disabled={!mappings.some(m => m.suggested)}
            className="btn-secondary"
          >
            🤖 Accept All Suggestions
          </button>
        </div>
        
        {/* View Mode Toggle */}
        <div className="flex border border-gray-300 rounded-md overflow-hidden">
          <button
            onClick={() => setViewMode('visual')}
            className={`px-4 py-2 text-sm ${
              viewMode === 'visual' 
                ? 'bg-blue-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            🎨 Visual Mapping
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-4 py-2 text-sm border-l border-gray-300 ${
              viewMode === 'table' 
                ? 'bg-blue-600 text-white' 
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            📋 Table View
          </button>
        </div>

        {saveStatus === 'saved' && (
          <div className="text-green-600 text-sm font-medium">
            ✅ Mappings saved successfully!
          </div>
        )}
        {saveStatus === 'error' && (
          <div className="text-red-600 text-sm font-medium">
            ❌ Failed to save mappings
          </div>
        )}
      </div>

      {/* Content based on view mode */}
      {viewMode === 'visual' ? (
        /* Complete Side-by-Side Lists View */
        <div className="grid grid-cols-2 gap-4 h-[calc(100vh-300px)] min-h-[600px]">
          {/* Code Fields Column - Complete List */}
          <div className="card h-full flex flex-col min-w-0">
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <span className="mr-2">💻</span>
                Code Fields
                <span className="ml-2 text-sm text-gray-500">({codeFields.length} fields)</span>
              </h3>
              <div className="text-xs text-gray-500">
                {mappings.filter(m => m.airtableField).length} mapped
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {codeFields.map((field) => {
                const mapping = mappings.find(m => m.codeField === field.field)
                const isMapped = !!mapping?.airtableField
                const isDropTarget = dragState.dropTarget === field.field
                
                return (
                  <div
                    key={field.field}
                    draggable
                    onDragStart={() => handleDragStart(field.field, 'code')}
                    onDragOver={(e) => handleDragOver(e, field.field)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, field.field, 'code')}
                    onDragEnd={handleDragEnd}
                    className={`p-4 border-2 rounded-lg cursor-move transition-all ${
                      isMapped 
                        ? 'border-green-300 bg-green-50' 
                        : isDropTarget
                        ? 'border-blue-400 bg-blue-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    } ${dragState.isDragging && dragState.draggedField === field.field ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <span className="font-mono text-sm font-medium text-gray-900">
                            {field.field}
                          </span>
                          {field.required && (
                            <span className="ml-2 text-xs text-red-600 font-medium">*</span>
                          )}
                          <span className="ml-2 text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                            {field.type}
                          </span>
                        </div>
                        
                        <div className="mb-2">
                          <span className="font-medium text-gray-900">{field.displayName}</span>
                          <span className={`ml-2 text-xs px-2 py-1 rounded ${
                            FIELD_CATEGORIES[field.category].name === 'Core Fields' ? 'bg-blue-100 text-blue-700' :
                            FIELD_CATEGORIES[field.category].name === 'Interest Rates' ? 'bg-green-100 text-green-700' :
                            FIELD_CATEGORIES[field.category].name === 'Terms & Conditions' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-purple-100 text-purple-700'
                          }`}>
                            {FIELD_CATEGORIES[field.category].icon} {FIELD_CATEGORIES[field.category].name}
                          </span>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-2">{field.description}</p>
                        
                        {field.examples && field.examples.length > 0 && (
                          <div className="mb-2">
                            <span className="text-xs text-gray-500">Examples: </span>
                            <span className="text-xs font-mono text-gray-700">
                              {field.examples.slice(0, 2).join(', ')}
                              {field.examples.length > 2 && '...'}
                            </span>
                          </div>
                        )}
                        
                        {isMapped && (
                          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
                            <div className="flex items-center text-sm">
                              <span className="text-green-600 mr-2">→</span>
                              <span className="font-medium text-green-800">{mapping.airtableField}</span>
                              {mapping.confidence && (
                                <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                                  {mapping.confidence}% match
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => clearMapping(field.field)}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                        
                        {mapping?.suggested && (
                          <div className="mt-2 flex items-center space-x-2">
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                              🤖 AI Suggestion
                            </span>
                            <button
                              onClick={() => acceptSuggestion(field.field)}
                              className="text-xs text-green-600 hover:text-green-800"
                            >
                              ✓ Accept
                            </button>
                            <button
                              onClick={() => rejectSuggestion(field.field)}
                              className="text-xs text-red-600 hover:text-red-800"
                            >
                              ✕ Reject
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="ml-2 text-gray-400">
                        ⋮⋮
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Airtable Fields Column - Complete List */}
          <div className="card h-full flex flex-col min-w-0">
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
              <h3 className="text-lg font-medium text-gray-900 flex items-center">
                <span className="mr-2">🗃️</span>
                Airtable Fields
                <span className="ml-2 text-sm text-gray-500">({airtableFields.length} fields)</span>
              </h3>
              <div className="text-xs text-gray-500">
                {airtableFields.filter(f => mappings.some(m => m.airtableField === f.name)).length} mapped
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {airtableFields.map((field) => {
                const isMapped = mappings.some(m => m.airtableField === field.name)
                const isDropTarget = dragState.dropTarget === field.name
                const mappedToCodeField = mappings.find(m => m.airtableField === field.name)?.codeField
                
                return (
                  <div
                    key={field.id}
                    draggable
                    onDragStart={() => handleDragStart(field.name, 'airtable')}
                    onDragOver={(e) => handleDragOver(e, field.name)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, field.name, 'airtable')}
                    onDragEnd={handleDragEnd}
                    className={`p-4 border-2 rounded-lg cursor-move transition-all ${
                      isMapped 
                        ? 'border-green-300 bg-green-50' 
                        : isDropTarget
                        ? 'border-blue-400 bg-blue-50'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    } ${dragState.isDragging && dragState.draggedField === field.name ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-1">
                          <span className="font-medium text-gray-900">{field.name}</span>
                          <span className="ml-2 text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">
                            {field.type}
                          </span>
                        </div>
                        <span className="text-xs text-gray-500 font-mono">{field.id}</span>
                        

                        
                        {isMapped && (
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center text-sm">
                                <span className="text-green-600 mr-2">←</span>
                                <span className="font-medium text-green-800">{mappedToCodeField}</span>
                              </div>
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                                ✓ Mapped
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="text-gray-400">
                        ⋮⋮
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Table View */
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Field Mappings</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Code Field</th>
                  <th>Display Name</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Required</th>
                  <th>Airtable Field</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {codeFields.map((field) => (
                  <tr key={field.field}>
                    <td className="font-mono text-sm">{field.field}</td>
                    <td className="font-medium">{field.displayName}</td>
                    <td>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        field.category === 'core' ? 'bg-blue-100 text-blue-800' :
                        field.category === 'rates' ? 'bg-green-100 text-green-800' :
                        field.category === 'terms' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {FIELD_CATEGORIES[field.category].icon} {FIELD_CATEGORIES[field.category].name}
                      </span>
                    </td>
                    <td>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {field.type}
                      </span>
                    </td>
                    <td>
                      {field.required ? (
                        <span className="text-red-600 font-medium">Required</span>
                      ) : (
                        <span className="text-gray-400">Optional</span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center space-x-2">
                        <select
                          value={getMappingForField(field.field)}
                          onChange={(e) => updateMapping(field.field, e.target.value)}
                          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        >
                          <option value="">Select Airtable field...</option>
                          {airtableFields.map((airtableField) => (
                            <option key={airtableField.id} value={airtableField.name}>
                              {airtableField.name} ({airtableField.type})
                            </option>
                          ))}
                        </select>
                        {getMappingForField(field.field) && (
                          <button
                            onClick={() => clearMapping(field.field)}
                            className="text-red-600 hover:text-red-800 text-sm px-2"
                            title="Clear mapping"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center space-x-2">
                        {getMappingForField(field.field) ? (
                          isMappingValidated(field.field) ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              ✅ Validated
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              ⏳ Pending
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            ➖ Not mapped
                          </span>
                        )}
                        
                        {mappings.find(m => m.codeField === field.field)?.suggested && (
                          <div className="flex items-center space-x-1">
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">🤖</span>
                            <button
                              onClick={() => acceptSuggestion(field.field)}
                              className="text-xs text-green-600 hover:text-green-800"
                            >
                              ✓
                            </button>
                            <button
                              onClick={() => rejectSuggestion(field.field)}
                              className="text-xs text-red-600 hover:text-red-800"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                        
                        {mappings.find(m => m.codeField === field.field)?.confidence && (
                          <span className="text-xs text-gray-500">
                            {mappings.find(m => m.codeField === field.field)?.confidence}%
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="text-2xl font-bold text-blue-600">{codeFields.length}</div>
          <div className="text-sm text-gray-600">Code Fields</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-green-600">{mappings.filter(m => !m.suggested).length}</div>
          <div className="text-sm text-gray-600">Mapped</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-yellow-600">{mappings.filter(m => m.suggested).length}</div>
          <div className="text-sm text-gray-600">Suggestions</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-purple-600">{mappings.filter(m => m.validated).length}</div>
          <div className="text-sm text-gray-600">Validated</div>
        </div>
      </div>
    </div>
  )
}

export default FieldMapping
