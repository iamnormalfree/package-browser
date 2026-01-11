import React, { useState, useEffect } from 'react'
import WorkflowTabs from '../components/WorkflowTabs'

interface WorkflowState {
  fieldMappings: Record<string, string>
  selectedPackages: string[]
  resolvedConflicts: string[]
  batchOperations: any[]
  currentStep: string
  completedSteps: Set<string>
}

const WorkflowDemo: React.FC = () => {
  const [workflowState, setWorkflowState] = useState<WorkflowState>(() => {
    // Load from localStorage if available
    try {
      const saved = localStorage.getItem('workflow-demo-state')
      if (saved) {
        const parsed = JSON.parse(saved)
        return {
          ...parsed,
          completedSteps: new Set(parsed.completedSteps || [])
        }
      }
    } catch (error) {
      console.warn('Failed to load workflow state:', error)
    }
    
    return {
      fieldMappings: {},
      selectedPackages: [],
      resolvedConflicts: [],
      batchOperations: [],
      currentStep: 'field-mapping',
      completedSteps: new Set<string>()
    }
  })

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info'
    message: string
  } | null>(null)

  // Save to localStorage whenever state changes
  useEffect(() => {
    try {
      const toSave = {
        ...workflowState,
        completedSteps: Array.from(workflowState.completedSteps)
      }
      localStorage.setItem('workflow-demo-state', JSON.stringify(toSave))
    } catch (error) {
      console.warn('Failed to save workflow state:', error)
    }
  }, [workflowState])

  // Auto-update completed steps based on state
  useEffect(() => {
    const newCompletedSteps = new Set(workflowState.completedSteps)
    
    if (Object.keys(workflowState.fieldMappings).length > 0) {
      newCompletedSteps.add('field-mapping')
    }
    
    if (workflowState.selectedPackages.length > 0) {
      newCompletedSteps.add('package-manager')
    }
    
    if (workflowState.resolvedConflicts.length > 0) {
      newCompletedSteps.add('conflict-resolution')
    }
    
    if (workflowState.batchOperations.length > 0) {
      newCompletedSteps.add('batch-preview')
    }
    
    if (newCompletedSteps.size !== workflowState.completedSteps.size) {
      setWorkflowState(prev => ({
        ...prev,
        completedSteps: newCompletedSteps
      }))
    }
  }, [workflowState.fieldMappings, workflowState.selectedPackages, workflowState.resolvedConflicts, workflowState.batchOperations, workflowState.completedSteps])

  const canProceedToStep = (step: string): boolean => {
    switch (step) {
      case 'field-mapping':
        return true // Always accessible
      
      case 'package-manager':
        return Object.keys(workflowState.fieldMappings).length > 0
      
      case 'conflict-resolution':
        return workflowState.selectedPackages.length > 0
      
      case 'batch-preview':
        return workflowState.resolvedConflicts.length >= 0 // Can proceed even with no conflicts
      
      default:
        return false
    }
  }

  const handleTabChange = (newStep: string) => {
    if (canProceedToStep(newStep)) {
      setWorkflowState(prev => ({
        ...prev,
        currentStep: newStep
      }))
      setStatusMessage(null)
    } else {
      setStatusMessage({
        type: 'error',
        message: `Cannot proceed to ${newStep}. Complete previous steps first.`
      })
    }
  }

  const simulateFieldMapping = () => {
    const mockMappings = {
      'bank': 'Bank Name',
      'name': 'Package Name',
      'propertyType': 'Property Type',
      'minLoanAmount': 'Min Loan Amount',
      'year1InterestType': 'Year 1 Rate'
    }
    
    setWorkflowState(prev => ({
      ...prev,
      fieldMappings: mockMappings
    }))
    
    setStatusMessage({
      type: 'success',
      message: `Field mappings configured: ${Object.keys(mockMappings).length} mappings created`
    })
  }

  const simulatePackageSelection = () => {
    const mockPackages = ['pkg-1', 'pkg-2', 'pkg-3', 'pkg-4', 'pkg-5']
    
    setWorkflowState(prev => ({
      ...prev,
      selectedPackages: mockPackages
    }))
    
    setStatusMessage({
      type: 'success',
      message: `Packages selected: ${mockPackages.length} packages ready for sync`
    })
  }

  const simulateConflictResolution = () => {
    const mockConflicts = ['conflict-1', 'conflict-2']
    
    setWorkflowState(prev => ({
      ...prev,
      resolvedConflicts: mockConflicts
    }))
    
    setStatusMessage({
      type: 'success',
      message: `Conflicts resolved: ${mockConflicts.length} conflicts handled`
    })
  }

  const simulateBatchOperations = () => {
    const mockOperations = [
      { id: 'op-1', type: 'insert', status: 'ready' },
      { id: 'op-2', type: 'update', status: 'ready' },
      { id: 'op-3', type: 'insert', status: 'ready' }
    ]
    
    setWorkflowState(prev => ({
      ...prev,
      batchOperations: mockOperations
    }))
    
    setStatusMessage({
      type: 'success',
      message: `Batch operations prepared: ${mockOperations.length} operations ready for execution`
    })
  }

  const resetWorkflow = () => {
    setWorkflowState({
      fieldMappings: {},
      selectedPackages: [],
      resolvedConflicts: [],
      batchOperations: [],
      currentStep: 'field-mapping',
      completedSteps: new Set()
    })
    setStatusMessage({
      type: 'info',
      message: 'Workflow reset successfully'
    })
  }

  const dismissMessage = () => {
    setStatusMessage(null)
  }

  const renderCurrentStep = () => {
    switch (workflowState.currentStep) {
      case 'field-mapping':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">🔗 Field Mapping</h2>
              <p className="text-gray-600 mb-6">Map code fields to Airtable fields for data synchronization</p>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="font-medium text-gray-900 mb-4">Current Mappings</h3>
              {Object.keys(workflowState.fieldMappings).length === 0 ? (
                <p className="text-gray-500 text-sm">No field mappings configured yet</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(workflowState.fieldMappings).map(([codeField, airtableField]) => (
                    <div key={codeField} className="flex justify-between items-center bg-white p-3 rounded border">
                      <span className="font-mono text-sm text-blue-600">{codeField}</span>
                      <span className="text-gray-400">→</span>
                      <span className="text-sm text-green-600">{airtableField}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="text-center">
              <button
                onClick={simulateFieldMapping}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 font-medium"
              >
                Configure Field Mappings
              </button>
            </div>
          </div>
        )
      
      case 'package-manager':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">📦 Package Manager</h2>
              <p className="text-gray-600 mb-6">Select packages to synchronize with Airtable</p>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="font-medium text-gray-900 mb-4">Selected Packages</h3>
              {workflowState.selectedPackages.length === 0 ? (
                <p className="text-gray-500 text-sm">No packages selected yet</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {workflowState.selectedPackages.map((pkg) => (
                    <div key={pkg} className="bg-white p-3 rounded border">
                      <span className="font-mono text-sm text-blue-600">{pkg}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="text-center">
              <button
                onClick={simulatePackageSelection}
                disabled={Object.keys(workflowState.fieldMappings).length === 0}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                Select Packages
              </button>
            </div>
          </div>
        )
      
      case 'conflict-resolution':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">⚠️ Conflict Resolution</h2>
              <p className="text-gray-600 mb-6">Resolve data conflicts before synchronization</p>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="font-medium text-gray-900 mb-4">Resolved Conflicts</h3>
              {workflowState.resolvedConflicts.length === 0 ? (
                <p className="text-gray-500 text-sm">No conflicts resolved yet</p>
              ) : (
                <div className="space-y-2">
                  {workflowState.resolvedConflicts.map((conflict) => (
                    <div key={conflict} className="bg-white p-3 rounded border flex items-center">
                      <span className="text-green-600 mr-2">✓</span>
                      <span className="font-mono text-sm text-blue-600">{conflict}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="text-center">
              <button
                onClick={simulateConflictResolution}
                disabled={workflowState.selectedPackages.length === 0}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                Resolve Conflicts
              </button>
            </div>
          </div>
        )
      
      case 'batch-preview':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">🚀 Batch Preview</h2>
              <p className="text-gray-600 mb-6">Preview and execute batch operations</p>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="font-medium text-gray-900 mb-4">Batch Operations</h3>
              {workflowState.batchOperations.length === 0 ? (
                <p className="text-gray-500 text-sm">No batch operations prepared yet</p>
              ) : (
                <div className="space-y-2">
                  {workflowState.batchOperations.map((op) => (
                    <div key={op.id} className="bg-white p-3 rounded border flex items-center justify-between">
                      <div className="flex items-center">
                        <span className="font-mono text-sm text-blue-600">{op.id}</span>
                        <span className="ml-3 text-sm text-gray-600">{op.type}</span>
                      </div>
                      <span className="text-green-600 text-sm">{op.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="text-center">
              <button
                onClick={simulateBatchOperations}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 font-medium"
              >
                Prepare Batch Operations
              </button>
            </div>
          </div>
        )
      
      default:
        return <div className="text-center py-8 text-gray-500">Unknown step: {workflowState.currentStep}</div>
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Schema Inspector Workflow Demo</h1>
                <p className="text-sm text-gray-600 mt-1">
                  Demonstration of unified workflow for field mapping, package management, conflict resolution, and batch operations
                </p>
              </div>
              
              <div className="flex items-center space-x-4">
                <button
                  onClick={resetWorkflow}
                  className="text-sm text-red-600 hover:text-red-800 font-medium px-3 py-1 rounded border border-red-300 hover:border-red-400"
                >
                  Reset Workflow
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Workflow Tabs */}
      <WorkflowTabs
        activeTab={workflowState.currentStep}
        onTabChange={handleTabChange}
        completedSteps={workflowState.completedSteps}
        canProceedToStep={canProceedToStep}
      />

      {/* Status Messages */}
      {statusMessage && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className={`
            rounded-md p-4 border
            ${statusMessage.type === 'success' ? 'bg-green-50 border-green-200' : ''}
            ${statusMessage.type === 'error' ? 'bg-red-50 border-red-200' : ''}
            ${statusMessage.type === 'info' ? 'bg-blue-50 border-blue-200' : ''}
          `}>
            <div className="flex">
              <div className="flex-shrink-0">
                <span className={`
                  ${statusMessage.type === 'success' ? 'text-green-400' : ''}
                  ${statusMessage.type === 'error' ? 'text-red-400' : ''}
                  ${statusMessage.type === 'info' ? 'text-blue-400' : ''}
                `}>
                  {statusMessage.type === 'success' ? '✅' : ''}
                  {statusMessage.type === 'error' ? '❌' : ''}
                  {statusMessage.type === 'info' ? 'ℹ️' : ''}
                </span>
              </div>
              <div className="ml-3">
                <p className={`
                  text-sm
                  ${statusMessage.type === 'success' ? 'text-green-800' : ''}
                  ${statusMessage.type === 'error' ? 'text-red-800' : ''}
                  ${statusMessage.type === 'info' ? 'text-blue-800' : ''}
                `}>
                  {statusMessage.message}
                </p>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={dismissMessage}
                  className={`
                    hover:opacity-75
                    ${statusMessage.type === 'success' ? 'text-green-400' : ''}
                    ${statusMessage.type === 'error' ? 'text-red-400' : ''}
                    ${statusMessage.type === 'info' ? 'text-blue-400' : ''}
                  `}
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            {renderCurrentStep()}
          </div>
        </div>
      </div>

      {/* Workflow Summary Footer */}
      <div className="bg-white border-t mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <div className="grid grid-cols-4 gap-4 text-center">
              <div className="text-sm">
                <div className="font-medium text-gray-900">Field Mappings</div>
                <div className="text-gray-600">{Object.keys(workflowState.fieldMappings).length} configured</div>
              </div>
              <div className="text-sm">
                <div className="font-medium text-gray-900">Selected Packages</div>
                <div className="text-gray-600">{workflowState.selectedPackages.length} selected</div>
              </div>
              <div className="text-sm">
                <div className="font-medium text-gray-900">Resolved Conflicts</div>
                <div className="text-gray-600">{workflowState.resolvedConflicts.length} resolved</div>
              </div>
              <div className="text-sm">
                <div className="font-medium text-gray-900">Batch Operations</div>
                <div className="text-gray-600">{workflowState.batchOperations.length} prepared</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WorkflowDemo
