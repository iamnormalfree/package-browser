import React, { useState, useEffect, createContext, useContext } from 'react'
import PackageManager from './PackageManager'
import ConflictResolution from './ConflictResolution'
import BatchPreview from './BatchPreview'
import FieldMapping from './FieldMapping'

// Shared workflow state interface
interface WorkflowState {
  // Field mappings (configured once)
  fieldMappings: Record<string, string>
  
  // Package data flow
  selectedPackages: string[]
  packageData: any[]
  
  // Conflict resolution
  conflicts: any[]
  resolvedConflicts: Record<string, any>
  
  // Batch operations
  batchOperations: any[]
  validationResults: any[]
  
  // Workflow progress
  currentStep: 'field-mapping' | 'package-manager' | 'conflict-resolution' | 'batch-preview'
  completedSteps: Set<string>
  
  // Status tracking
  isProcessing: boolean
  lastError: string | null
}

// Workflow context for sharing state between components
const WorkflowContext = createContext<{
  state: WorkflowState
  updateState: (updates: Partial<WorkflowState>) => void
  navigateToStep: (step: WorkflowState['currentStep']) => void
  canProceedToStep: (step: WorkflowState['currentStep']) => boolean
} | null>(null)

export const useWorkflow = () => {
  const context = useContext(WorkflowContext)
  if (!context) {
    throw new Error('useWorkflow must be used within WorkflowOrchestrator')
  }
  return context
}

interface WorkflowOrchestratorProps {
  initialStep?: WorkflowState['currentStep']
}

