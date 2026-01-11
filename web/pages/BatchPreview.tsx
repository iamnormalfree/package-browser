import React, { useState, useEffect, useMemo } from 'react'

interface BatchOperation {
  id: string
  type: 'insert' | 'update' | 'delete'
  packageId: string
  packageName: string
  bank: string
  propertyType: string
  data: Record<string, unknown>
  validationStatus: 'valid' | 'warning' | 'error'
  validationMessages: string[]
  estimatedTime: number
}

const BatchPreview: React.FC = () => {
  const [operations, setOperations] = useState<BatchOperation[]>([])
  const [selectedOperations, setSelectedOperations] = useState<Set<string>>(new Set())
  const [filterStatus, setFilterStatus] = useState<'all' | 'valid' | 'warning' | 'error'>('all')
  const [isExecuting, setIsExecuting] = useState(false)
  const [executionProgress, setExecutionProgress] = useState(0)

  useEffect(() => {
    loadBatchOperations()
  }, [])

  const loadBatchOperations = async () => {
    const mockOperations: BatchOperation[] = [
      {
        id: 'op-1',
        type: 'insert',
        packageId: 'pkg-1',
        packageName: 'DBS Fixed Rate Package',
        bank: 'DBS',
        propertyType: 'HDB',
        data: { packageName: 'DBS Fixed Rate Package', bank: 'DBS', minLoanAmount: 500000 },
        validationStatus: 'valid',
        validationMessages: [],
        estimatedTime: 2
      },
      {
        id: 'op-2',
        type: 'update',
        packageId: 'pkg-2',
        packageName: 'OCBC Floating Rate Package',
        bank: 'OCBC',
        propertyType: 'Private',
        data: { packageName: 'OCBC Floating Rate Package', bank: 'OCBC', minLoanAmount: 1500000 },
        validationStatus: 'warning',
        validationMessages: ['Missing remarks field'],
        estimatedTime: 3
      },
      {
        id: 'op-3',
        type: 'insert',
        packageId: 'pkg-3',
        packageName: '',
        bank: 'UOB',
        propertyType: 'HDB',
        data: { packageName: '', bank: 'UOB', minLoanAmount: 50000 },
        validationStatus: 'error',
        validationMessages: ['Package name is required', 'Minimum loan amount too low'],
        estimatedTime: 2
      }
    ]
    
    setOperations(mockOperations)
    setSelectedOperations(new Set(mockOperations.filter(op => op.validationStatus === 'valid').map(op => op.id)))
  }

  const filteredOperations = useMemo(() => {
    return operations.filter(operation => 
      filterStatus === 'all' || operation.validationStatus === filterStatus
    )
  }, [operations, filterStatus])

  const stats = useMemo(() => {
    const total = operations.length
    const valid = operations.filter(op => op.validationStatus === 'valid').length
    const warnings = operations.filter(op => op.validationStatus === 'warning').length
    const errors = operations.filter(op => op.validationStatus === 'error').length
    const estimatedTime = operations.reduce((sum, op) => sum + op.estimatedTime, 0)
    
    return { total, valid, warnings, errors, estimatedTime }
  }, [operations])

  const selectedStats = useMemo(() => {
    const selectedOps = operations.filter(op => selectedOperations.has(op.id))
    const total = selectedOps.length
    const estimatedTime = selectedOps.reduce((sum, op) => sum + op.estimatedTime, 0)
    const errors = selectedOps.filter(op => op.validationStatus === 'error').length
    
    return { total, estimatedTime, errors }
  }, [operations, selectedOperations])

  const toggleOperationSelection = (operationId: string) => {
    setSelectedOperations(prev => {
      const newSet = new Set(prev)
      if (newSet.has(operationId)) {
        newSet.delete(operationId)
      } else {
        newSet.add(operationId)
      }
      return newSet
    })
  }

  const executeBatch = async () => {
    if (selectedOperations.size === 0) return

    setIsExecuting(true)
    setExecutionProgress(0)

    try {
      const selectedOps = operations.filter(op => selectedOperations.has(op.id))
      const totalTime = selectedOps.reduce((sum, op) => sum + op.estimatedTime, 0)
      let currentTime = 0

      for (const operation of selectedOps) {
        await new Promise(resolve => setTimeout(resolve, operation.estimatedTime * 100))
        currentTime += operation.estimatedTime
        setExecutionProgress((currentTime / totalTime) * 100)
      }

      setOperations(prev => prev.filter(op => !selectedOperations.has(op.id)))
      setSelectedOperations(new Set())
      
    } catch (error) {
      console.error('Failed to execute batch operations:', error)
    } finally {
      setIsExecuting(false)
      setExecutionProgress(0)
    }
  }

  const getStatusColor = (status: BatchOperation['validationStatus']) => {
    switch (status) {
      case 'valid': return 'bg-green-100 text-green-800'
      case 'warning': return 'bg-yellow-100 text-yellow-800'
      case 'error': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getTypeColor = (type: BatchOperation['type']) => {
    switch (type) {
      case 'insert': return 'bg-blue-100 text-blue-800'
      case 'update': return 'bg-yellow-100 text-yellow-800'
      case 'delete': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Batch Preview & Validation</h2>
        <p className="mt-2 text-gray-600">
          Review and validate operations before executing them on Airtable
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-600">Total Operations</div>
          </div>
        </div>
        <div className="card">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{stats.valid}</div>
            <div className="text-sm text-gray-600">Valid</div>
          </div>
        </div>
        <div className="card">
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">{stats.warnings}</div>
            <div className="text-sm text-gray-600">Warnings</div>
          </div>
        </div>
        <div className="card">
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{stats.errors}</div>
            <div className="text-sm text-gray-600">Errors</div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="valid">Valid</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>
          
          {selectedOperations.size > 0 && (
            <div className="text-right">
              <div className="text-sm text-gray-600 mb-2">
                {selectedStats.total} operations selected • Est. {selectedStats.estimatedTime}s
              </div>
              <button
                onClick={executeBatch}
                disabled={isExecuting || selectedStats.errors > 0}
                className="btn-primary"
              >
                {isExecuting ? `Executing... ${Math.round(executionProgress)}%` : 
                 selectedStats.errors > 0 ? 'Fix Errors First' :
                 `Execute ${selectedOperations.size} Operations`}
              </button>
              
              {isExecuting && (
                <div className="mt-2 w-48">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${executionProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Operations List */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Operations ({filteredOperations.length})
        </h3>

        {filteredOperations.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">No operations found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOperations.map((operation) => (
              <div
                key={operation.id}
                className={`border rounded-lg p-4 ${
                  selectedOperations.has(operation.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start space-x-4">
                  <input
                    type="checkbox"
                    checked={selectedOperations.has(operation.id)}
                    onChange={() => toggleOperationSelection(operation.id)}
                    disabled={isExecuting}
                    className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        <h4 className="font-medium text-gray-900">{operation.packageName || 'Unnamed Package'}</h4>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(operation.type)}`}>
                          {operation.type}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(operation.validationStatus)}`}>
                          {operation.validationStatus}
                        </span>
                      </div>
                      <span className="text-sm text-gray-500">{operation.estimatedTime}s</span>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">{operation.bank} • {operation.propertyType}</p>
                    
                    {operation.validationMessages.length > 0 && (
                      <div className="mb-3">
                        <ul className="text-sm space-y-1">
                          {operation.validationMessages.map((message, index) => (
                            <li key={index} className={`flex items-start ${
                              operation.validationStatus === 'error' ? 'text-red-600' : 'text-yellow-600'
                            }`}>
                              <span className="mr-2">•</span>
                              {message}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default BatchPreview
