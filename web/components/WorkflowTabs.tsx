import React, { useState, useEffect } from 'react'

interface WorkflowTabsProps {
  activeTab: string
  onTabChange: (tab: string) => void
  completedSteps: Set<string>
  canProceedToStep: (step: string) => boolean
}

const WORKFLOW_STEPS = [
  {
    id: 'field-mapping',
    title: 'Field Mapping',
    description: 'Map code fields to Airtable fields',
    icon: '🔗'
  },
  {
    id: 'package-manager',
    title: 'Package Manager',
    description: 'Select packages to sync',
    icon: '📦'
  },
  {
    id: 'conflict-resolution',
    title: 'Conflict Resolution',
    description: 'Resolve data conflicts',
    icon: '⚠️'
  },
  {
    id: 'batch-preview',
    title: 'Batch Preview',
    description: 'Preview and execute batch operations',
    icon: '🚀'
  }
]

const WorkflowTabs: React.FC<WorkflowTabsProps> = ({
  activeTab,
  onTabChange,
  completedSteps,
  canProceedToStep
}) => {
  const getStepStatus = (stepId: string) => {
    if (completedSteps.has(stepId)) return 'completed'
    if (activeTab === stepId) return 'active'
    if (canProceedToStep(stepId)) return 'available'
    return 'locked'
  }

  const getStepStatusColor = (stepId: string) => {
    const status = getStepStatus(stepId)
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-300'
      case 'active':
        return 'bg-blue-100 text-blue-800 border-blue-300'
      case 'available':
        return 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200 cursor-pointer'
      case 'locked':
        return 'bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300'
    }
  }

  const getProgressPercentage = () => {
    return Math.round((completedSteps.size / WORKFLOW_STEPS.length) * 100)
  }

  const handleTabClick = (stepId: string) => {
    if (canProceedToStep(stepId)) {
      onTabChange(stepId)
    }
  }

  return (
    <div className="bg-white border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Progress Bar */}
        <div className="py-3 border-b">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Workflow Progress: {completedSteps.size} of {WORKFLOW_STEPS.length} steps completed
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-sm text-gray-600">{getProgressPercentage()}%</div>
              <div className="w-32 bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${getProgressPercentage()}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Step Tabs */}
        <div className="flex space-x-1 py-3 overflow-x-auto">
          {WORKFLOW_STEPS.map((step, index) => {
            const status = getStepStatus(step.id)
            const isClickable = status !== 'locked'
            
            return (
              <button
                key={step.id}
                onClick={() => handleTabClick(step.id)}
                disabled={!isClickable}
                className={`
                  flex items-center px-4 py-3 rounded-lg border text-sm font-medium transition-colors min-w-max
                  ${getStepStatusColor(step.id)}
                `}
              >
                <span className="mr-2 text-lg">{step.icon}</span>
                <div className="text-left">
                  <div className="font-medium">{step.title}</div>
                  <div className="text-xs opacity-75 mt-1">{step.description}</div>
                </div>
                {completedSteps.has(step.id) && (
                  <span className="ml-2 text-green-600 font-bold">✓</span>
                )}
                {status === 'locked' && (
                  <span className="ml-2 text-gray-400">🔒</span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default WorkflowTabs
