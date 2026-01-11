import React, { useState, useEffect } from 'react'
import { useWorkflowState } from '../hooks/useWorkflowState'
import FieldMapping from './FieldMapping'
import PackageManager from './PackageManager'
import ConflictResolution from './ConflictResolution'
import BatchPreview from './BatchPreview'

interface WorkflowStep {
  id: string
  title: string
  description: string
  component: React.ComponentType<any>
  icon: string
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    id: 'field-mapping',
    title: 'Field Mapping',
    description: 'Map code fields to Airtable fields',
    component: FieldMapping,
    icon: '🔗'
  },
  {
    id: 'package-manager',
    title: 'Package Manager',
    description: 'Select packages to sync',
    component: PackageManager,
    icon: '📦'
  },
  {
    id: 'conflict-resolution',
    title: 'Conflict Resolution',
    description: 'Resolve data conflicts',
    component: ConflictResolution,
    icon: '⚠️'
  },
  {
    id: 'batch-preview',
    title: 'Batch Preview',
    description: 'Preview and execute batch operations',
    component: BatchPreview,
    icon: '🚀'
  }
]

const UnifiedWorkflow: React.FC = () => {
  const {
    state,
    navigateToStep,
    getStepStatus,
    clearError,
    clearSuccess,
    resetWorkflow
  } = useWorkflowState()

  const [currentStepIndex, setCurrentStepIndex] = useState(0)

  // Sync current step with workflow state
  useEffect(() => {
    const stepIndex = WORKFLOW_STEPS.findIndex(step => step.id === state.currentStep)
    if (stepIndex !== -1) {
      setCurrentStepIndex(stepIndex)
    }
  }, [state.currentStep])

  const handleStepClick = (stepId: string, index: number) => {
    navigateToStep(stepId as any)
    setCurrentStepIndex(index)
  }

  const handleNextStep = () => {
    if (currentStepIndex < WORKFLOW_STEPS.length - 1) {
      const nextStep = WORKFLOW_STEPS[currentStepIndex + 1]
      handleStepClick(nextStep.id, currentStepIndex + 1)
    }
  }

  const handlePreviousStep = () => {
    if (currentStepIndex > 0) {
      const prevStep = WORKFLOW_STEPS[currentStepIndex - 1]
      handleStepClick(prevStep.id, currentStepIndex - 1)
    }
  }

  const getCurrentComponent = () => {
    const currentStep = WORKFLOW_STEPS[currentStepIndex]
    const Component = currentStep.component
    return <Component />
  }

  const getStepStatusColor = (stepId: string) => {
    const status = getStepStatus(stepId as any)
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-300'
      case 'active':
        return 'bg-blue-100 text-blue-800 border-blue-300'
      case 'available':
        return 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200'
      case 'locked':
        return 'bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300'
    }
  }

  const getProgressPercentage = () => {
    const completedSteps = state.completedSteps.size
    return Math.round((completedSteps / WORKFLOW_STEPS.length) * 100)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Progress */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Schema Inspector Workflow</h1>
                <p className="text-sm text-gray-600 mt-1">
                  Step {currentStepIndex + 1} of {WORKFLOW_STEPS.length}: {WORKFLOW_STEPS[currentStepIndex].title}
                </p>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="text-sm text-gray-600">
                  Progress: {getProgressPercentage()}%
                </div>
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${getProgressPercentage()}%` }}
                  />
                </div>
                <button
                  onClick={resetWorkflow}
                  className="text-sm text-red-600 hover:text-red-800 font-medium"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step Navigation */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 py-3">
            {WORKFLOW_STEPS.map((step, index) => {
              const status = getStepStatus(step.id as any)
              const isClickable = status !== 'locked'
              
              return (
                <button
                  key={step.id}
                  onClick={() => isClickable && handleStepClick(step.id, index)}
                  disabled={!isClickable}
                  className={`
                    flex items-center px-4 py-2 rounded-lg border text-sm font-medium transition-colors
                    ${getStepStatusColor(step.id)}
                    ${isClickable ? 'cursor-pointer' : 'cursor-not-allowed'}
                  `}
                >
                  <span className="mr-2">{step.icon}</span>
                  <div className="text-left">
                    <div className="font-medium">{step.title}</div>
                    <div className="text-xs opacity-75">{step.description}</div>
                  </div>
                  {state.completedSteps.has(step.id) && (
                    <span className="ml-2 text-green-600">✓</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Status Messages */}
      {(state.lastError || state.lastSuccess) && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {state.lastError && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <span className="text-red-400">❌</span>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-800">{state.lastError}</p>
                </div>
                <div className="ml-auto pl-3">
                  <button
                    onClick={clearError}
                    className="text-red-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {state.lastSuccess && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4 mb-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <span className="text-green-400">✅</span>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-green-800">{state.lastSuccess}</p>
                </div>
                <div className="ml-auto pl-3">
                  <button
                    onClick={clearSuccess}
                    className="text-green-400 hover:text-green-600"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            {getCurrentComponent()}
          </div>
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="bg-white border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <button
              onClick={handlePreviousStep}
              disabled={currentStepIndex === 0}
              className={`
                px-4 py-2 rounded-md text-sm font-medium
                ${currentStepIndex === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }
              `}
            >
              ← Previous
            </button>

            <div className="text-sm text-gray-600">
              {state.isProcessing && (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                  Processing...
                </div>
              )}
            </div>

            <button
              onClick={handleNextStep}
              disabled={currentStepIndex === WORKFLOW_STEPS.length - 1}
              className={`
                px-4 py-2 rounded-md text-sm font-medium
                ${currentStepIndex === WORKFLOW_STEPS.length - 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
                }
              `}
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UnifiedWorkflow
