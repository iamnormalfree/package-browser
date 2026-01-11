import { useState, useEffect, useCallback } from 'react'

// Shared interfaces for workflow state
export interface WorkflowPackage {
  id: string
  bank: string
  packageName: string
  propertyType: string
  minLoanAmount: number
  year1InterestType?: string
  year2InterestType?: string
  year3InterestType?: string
  thereafterInterestType?: string
  lockInPeriod?: number
  remarks?: string
  status: 'pending' | 'synced' | 'conflict' | 'error'
  createdAt: string
  sessionId: string
  // Mapped Airtable data
  mappedData?: Record<string, unknown>
}

export interface WorkflowConflict {
  id: string
  type: 'insert' | 'update' | 'delete'
  packageId: string
  packageName: string
  bank: string
  conflictReason: string
  localData: Record<string, unknown>
  remoteData?: Record<string, unknown>
  status: 'pending' | 'resolved' | 'skipped'
  resolution?: 'use_local' | 'use_remote' | 'merge' | 'skip'
  resolutionData?: Record<string, unknown>
}

export interface WorkflowBatchOperation {
  id: string
  type: 'insert' | 'update' | 'delete'
  packageId: string
  packageName: string
  data: Record<string, unknown>
  validationStatus: 'valid' | 'warning' | 'error'
  validationMessages: string[]
  estimatedTime: number
}

export interface WorkflowState {
  // Field mappings (configured once)
  fieldMappings: Record<string, string>
  
  // Package data flow
  allPackages: WorkflowPackage[]
  selectedPackages: string[]
  
  // Conflict resolution
  conflicts: WorkflowConflict[]
  resolvedConflicts: Record<string, Record<string, unknown>>
  
  // Batch operations
  batchOperations: WorkflowBatchOperation[]
  
  // Workflow progress
  currentStep: 'field-mapping' | 'package-manager' | 'conflict-resolution' | 'batch-preview'
  completedSteps: Set<string>
  
  // Status tracking
  isProcessing: boolean
  lastError: string | null
  lastSuccess: string | null
}

const STORAGE_KEY = 'schema-inspector-workflow-state'