const WorkflowOrchestrator: React.FC<WorkflowOrchestratorProps> = ({ 
  initialStep = 'field-mapping' 
}) => {
  const [state, setState] = useState<WorkflowState>({
    fieldMappings: {},
    selectedPackages: [],
    packageData: [],
    conflicts: [],
    resolvedConflicts: {},
    batchOperations: [],
    validationResults: [],
    currentStep: initialStep,
    completedSteps: new Set(),
    isProcessing: false,
    lastError: null
  })

  const updateState = (updates: Partial<WorkflowState>) => {
    setState(prev => ({ ...prev, ...updates }))
  }

  const navigateToStep = (step: WorkflowState['currentStep']) => {
    if (canProceedToStep(step)) {
      updateState({ currentStep: step })
    }
  }

  const canProceedToStep = (step: WorkflowState['currentStep']): boolean => {
    switch (step) {
      case 'field-mapping':
        return true // Always accessible
      
      case 'package-manager':
        return Object.keys(state.fieldMappings).length > 0 // Need field mappings
      
      case 'conflict-resolution':
        return state.selectedPackages.length > 0 // Need selected packages
      
      case 'batch-preview':
        return state.conflicts.length === 0 || 
               Object.keys(state.resolvedConflicts).length === state.conflicts.length // Need resolved conflicts
      
      default:
        return false
    }
  }

  // Auto-mark steps as completed based on state
  useEffect(() => {
    const newCompletedSteps = new Set(state.completedSteps)
    
    if (Object.keys(state.fieldMappings).length > 0) {
      newCompletedSteps.add('field-mapping')
    }
    
    if (state.selectedPackages.length > 0) {
      newCompletedSteps.add('package-manager')
    }
    
    if (state.conflicts.length > 0 && Object.keys(state.resolvedConflicts).length === state.conflicts.length) {
      newCompletedSteps.add('conflict-resolution')
    }
    
    if (state.batchOperations.length > 0) {
      newCompletedSteps.add('batch-preview')
    }
    
    if (newCompletedSteps.size !== state.completedSteps.size) {
      updateState({ completedSteps: newCompletedSteps })
    }
  }, [state.fieldMappings, state.selectedPackages, state.conflicts, state.resolvedConflicts, state.batchOperations])

  const getStepStatus = (step: WorkflowState['currentStep']) => {
    if (state.completedSteps.has(step)) return 'completed'
    if (state.currentStep === step) return 'active'
    if (canProceedToStep(step)) return 'available'
    return 'locked'
  }

  const getStepIcon = (step: WorkflowState['currentStep']) => {
    const status = getStepStatus(step)
    switch (status) {
      case 'completed': return '✅'
      case 'active': return '🔄'
      case 'available': return '⭕'
      case 'locked': return '🔒'
    }
  }

  const stepConfig = {
    'field-mapping': {
      title: 'Field Mapping',
      description: 'Configure how code fields map to Airtable fields',
      component: FieldMapping
    },
    'package-manager': {
      title: 'Package Manager',
      description: 'Select and manage packages for processing',
      component: PackageManager
    },
    'conflict-resolution': {
      title: 'Conflict Resolution',
      description: 'Resolve conflicts between local and remote data',
      component: ConflictResolution
    },
    'batch-preview': {
      title: 'Batch Preview',
      description: 'Preview and execute batch operations',
      component: BatchPreview
    }
  }

  const contextValue = {
    state,
    updateState,
    navigateToStep,
    canProceedToStep
  }

  const CurrentComponent = stepConfig[state.currentStep].component

  return (
    <WorkflowContext.Provider value={contextValue}>
      <div className="min-h-screen bg-gray-50">
        {/* Workflow Progress Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="py-4">
              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                Schema Inspector Workflow
              </h1>
              
              {/* Progress Steps */}
              <div className="flex items-center space-x-4 overflow-x-auto pb-2">
                {Object.entries(stepConfig).map(([stepKey, config], index) => {
                  const step = stepKey as WorkflowState['currentStep']
                  const status = getStepStatus(step)
                  const isClickable = canProceedToStep(step)
                  
                  return (
                    <div key={step} className="flex items-center flex-shrink-0">
                      <button
                        onClick={() => isClickable && navigateToStep(step)}
                        disabled={!isClickable}
                        className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          status === 'active' 
                            ? 'bg-blue-100 text-blue-800 border-2 border-blue-300' 
                            : status === 'completed'
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : status === 'available'
                            ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        <span className="mr-2 text-lg">{getStepIcon(step)}</span>
                        <div className="text-left">
                          <div className="font-medium">{config.title}</div>
                          <div className="text-xs opacity-75">{config.description}</div>
                        </div>
                      </button>
                      
                      {index < Object.keys(stepConfig).length - 1 && (
                        <div className="mx-2 text-gray-300">→</div>
                      )}
                    </div>
                  )
                })}
              </div>
              
              {/* Current Step Info */}
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-blue-900">
                      {getStepIcon(state.currentStep)} {stepConfig[state.currentStep].title}
                    </h3>
                    <p className="text-sm text-blue-700">
                      {stepConfig[state.currentStep].description}
                    </p>
                  </div>
                  
                  {/* Quick Stats */}
                  <div className="flex items-center space-x-4 text-sm text-blue-700">
                    <div>
                      <span className="font-medium">{Object.keys(state.fieldMappings).length}</span> mappings
                    </div>
                    <div>
                      <span className="font-medium">{state.selectedPackages.length}</span> packages
                    </div>
                    <div>
                      <span className="font-medium">{state.conflicts.length}</span> conflicts
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Current Step Component */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <CurrentComponent />
        </div>

        {/* Workflow Actions Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                {state.isProcessing && (
                  <div className="flex items-center text-blue-600">
                    <div className="loading-spinner w-4 h-4 mr-2"></div>
                    Processing...
                  </div>
                )}
                
                {state.lastError && (
                  <div className="text-red-600 text-sm">
                    ❌ {state.lastError}
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-3">
                {/* Previous Step */}
                {state.currentStep !== 'field-mapping' && (
                  <button
                    onClick={() => {
                      const steps = Object.keys(stepConfig) as WorkflowState['currentStep'][]
                      const currentIndex = steps.indexOf(state.currentStep)
                      if (currentIndex > 0) {
                        navigateToStep(steps[currentIndex - 1])
                      }
                    }}
                    className="btn-secondary"
                  >
                    ← Previous
                  </button>
                )}
                
                {/* Next Step */}
                {state.currentStep !== 'batch-preview' && (
                  <button
                    onClick={() => {
                      const steps = Object.keys(stepConfig) as WorkflowState['currentStep'][]
                      const currentIndex = steps.indexOf(state.currentStep)
                      if (currentIndex < steps.length - 1) {
                        const nextStep = steps[currentIndex + 1]
                        if (canProceedToStep(nextStep)) {
                          navigateToStep(nextStep)
                        }
                      }
                    }}
                    disabled={(() => {
                      const steps = Object.keys(stepConfig) as WorkflowState['currentStep'][]
                      const currentIndex = steps.indexOf(state.currentStep)
                      if (currentIndex >= steps.length - 1) return true
                      const nextStep = steps[currentIndex + 1]
                      return !canProceedToStep(nextStep)
                    })()}
                    className="btn-primary"
                  >
                    Next →
                  </button>
                )}
                
                {/* Execute (only on batch preview) */}
                {state.currentStep === 'batch-preview' && (
                  <button
                    onClick={() => {
                      // TODO: Implement batch execution
                      updateState({ isProcessing: true })
                    }}
                    disabled={state.isProcessing || state.batchOperations.length === 0}
                    className="btn-success"
                  >
                    {state.isProcessing ? 'Executing...' : '🚀 Execute Batch'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </WorkflowContext.Provider>
  )
}

export default WorkflowOrchestrator
