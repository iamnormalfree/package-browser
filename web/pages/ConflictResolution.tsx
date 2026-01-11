import React, { useState, useEffect, useMemo } from 'react'

interface ConflictItem {
  id: string
  type: 'insert' | 'update' | 'delete'
  packageId: string
  packageName: string
  bank: string
  propertyType: string
  conflictReason: string
  localData: any
  remoteData?: any
  timestamp: string
  status: 'pending' | 'resolved' | 'skipped'
  resolution?: 'use_local' | 'use_remote' | 'merge' | 'skip'
}

interface ConflictResolutionStats {
  total: number
  pending: number
  resolved: number
  skipped: number
  byType: {
    insert: number
    update: number
    delete: number
  }
}

const ConflictResolution: React.FC = () => {
  const [conflicts, setConflicts] = useState<ConflictItem[]>([])
  const [selectedConflicts, setSelectedConflicts] = useState<Set<string>>(new Set())
  const [filterType, setFilterType] = useState<'all' | 'insert' | 'update' | 'delete'>('all')
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'resolved' | 'skipped'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedConflict, setSelectedConflict] = useState<ConflictItem | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [bulkResolution, setBulkResolution] = useState<'use_local' | 'use_remote' | 'skip' | null>(null)

  // Load conflicts on component mount
  useEffect(() => {
    loadConflicts()
  }, [])

  const loadConflicts = async () => {
    setLoading(true)
    try {
      // Simulate API call to load conflicts
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const mockConflicts: ConflictItem[] = [
        {
          id: 'conflict-1',
          type: 'update',
          packageId: 'pkg-1',
          packageName: 'DBS Fixed Rate Package',
          bank: 'DBS',
          propertyType: 'HDB',
          conflictReason: 'Interest rate mismatch: Local 2.5% vs Remote 2.3%',
          localData: {
            year1InterestType: '2.5% Fixed',
            minLoanAmount: 500000,
            lockInPeriod: 2,
            lastModified: '2024-01-15T10:30:00Z'
          },
          remoteData: {
            year1InterestType: '2.3% Fixed',
            minLoanAmount: 500000,
            lockInPeriod: 2,
            lastModified: '2024-01-14T15:20:00Z'
          },
          timestamp: '2024-01-15T10:35:00Z',
          status: 'pending'
        },
        {
          id: 'conflict-2',
          type: 'insert',
          packageId: 'pkg-2',
          packageName: 'OCBC Floating Rate Package',
          bank: 'OCBC',
          propertyType: 'Private',
          conflictReason: 'Duplicate package found with similar criteria',
          localData: {
            year1InterestType: '3M SORA + 0.5%',
            minLoanAmount: 1000000,
            lockInPeriod: 3,
            lastModified: '2024-01-15T11:00:00Z'
          },
          remoteData: {
            year1InterestType: '3M SORA + 0.6%',
            minLoanAmount: 1000000,
            lockInPeriod: 3,
            lastModified: '2024-01-14T16:45:00Z'
          },
          timestamp: '2024-01-15T11:05:00Z',
          status: 'pending'
        },
        {
          id: 'conflict-3',
          type: 'delete',
          packageId: 'pkg-3',
          packageName: 'UOB Promotional Package',
          bank: 'UOB',
          propertyType: 'HDB',
          conflictReason: 'Package was modified remotely after local deletion',
          localData: null,
          remoteData: {
            year1InterestType: '1.8% Fixed',
            minLoanAmount: 300000,
            lockInPeriod: 1,
            lastModified: '2024-01-15T09:15:00Z'
          },
          timestamp: '2024-01-15T12:00:00Z',
          status: 'pending'
        },
        {
          id: 'conflict-4',
          type: 'update',
          packageId: 'pkg-4',
          packageName: 'HSBC Variable Rate Package',
          bank: 'HSBC',
          propertyType: 'Private',
          conflictReason: 'Lock-in period mismatch: Local 2 years vs Remote 3 years',
          localData: {
            year1InterestType: '3M SORA + 0.8%',
            minLoanAmount: 800000,
            lockInPeriod: 2,
            lastModified: '2024-01-15T13:20:00Z'
          },
          remoteData: {
            year1InterestType: '3M SORA + 0.8%',
            minLoanAmount: 800000,
            lockInPeriod: 3,
            lastModified: '2024-01-15T12:50:00Z'
          },
          timestamp: '2024-01-15T13:25:00Z',
          status: 'resolved',
          resolution: 'use_local'
        }
      ]
      
      setConflicts(mockConflicts)
    } catch (error) {
      console.error('Failed to load conflicts:', error)
    } finally {
      setLoading(false)
    }
  }

  // Filter conflicts based on search, type, and status
  const filteredConflicts = useMemo(() => {
    return conflicts.filter(conflict => {
      const matchesSearch = searchQuery === '' ||
        conflict.packageName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conflict.bank.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conflict.conflictReason.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesType = filterType === 'all' || conflict.type === filterType
      const matchesStatus = filterStatus === 'all' || conflict.status === filterStatus
      
      return matchesSearch && matchesType && matchesStatus
    })
  }, [conflicts, searchQuery, filterType, filterStatus])

  // Calculate statistics
  const stats: ConflictResolutionStats = useMemo(() => {
    const total = conflicts.length
    const pending = conflicts.filter(c => c.status === 'pending').length
    const resolved = conflicts.filter(c => c.status === 'resolved').length
    const skipped = conflicts.filter(c => c.status === 'skipped').length
    
    const byType = {
      insert: conflicts.filter(c => c.type === 'insert').length,
      update: conflicts.filter(c => c.type === 'update').length,
      delete: conflicts.filter(c => c.type === 'delete').length
    }
    
    return { total, pending, resolved, skipped, byType }
  }, [conflicts])

  const resolveConflict = async (conflictId: string, resolution: 'use_local' | 'use_remote' | 'merge' | 'skip') => {
    setConflicts(prev => prev.map(conflict =>
      conflict.id === conflictId
        ? { ...conflict, status: resolution === 'skip' ? 'skipped' : 'resolved', resolution }
        : conflict
    ))
  }

  const resolveBulkConflicts = async () => {
    if (!bulkResolution || selectedConflicts.size === 0) return
    
    setLoading(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      setConflicts(prev => prev.map(conflict =>
        selectedConflicts.has(conflict.id) && conflict.status === 'pending'
          ? { ...conflict, status: bulkResolution === 'skip' ? 'skipped' : 'resolved', resolution: bulkResolution }
          : conflict
      ))
      
      setSelectedConflicts(new Set())
      setBulkResolution(null)
    } catch (error) {
      console.error('Failed to resolve conflicts:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleConflictSelection = (conflictId: string) => {
    setSelectedConflicts(prev => {
      const newSet = new Set(prev)
      if (newSet.has(conflictId)) {
        newSet.delete(conflictId)
      } else {
        newSet.add(conflictId)
      }
      return newSet
    })
  }

  const selectAllVisible = () => {
    const visiblePendingConflicts = filteredConflicts.filter(c => c.status === 'pending')
    setSelectedConflicts(new Set(visiblePendingConflicts.map(c => c.id)))
  }

  const deselectAll = () => {
    setSelectedConflicts(new Set())
  }

  const openConflictDetail = (conflict: ConflictItem) => {
    setSelectedConflict(conflict)
    setIsDetailModalOpen(true)
  }

  const getTypeColor = (type: ConflictItem['type']) => {
    switch (type) {
      case 'insert': return 'bg-blue-100 text-blue-800'
      case 'update': return 'bg-yellow-100 text-yellow-800'
      case 'delete': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusColor = (status: ConflictItem['status']) => {
    switch (status) {
      case 'pending': return 'bg-orange-100 text-orange-800'
      case 'resolved': return 'bg-green-100 text-green-800'
      case 'skipped': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Conflict Resolution</h2>
        <p className="mt-2 text-gray-600">
          Resolve conflicts that occur during package synchronization with Airtable
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">{stats.total}</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Conflicts</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">{stats.pending}</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">{stats.resolved}</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Resolved</p>
              <p className="text-2xl font-bold text-gray-900">{stats.resolved}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-gray-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">{stats.skipped}</span>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Skipped</p>
              <p className="text-2xl font-bold text-gray-900">{stats.skipped}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="card">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Search and Filters */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search Conflicts</label>
              <input
                type="text"
                placeholder="Search by package name, bank, or conflict reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type Filter</label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Types</option>
                  <option value="insert">Insert</option>
                  <option value="update">Update</option>
                  <option value="delete">Delete</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status Filter</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="resolved">Resolved</option>
                  <option value="skipped">Skipped</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bulk Actions */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bulk Actions</label>
              <div className="flex space-x-2">
                <button
                  onClick={selectAllVisible}
                  className="btn-secondary text-sm"
                  disabled={filteredConflicts.filter(c => c.status === 'pending').length === 0}
                >
                  Select All Pending
                </button>
                <button
                  onClick={deselectAll}
                  className="btn-secondary text-sm"
                  disabled={selectedConflicts.size === 0}
                >
                  Deselect All
                </button>
              </div>
            </div>
            
            {selectedConflicts.size > 0 && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bulk Resolution ({selectedConflicts.size} selected)
                  </label>
                  <select
                    value={bulkResolution || ''}
                    onChange={(e) => setBulkResolution(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select resolution...</option>
                    <option value="use_local">Use Local Data</option>
                    <option value="use_remote">Use Remote Data</option>
                    <option value="skip">Skip All</option>
                  </select>
                </div>
                
                <button
                  onClick={resolveBulkConflicts}
                  disabled={!bulkResolution || loading}
                  className="btn-primary w-full"
                >
                  {loading ? 'Resolving...' : `Apply to ${selectedConflicts.size} conflicts`}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Conflicts List */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            Conflicts ({filteredConflicts.length})
          </h3>
          <div className="flex space-x-2 text-sm">
            <span className="flex items-center">
              <span className="w-3 h-3 bg-blue-500 rounded-full mr-2"></span>
              Insert ({stats.byType.insert})
            </span>
            <span className="flex items-center">
              <span className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></span>
              Update ({stats.byType.update})
            </span>
            <span className="flex items-center">
              <span className="w-3 h-3 bg-red-500 rounded-full mr-2"></span>
              Delete ({stats.byType.delete})
            </span>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">Loading conflicts...</p>
          </div>
        ) : filteredConflicts.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">No conflicts found matching your criteria.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredConflicts.map((conflict) => (
              <div
                key={conflict.id}
                className={`border rounded-lg p-4 transition-colors ${
                  selectedConflicts.has(conflict.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start space-x-4">
                  <input
                    type="checkbox"
                    checked={selectedConflicts.has(conflict.id)}
                    onChange={() => toggleConflictSelection(conflict.id)}
                    disabled={conflict.status !== 'pending'}
                    className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        <h4 className="font-medium text-gray-900">{conflict.packageName}</h4>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(conflict.type)}`}>
                          {conflict.type}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(conflict.status)}`}>
                          {conflict.status}
                        </span>
                      </div>
                      <span className="text-sm text-gray-500">{formatTimestamp(conflict.timestamp)}</span>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">{conflict.bank} • {conflict.propertyType}</p>
                    <p className="text-sm text-gray-800 mb-3">{conflict.conflictReason}</p>
                    
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => openConflictDetail(conflict)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        View Details →
                      </button>
                      
                      {conflict.status === 'pending' && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => resolveConflict(conflict.id, 'use_local')}
                            className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                          >
                            Use Local
                          </button>
                          <button
                            onClick={() => resolveConflict(conflict.id, 'use_remote')}
                            className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                          >
                            Use Remote
                          </button>
                          <button
                            onClick={() => resolveConflict(conflict.id, 'skip')}
                            className="text-xs bg-gray-600 text-white px-3 py-1 rounded hover:bg-gray-700"
                          >
                            Skip
                          </button>
                        </div>
                      )}
                      
                      {conflict.status === 'resolved' && conflict.resolution && (
                        <span className="text-xs text-green-600 font-medium">
                          Resolved: {conflict.resolution.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Conflict Detail Modal */}
      {isDetailModalOpen && selectedConflict && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Conflict Details</h3>
                <button
                  onClick={() => setIsDetailModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="px-6 py-4 max-h-[calc(90vh-120px)] overflow-y-auto">
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Package Information</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Package Name:</span>
                      <div className="font-medium">{selectedConflict.packageName}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Bank:</span>
                      <div className="font-medium">{selectedConflict.bank}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Property Type:</span>
                      <div className="font-medium">{selectedConflict.propertyType}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Conflict Type:</span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(selectedConflict.type)}`}>
                        {selectedConflict.type}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Conflict Reason</h4>
                  <p className="text-sm text-gray-800 bg-gray-50 p-3 rounded">{selectedConflict.conflictReason}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Local Data</h4>
                    <div className="bg-blue-50 p-4 rounded border">
                      {selectedConflict.localData ? (
                        <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                          {JSON.stringify(selectedConflict.localData, null, 2)}
                        </pre>
                      ) : (
                        <p className="text-sm text-gray-600 italic">No local data (deleted)</p>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Remote Data</h4>
                    <div className="bg-green-50 p-4 rounded border">
                      {selectedConflict.remoteData ? (
                        <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                          {JSON.stringify(selectedConflict.remoteData, null, 2)}
                        </pre>
                      ) : (
                        <p className="text-sm text-gray-600 italic">No remote data (not found)</p>
                      )}
                    </div>
                  </div>
                </div>
                
                {selectedConflict.status === 'pending' && (
                  <div className="flex justify-center space-x-4 pt-4 border-t">
                    <button
                      onClick={() => {
                        resolveConflict(selectedConflict.id, 'use_local')
                        setIsDetailModalOpen(false)
                      }}
                      className="btn-primary"
                    >
                      Use Local Data
                    </button>
                    <button
                      onClick={() => {
                        resolveConflict(selectedConflict.id, 'use_remote')
                        setIsDetailModalOpen(false)
                      }}
                      className="btn-primary bg-green-600 hover:bg-green-700"
                    >
                      Use Remote Data
                    </button>
                    <button
                      onClick={() => {
                        resolveConflict(selectedConflict.id, 'skip')
                        setIsDetailModalOpen(false)
                      }}
                      className="btn-secondary"
                    >
                      Skip This Conflict
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ConflictResolution
