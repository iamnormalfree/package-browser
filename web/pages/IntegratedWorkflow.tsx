import React, { useState, useEffect } from 'react'
import WorkflowTabs from '../components/WorkflowTabs'
import FieldMapping from './FieldMapping'
import PackageManager from './PackageManager'
import ConflictResolution from './ConflictResolution'
import BatchPreview from './BatchPreview'

interface WorkflowState {
  fieldMappings: Record<string, string>
  selectedPackages: string[]
  resolvedConflicts: string[]
  batchOperations: any[]
  currentStep: string
  completedSteps: Set<string>
}

const IntegratedWorkflow: React.FC = () => {
  const [workflowState, setWorkflowState] = useState<WorkflowState>(() => {
    // Load from localStorage if available
    try {
      const saved = localStorage.getItem('integrated-workflow-state')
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
      localStorage.setItem('integrated-workflow-state', JSON.stringify(toSave))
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

  const updateFieldMappings = (mappings: Record<string, string>) => {
    setWorkflowState(prev => ({
      ...prev,
      fieldMappings: mappings
    }))
    setStatusMessage({
      type: 'success',
      message: `Field mappings updated: ${Object.keys(mappings).length} mappings configured`
    })
  }

  const updateSelectedPackages = (packageIds: string[]) => {
    setWorkflowState(prev => ({
      ...prev,
      selectedPackages: packageIds
    }))
    setStatusMessage({
      type: 'success',
      message: `Package selection updated: ${packageIds.length} packages selected`
    })
  }

  const updateResolvedConflicts = (conflictIds: string[]) => {
    setWorkflowState(prev => ({
      ...prev,
      resolvedConflicts: conflictIds
    }))
    setStatusMessage({
      type: 'success',
      message: `Conflicts resolved: ${conflictIds.length} conflicts handled`
    })
  }

  const updateBatchOperations = (operations: any[]) => {
    setWorkflowState(prev => ({
      ...prev,
      batchOperations: operations
    }))
    setStatusMessage({
      type: 'success',
      message: `Batch operations prepared: ${operations.length} operations ready`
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
    const commonProps = {
      workflowState,
      onFieldMappingsChange: updateFieldMappings,
      onSelectedPackagesChange: updateSelectedPackages,
      onResolvedConflictsChange: updateResolvedConflicts,
      onBatchOperationsChange: updateBatchOperations
    }

    switch (workflowState.currentStep) {
      case 'field-mapping':
        return <FieldMapping {...commonProps} />
      
      case 'package-manager':
        return <PackageManager {...commonProps} />
      
      case 'conflict-resolution':
        return <ConflictResolution {...commonProps} />
      
      case 'batch-preview':
        return <BatchPreview {...commonProps} />
      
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
                <h1 className="text-2xl font-bold text-gray-900">Schema Inspector Workflow</h1>
                <p className="text-sm text-gray-600 mt-1">
                  Unified workflow for field mapping, package management, conflict resolution, and batch operations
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

export default IntegratedWorkflow