export const useWorkflowState = () => {
  const [state, setState] = useState<WorkflowState>(() => {
    // Load from localStorage on initialization
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return {
          ...parsed,
          completedSteps: new Set(parsed.completedSteps || []),
          isProcessing: false, // Reset processing state on load
          lastError: null
        }
      }
    } catch (error) {
      console.warn('Failed to load workflow state from localStorage:', error)
    }
    
    return {
      fieldMappings: {},
      allPackages: [],
      selectedPackages: [],
      conflicts: [],
      resolvedConflicts: {},
      batchOperations: [],
      currentStep: 'field-mapping' as const,
      completedSteps: new Set<string>(),
      isProcessing: false,
      lastError: null,
      lastSuccess: null
    }
  })

  // Save to localStorage whenever state changes
  useEffect(() => {
    try {
      const toSave = {
        ...state,
        completedSteps: Array.from(state.completedSteps)
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
    } catch (error) {
      console.warn('Failed to save workflow state to localStorage:', error)
    }
  }, [state])

  const updateState = useCallback((updates: Partial<WorkflowState> | ((prev: WorkflowState) => Partial<WorkflowState>)) => {
    if (typeof updates === 'function') {
      setState(prev => ({ ...prev, ...updates(prev) }))
    } else {
      setState(prev => ({ ...prev, ...updates }))
    }
  }, [])

  const setFieldMappings = useCallback((mappings: Record<string, string>) => {
    updateState({ 
      fieldMappings: mappings,
      lastSuccess: 'Field mappings updated successfully'
    })
  }, [updateState])

  const setSelectedPackages = useCallback((packageIds: string[]) => {
    updateState({ 
      selectedPackages: packageIds,
      lastSuccess: `${packageIds.length} packages selected`
    })
  }, [updateState])

  const addPackages = useCallback((packages: WorkflowPackage[]) => {
    updateState((prev: WorkflowState) => ({
      allPackages: [...prev.allPackages, ...packages],
      lastSuccess: `${packages.length} packages added`
    }))
  }, [updateState])

  const setConflicts = useCallback((conflicts: WorkflowConflict[]) => {
    updateState({ 
      conflicts,
      lastSuccess: conflicts.length > 0 ? `${conflicts.length} conflicts detected` : 'No conflicts found'
    })
  }, [updateState])

  const resolveConflict = useCallback((conflictId: string, resolution: Record<string, unknown>) => {
    updateState((prev: WorkflowState) => ({
      resolvedConflicts: {
        ...prev.resolvedConflicts,
        [conflictId]: resolution
      },
      conflicts: prev.conflicts.map(c => 
        c.id === conflictId 
          ? { ...c, status: 'resolved' as const, resolutionData: resolution }
          : c
      ),
      lastSuccess: 'Conflict resolved'
    }))
  }, [updateState])

  const setBatchOperations = useCallback((operations: WorkflowBatchOperation[]) => {
    updateState({ 
      batchOperations: operations,
      lastSuccess: `${operations.length} operations prepared for batch execution`
    })
  }, [updateState])

  const canProceedToStep = useCallback((step: WorkflowState['currentStep']): boolean => {
    switch (step) {
      case 'field-mapping':
        return true // Always accessible
      
      case 'package-manager':
        return Object.keys(state.fieldMappings).length > 0
      
      case 'conflict-resolution':
        return state.selectedPackages.length > 0
      
      case 'batch-preview':
        return state.conflicts.length === 0 || 
               state.conflicts.every(c => c.status === 'resolved' || c.status === 'skipped')
      
      default:
        return false
    }
  }, [state.fieldMappings, state.selectedPackages, state.conflicts])

  const navigateToStep = useCallback((step: WorkflowState['currentStep']) => {
    const canProceed = canProceedToStep(step)
    if (canProceed) {
      updateState({ 
        currentStep: step,
        lastError: null
      })
    } else {
      updateState({ 
        lastError: `Cannot proceed to ${step}. Complete previous steps first.`
      })
    }
  }, [updateState, canProceedToStep])

  const getStepStatus = useCallback((step: WorkflowState['currentStep']) => {
    if (state.completedSteps.has(step)) return 'completed'
    if (state.currentStep === step) return 'active'
    if (canProceedToStep(step)) return 'available'
    return 'locked'
  }, [state.completedSteps, state.currentStep, canProceedToStep])

  const clearError = useCallback(() => {
    updateState({ lastError: null })
  }, [updateState])

  const clearSuccess = useCallback(() => {
    updateState({ lastSuccess: null })
  }, [updateState])

  const resetWorkflow = useCallback(() => {
    setState({
      fieldMappings: {},
      allPackages: [],
      selectedPackages: [],
      conflicts: [],
      resolvedConflicts: {},
      batchOperations: [],
      currentStep: 'field-mapping',
      completedSteps: new Set(),
      isProcessing: false,
      lastError: null,
      lastSuccess: null
    })
  }, [])

  // Auto-update completed steps based on state
  useEffect(() => {
    const newCompletedSteps = new Set(state.completedSteps)
    
    if (Object.keys(state.fieldMappings).length > 0) {
      newCompletedSteps.add('field-mapping')
    }
    
    if (state.selectedPackages.length > 0) {
      newCompletedSteps.add('package-manager')
    }
    
    if (state.conflicts.length > 0 && state.conflicts.every(c => c.status !== 'pending')) {
      newCompletedSteps.add('conflict-resolution')
    }
    
    if (state.batchOperations.length > 0) {
      newCompletedSteps.add('batch-preview')
    }
    
    if (newCompletedSteps.size !== state.completedSteps.size) {
      updateState({ completedSteps: newCompletedSteps })
    }
  }, [state.fieldMappings, state.selectedPackages, state.conflicts, state.batchOperations, state.completedSteps, updateState])

  return {
    state,
    updateState,
    setFieldMappings,
    setSelectedPackages,
    addPackages,
    setConflicts,
    resolveConflict,
    setBatchOperations,
    navigateToStep,
    canProceedToStep,
    getStepStatus,
    clearError,
    clearSuccess,
    resetWorkflow
  }
}
