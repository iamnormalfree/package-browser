import React, { useState, useEffect, useMemo, useCallback } from 'react'

interface Package {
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
}

interface PackageSession {
  id: string
  name: string
  source: string
  packageCount: number
  createdAt: string
  status: 'pending' | 'synced' | 'partial'
}

interface GroupingConfig {
  groupBy: 'none' | 'bank' | 'propertyType' | 'session' | 'status' | 'minLoanAmount'
  sortBy: 'packageName' | 'createdAt' | 'minLoanAmount' | 'bank' | 'count'
  sortOrder: 'asc' | 'desc'
  showAggregations: boolean
}



const PackageManager: React.FC = () => {
  const [packages, setPackages] = useState<Package[]>([])
  const [sessions, setSessions] = useState<PackageSession[]>([])
  const [selectedSession, setSelectedSession] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle')
  const [groupingConfig, setGroupingConfig] = useState<GroupingConfig>({
    groupBy: 'bank',
    sortBy: 'name',
    sortOrder: 'asc',
    showAggregations: true
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<Package['status'] | 'all'>('all')
  const [viewMode, setViewMode] = useState<'grouped' | 'list' | 'cards'>('grouped')
  const [selectedPackages, setSelectedPackages] = useState<Set<string>>(new Set())
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  useEffect(() => {
    loadPackageSessions()
    loadPendingPackages()
  }, [])

  const loadPackageSessions = async () => {
    // TODO: Load from Airtable storage
    const mockSessions: PackageSession[] = [
      {
        id: 'session1',
        name: 'HSBC BUC Promo - July 2025',
        source: 'WhatsApp Extension',
        packageCount: 12,
        createdAt: '2025-08-12T10:00:00Z',
        status: 'pending'
      },
      {
        id: 'session2', 
        name: 'OCBC Rate Sheet - August 2025',
        source: 'WhatsApp Extension',
        packageCount: 34,
        createdAt: '2025-08-11T15:30:00Z',
        status: 'synced'
      },
      {
        id: 'session3',
        name: 'DBS Fixed Packages - August 2025',
        source: 'WhatsApp Extension', 
        packageCount: 8,
        createdAt: '2025-08-10T09:15:00Z',
        status: 'partial'
      }
    ]
    setSessions(mockSessions)
  }

  const loadPendingPackages = async () => {
    // TODO: Load from Airtable storage
    const mockPackages: Package[] = [
      {
        id: 'pkg1',
        bank: 'HSBC',
        packageName: 'BUC Package|Private|1000000|1M SORA',
        propertyType: 'Private',
        minLoanAmount: 1000000,
        year1InterestType: '1M SORA + 0.45%',
        year2InterestType: '1M SORA + 0.45%',
        thereafterInterestType: '1M SORA + 1.00%',
        lockInPeriod: 2,
        remarks: 'BUC Package; Free conversion Anytime; Prepayment Allowed',
        status: 'pending',
        createdAt: '2025-08-12T10:00:00Z',
        sessionId: 'session1'
      },
      {
        id: 'pkg2',
        bank: 'HSBC',
        packageName: 'BUC Package|HDB|1000000|3M SORA',
        propertyType: 'HDB',
        minLoanAmount: 1000000,
        year1InterestType: '3M SORA + 0.45%',
        year2InterestType: '3M SORA + 0.45%',
        thereafterInterestType: '3M SORA + 1.00%',
        lockInPeriod: 2,
        remarks: 'BUC Package; Free conversion Anytime; Prepayment Allowed',
        status: 'conflict',
        createdAt: '2025-08-12T10:00:00Z',
        sessionId: 'session1'
      },
      {
        id: 'pkg3',
        bank: 'DBS',
        packageName: 'Fixed Rate Package|Private|500000',
        propertyType: 'Private',
        minLoanAmount: 500000,
        year1InterestType: '2.08%',
        year2InterestType: '3M SORA + 0.4%',
        thereafterInterestType: '3M SORA + 1%',
        lockInPeriod: 2,
        remarks: 'Fixed rate for first year only',
        status: 'synced',
        createdAt: '2025-08-10T09:15:00Z',
        sessionId: 'session3'
      },
      {
        id: 'pkg4',
        bank: 'OCBC',
        packageName: 'Standard Package|Both|800000|1M SORA',
        propertyType: 'Both',
        minLoanAmount: 800000,
        year1InterestType: '1M SORA + 0.5%',
        year2InterestType: '1M SORA + 0.5%',
        year3InterestType: '1M SORA + 0.75%',
        thereafterInterestType: '1M SORA + 0.75%',
        lockInPeriod: 0,
        remarks: 'No lock-in period',
        status: 'pending',
        createdAt: '2025-08-11T15:30:00Z',
        sessionId: 'session2'
      },
      {
        id: 'pkg5',
        bank: 'UOB',
        packageName: 'Premier Package|Private|2000000|3M SORA',
        propertyType: 'Private',
        minLoanAmount: 2000000,
        year1InterestType: '3M SORA + 0.3%',
        year2InterestType: '3M SORA + 0.35%',
        year3InterestType: '3M SORA + 0.5%',
        thereafterInterestType: '3M SORA + 0.75%',
        lockInPeriod: 3,
        remarks: 'Premier customer package',
        status: 'error',
        createdAt: '2025-08-09T14:20:00Z',
        sessionId: 'session2'
      }
    ]
    setPackages(mockPackages)
  }

  const syncPackages = async (sessionId?: string) => {
    setSyncStatus('syncing')
    setLoading(true)

    try {
      // TODO: Implement bulk sync to Airtable
      await new Promise(resolve => setTimeout(resolve, 3000))
      
      // Update package statuses
      setPackages(prev => prev.map(pkg => 
        (!sessionId || pkg.sessionId === sessionId)
          ? { ...pkg, status: 'synced' as const }
          : pkg
      ))

      setSyncStatus('success')
      setTimeout(() => setSyncStatus('idle'), 3000)
    } catch (error) {
      setSyncStatus('error')
    } finally {
      setLoading(false)
    }
  }

  const deletePackage = (packageId: string) => {
    setPackages(prev => prev.filter(pkg => pkg.id !== packageId))
  }

  const resolveConflict = (packageId: string, action: 'overwrite' | 'skip') => {
    setPackages(prev => prev.map(pkg => 
      pkg.id === packageId 
        ? { ...pkg, status: action === 'overwrite' ? 'pending' : 'synced' }
        : pkg
    ))
  }

  const getSessionPackages = (sessionId: string) => {
    return packages.filter(pkg => pkg.sessionId === sessionId)
  }

  // Filter packages based on search and status
  const filteredPackages = useMemo(() => {
    return packages.filter(pkg => {
      const matchesSearch = searchQuery === '' || 
        pkg.packageName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.bank.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.propertyType.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesStatus = statusFilter === 'all' || pkg.status === statusFilter
      const matchesSession = !selectedSession || pkg.sessionId === selectedSession
      
      return matchesSearch && matchesStatus && matchesSession
    })
  }, [packages, searchQuery, statusFilter, selectedSession])

  // Helper functions for grouping and sorting
  const calculateAggregations = useCallback((packages: Package[]) => {
    if (packages.length === 0) {
      return {
        avgMinLoanAmount: 0,
        minMinLoanAmount: 0,
        maxMinLoanAmount: 0,
        banks: [],
        propertyTypes: [],
        statusCounts: {}
      }
    }

    const minLoanAmounts = packages.map(p => p.minLoanAmount)
    const banks = [...new Set(packages.map(p => p.bank))]
    const propertyTypes = [...new Set(packages.map(p => p.propertyType))]
    const statusCounts = packages.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return {
      avgMinLoanAmount: minLoanAmounts.reduce((sum, amount) => sum + amount, 0) / minLoanAmounts.length,
      minMinLoanAmount: Math.min(...minLoanAmounts),
      maxMinLoanAmount: Math.max(...minLoanAmounts),
      banks,
      propertyTypes,
      statusCounts
    }
  }, [])

  const sortPackages = useCallback((packages: Package[]) => {
    return [...packages].sort((a, b) => {
      switch (groupingConfig.sortBy) {
        case 'packageName':
          return groupingConfig.sortOrder === 'asc' 
            ? a.packageName.localeCompare(b.packageName)
            : b.packageName.localeCompare(a.packageName)
        case 'createdAt':
          return groupingConfig.sortOrder === 'asc'
            ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'minLoanAmount':
          return groupingConfig.sortOrder === 'asc'
            ? a.minLoanAmount - b.minLoanAmount
            : b.minLoanAmount - a.minLoanAmount
        case 'bank':
          return groupingConfig.sortOrder === 'asc'
            ? a.bank.localeCompare(b.bank)
            : b.bank.localeCompare(a.bank)
        default:
          return 0
      }
    })
  }, [groupingConfig.sortBy, groupingConfig.sortOrder])

  const groupedPackages = useMemo(() => {
    if (groupingConfig.groupBy === 'none') {
      return [{
        key: 'all',
        label: 'All Packages',
        packages: sortPackages(filteredPackages),
        count: filteredPackages.length,
        aggregations: calculateAggregations(filteredPackages)
      }]
    }

    const groups: { [key: string]: Package[] } = {}
    
    filteredPackages.forEach(pkg => {
      let groupKey: string
      switch (groupingConfig.groupBy) {
        case 'bank':
          groupKey = pkg.bank
          break
        case 'propertyType':
          groupKey = pkg.propertyType
          break
        case 'status':
          groupKey = pkg.status
          break
        case 'session': {
          const session = sessions.find(s => s.id === pkg.sessionId)
          groupKey = session?.name || 'Unknown Session'
          break
        }
        case 'minLoanAmount':
          if (pkg.minLoanAmount >= 2000000) groupKey = '≥ $2M'
          else if (pkg.minLoanAmount >= 1000000) groupKey = '$1M - $2M'
          else if (pkg.minLoanAmount >= 500000) groupKey = '$500K - $1M'
          else groupKey = '< $500K'
          break
        default:
          groupKey = 'Other'
      }
      
      if (!groups[groupKey]) {
        groups[groupKey] = []
      }
      groups[groupKey].push(pkg)
    })

    const result = Object.entries(groups).map(([key, packages]) => ({
      key,
      label: key,
      packages: sortPackages(packages),
      count: packages.length,
      aggregations: calculateAggregations(packages)
    }))

    const order = groupingConfig.sortOrder === 'asc' ? 1 : -1
    if (groupingConfig.sortBy === 'count') {
      return result.sort((a, b) => (a.count - b.count) * order)
    } else {
      return result.sort((a, b) => a.label.localeCompare(b.label) * order)
    }
  }, [filteredPackages, groupingConfig, sessions, calculateAggregations, sortPackages])

  const togglePackageSelection = (packageId: string) => {
    setSelectedPackages(prev => {
      const newSet = new Set(prev)
      if (newSet.has(packageId)) {
        newSet.delete(packageId)
      } else {
        newSet.add(packageId)
      }
      return newSet
    })
  }

  const selectAllInGroup = (groupPackages: Package[]) => {
    setSelectedPackages(prev => {
      const newSet = new Set(prev)
      groupPackages.forEach(pkg => newSet.add(pkg.id))
      return newSet
    })
  }

  const deselectAllInGroup = (groupPackages: Package[]) => {
    setSelectedPackages(prev => {
      const newSet = new Set(prev)
      groupPackages.forEach(pkg => newSet.delete(pkg.id))
      return newSet
    })
  }

  const toggleGroupExpansion = (groupKey: string) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev)
      if (newSet.has(groupKey)) {
        newSet.delete(groupKey)
      } else {
        newSet.add(groupKey)
      }
      return newSet
    })
  }

  const bulkSyncSelected = async () => {
    const selectedPackageIds = Array.from(selectedPackages)
    setSyncStatus('syncing')
    setLoading(true)

    try {
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      setPackages(prev => prev.map(pkg => 
        selectedPackageIds.includes(pkg.id)
          ? { ...pkg, status: 'synced' as const }
          : pkg
      ))
      
      setSelectedPackages(new Set())
      setSyncStatus('success')
      setTimeout(() => setSyncStatus('idle'), 3000)
    } catch (error) {
      setSyncStatus('error')
    } finally {
      setLoading(false)
    }
  }

  const bulkDeleteSelected = () => {
    const selectedPackageIds = Array.from(selectedPackages)
    setPackages(prev => prev.filter(pkg => !selectedPackageIds.includes(pkg.id)))
    setSelectedPackages(new Set())
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-SG', {
      style: 'currency',
      currency: 'SGD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const getStatusColor = (status: Package['status']) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'synced': return 'bg-green-100 text-green-800'
      case 'conflict': return 'bg-red-100 text-red-800'
      case 'error': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Package Manager</h2>
        <p className="mt-2 text-gray-600">
          Manage and sync parsed mortgage packages to Airtable
        </p>
      </div>

      {/* Controls and Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Search and Filters */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search Packages</label>
              <input
                type="text"
                placeholder="Search by package name, bank, or property type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status Filter</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as Package['status'] | 'all')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="synced">Synced</option>
                  <option value="conflict">Conflict</option>
                  <option value="error">Error</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Session Filter</label>
                <select
                  value={selectedSession || ''}
                  onChange={(e) => setSelectedSession(e.target.value || null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Sessions</option>
                  {sessions.map(session => (
                    <option key={session.id} value={session.id}>{session.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Grouping and View Options */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Group By</label>
                <select
                  value={groupingConfig.groupBy}
                  onChange={(e) => setGroupingConfig(prev => ({ ...prev, groupBy: e.target.value as GroupingConfig['groupBy'] }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="none">No Grouping</option>
                  <option value="bank">Bank</option>
                  <option value="propertyType">Property Type</option>
                  <option value="status">Status</option>
                  <option value="session">Session</option>
                  <option value="minLoanAmount">Loan Amount Range</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                <select
                  value={groupingConfig.sortBy}
                  onChange={(e) => setGroupingConfig(prev => ({ ...prev, sortBy: e.target.value as GroupingConfig['sortBy'] }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="name">Package Name</option>
                  <option value="createdAt">Created Date</option>
                  <option value="minLoanAmount">Loan Amount</option>
                  <option value="bank">Bank</option>
                </select>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={groupingConfig.showAggregations}
                    onChange={(e) => setGroupingConfig(prev => ({ ...prev, showAggregations: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Show Aggregations</span>
                </label>
                
                <button
                  onClick={() => setGroupingConfig(prev => ({ ...prev, sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc' }))}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  {groupingConfig.sortOrder === 'asc' ? '↑ Ascending' : '↓ Descending'}
                </button>
              </div>
              
              {/* View Mode Toggle */}
              <div className="flex border border-gray-300 rounded-md overflow-hidden">
                <button
                  onClick={() => setViewMode('grouped')}
                  className={`px-3 py-1 text-sm ${
                    viewMode === 'grouped' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  📊 Grouped
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1 text-sm border-l border-gray-300 ${
                    viewMode === 'list' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  📋 List
                </button>
                <button
                  onClick={() => setViewMode('cards')}
                  className={`px-3 py-1 text-sm border-l border-gray-300 ${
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
        </div>
      </div>

      {/* Bulk Actions */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => syncPackages()}
            disabled={loading || filteredPackages.length === 0}
            className="btn-primary"
          >
            {loading ? (
              <div className="flex items-center">
                <div className="loading-spinner w-4 h-4 mr-2"></div>
                Syncing...
              </div>
            ) : (
              `🔄 Sync All (${filteredPackages.length})`
            )}
          </button>
          
          {selectedPackages.size > 0 && (
            <>
              <button
                onClick={bulkSyncSelected}
                disabled={loading}
                className="btn-secondary"
              >
                📤 Sync Selected ({selectedPackages.size})
              </button>
              <button
                onClick={bulkDeleteSelected}
                disabled={loading}
                className="btn-danger"
              >
                🗑️ Delete Selected ({selectedPackages.size})
              </button>
              <button
                onClick={() => setSelectedPackages(new Set())}
                className="text-gray-600 hover:text-gray-800 text-sm"
              >
                Clear Selection
              </button>
            </>
          )}
          <button
            onClick={() => setPackages([])}
            disabled={packages.length === 0}
            className="btn-danger"
          >
            🗑️ Clear All
          </button>
        </div>
        
        {/* Summary Stats */}
        <div className="text-sm text-gray-600">
          <div className="flex items-center space-x-4">
            <span>📦 {filteredPackages.length} packages</span>
            <span>✅ {filteredPackages.filter(p => p.status === 'synced').length} synced</span>
            <span>⏳ {filteredPackages.filter(p => p.status === 'pending').length} pending</span>
            <span>⚠️ {filteredPackages.filter(p => p.status === 'conflict').length} conflicts</span>
            <span>❌ {filteredPackages.filter(p => p.status === 'error').length} errors</span>
          </div>
        </div>
      </div>

      {/* Status Messages */}
      {syncStatus === 'success' && (
        <div className="alert-success">
          ✅ Packages synced successfully!
        </div>
      )}

      {syncStatus === 'error' && (
        <div className="alert-error">
          ❌ Failed to sync packages
        </div>
      )}

      {/* Grouped Package Display */}
      {viewMode === 'grouped' ? (
        <div className="space-y-6">
          {groupedPackages.map((group) => {
            const isExpanded = expandedGroups.has(group.key) || groupingConfig.groupBy === 'none'
            const allSelected = group.packages.every(pkg => selectedPackages.has(pkg.id))
            const someSelected = group.packages.some(pkg => selectedPackages.has(pkg.id))
            
            return (
              <div key={group.key} className="card">
                {/* Group Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    {groupingConfig.groupBy !== 'none' && (
                      <button
                        onClick={() => toggleGroupExpansion(group.key)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        {isExpanded ? '▼' : '▶'}
                      </button>
                    )}
                    <h3 className="text-lg font-medium text-gray-900">
                      {group.label} ({group.count})
                    </h3>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    {group.packages.length > 0 && (
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          ref={(el) => {
                            if (el) el.indeterminate = someSelected && !allSelected
                          }}
                          onChange={() => {
                            if (allSelected) {
                              deselectAllInGroup(group.packages)
                            } else {
                              selectAllInGroup(group.packages)
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-600">
                          {allSelected ? 'Deselect All' : 'Select All'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Group Aggregations */}
                {groupingConfig.showAggregations && isExpanded && (
                  <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Avg Loan Amount:</span>
                        <div className="font-medium">{formatCurrency(group.aggregations.avgMinLoanAmount)}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Range:</span>
                        <div className="font-medium">
                          {formatCurrency(group.aggregations.minMinLoanAmount)} - {formatCurrency(group.aggregations.maxMinLoanAmount)}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-600">Banks:</span>
                        <div className="font-medium">{group.aggregations.banks.join(', ')}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Status:</span>
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(group.aggregations.statusCounts).map(([status, count]) => (
                            <span key={status} className={`px-2 py-1 rounded text-xs ${getStatusColor(status as Package['status'])}`}>
                              {count}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Package List */}
                {isExpanded && (
                  <div className="space-y-3">
                    {group.packages.map((pkg) => (
                      <div key={pkg.id} className="flex items-center space-x-4 p-4 border rounded-lg hover:bg-gray-50">
                        <input
                          type="checkbox"
                          checked={selectedPackages.has(pkg.id)}
                          onChange={() => togglePackageSelection(pkg.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                          <div>
                            <div className="font-medium text-gray-900">{pkg.bank}</div>
                            <div className="text-sm text-gray-600">{pkg.propertyType}</div>
                          </div>
                          
                          <div className="md:col-span-2">
                            <div className="font-mono text-sm text-gray-900 truncate">{pkg.packageName}</div>
                            <div className="text-sm text-gray-600">{formatCurrency(pkg.minLoanAmount)} min</div>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(pkg.status)}`}>
                              {pkg.status}
                            </span>
                            
                            <div className="flex items-center space-x-2">
                              {pkg.status === 'conflict' && (
                                <div className="flex space-x-1">
                                  <button
                                    onClick={() => resolveConflict(pkg.id, 'overwrite')}
                                    className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
                                  >
                                    Overwrite
                                  </button>
                                  <button
                                    onClick={() => resolveConflict(pkg.id, 'skip')}
                                    className="text-xs bg-gray-600 text-white px-2 py-1 rounded hover:bg-gray-700"
                                  >
                                    Skip
                                  </button>
                                </div>
                              )}
                              
                              <button
                                onClick={() => deletePackage(pkg.id)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                🗑️
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : viewMode === 'cards' ? (
        /* Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPackages.map((pkg) => (
            <div key={pkg.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={selectedPackages.has(pkg.id)}
                    onChange={() => togglePackageSelection(pkg.id)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-medium text-gray-900">{pkg.bank}</span>
                </div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(pkg.status)}`}>
                  {pkg.status}
                </span>
              </div>
              
              <div className="space-y-2">
                <div className="font-mono text-sm text-gray-900 truncate">{pkg.packageName}</div>
                <div className="text-sm text-gray-600">
                  <div>{pkg.propertyType} • {formatCurrency(pkg.minLoanAmount)} min</div>
                  {pkg.lockInPeriod && <div>Lock-in: {pkg.lockInPeriod} years</div>}
                </div>
                
                {pkg.year1InterestType && (
                  <div className="text-sm">
                    <span className="text-gray-600">Y1:</span>
                    <span className="ml-1 font-medium">{pkg.year1InterestType}</span>
                  </div>
                )}
                
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-gray-500">
                    {new Date(pkg.createdAt).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => deletePackage(pkg.id)}
                    className="text-red-600 hover:text-red-800 text-sm"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List View */
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={filteredPackages.length > 0 && filteredPackages.every(pkg => selectedPackages.has(pkg.id))}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedPackages(new Set(filteredPackages.map(pkg => pkg.id)))
                        } else {
                          setSelectedPackages(new Set())
                        }
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th>Bank</th>
                  <th>Package Name</th>
                  <th>Property Type</th>
                  <th>Min Loan Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPackages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-gray-50">
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedPackages.has(pkg.id)}
                        onChange={() => togglePackageSelection(pkg.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="font-medium text-gray-900">{pkg.bank}</td>
                    <td className="font-mono text-sm max-w-xs truncate">{pkg.packageName}</td>
                    <td>{pkg.propertyType}</td>
                    <td>{formatCurrency(pkg.minLoanAmount)}</td>
                    <td>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(pkg.status)}`}>
                        {pkg.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center space-x-2">
                        {pkg.status === 'conflict' && (
                          <div className="flex space-x-1">
                            <button
                              onClick={() => resolveConflict(pkg.id, 'overwrite')}
                              className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
                            >
                              Overwrite
                            </button>
                            <button
                              onClick={() => resolveConflict(pkg.id, 'skip')}
                              className="text-xs bg-gray-600 text-white px-2 py-1 rounded hover:bg-gray-700"
                            >
                              Skip
                            </button>
                          </div>
                        )}
                        
                        <button
                          onClick={() => deletePackage(pkg.id)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Package Sessions */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Package Sessions</h3>
        <div className="space-y-3">
          {sessions.map((session) => {
            const sessionPackages = getSessionPackages(session.id)
            const pendingCount = sessionPackages.filter(p => p.status === 'pending').length
            const conflictCount = sessionPackages.filter(p => p.status === 'conflict').length
            
            return (
              <div 
                key={session.id}
                className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                  selectedSession === session.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedSession(selectedSession === session.id ? null : session.id)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium text-gray-900">{session.name}</h4>
                    <p className="text-sm text-gray-600">
                      {session.packageCount} packages • {session.source} • {new Date(session.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {conflictCount > 0 && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        {conflictCount} conflicts
                      </span>
                    )}
                    {pendingCount > 0 && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        {pendingCount} pending
                      </span>
                    )}
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      session.status === 'synced' ? 'bg-green-100 text-green-800' :
                      session.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {session.status}
                    </span>
                  </div>
                </div>

                {selectedSession === session.id && sessionPackages.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center mb-3">
                      <h5 className="font-medium text-gray-900">Session Packages</h5>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          syncPackages(session.id)
                        }}
                        disabled={loading}
                        className="btn-secondary text-sm"
                      >
                        🔄 Sync Session
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {sessionPackages.map((pkg) => (
                        <div key={pkg.id} className="flex justify-between items-center p-2 bg-white rounded border">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {pkg.bank} - {pkg.packageName}
                            </p>
                            <p className="text-xs text-gray-500">
                              {pkg.propertyType} • Min: ${pkg.minLoanAmount.toLocaleString()}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2 ml-4">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(pkg.status)}`}>
                              {pkg.status}
                            </span>
                            {pkg.status === 'conflict' && (
                              <div className="flex space-x-1">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    resolveConflict(pkg.id, 'overwrite')
                                  }}
                                  className="text-xs bg-blue-600 text-white px-2 py-1 rounded"
                                >
                                  Overwrite
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    resolveConflict(pkg.id, 'skip')
                                  }}
                                  className="text-xs bg-gray-600 text-white px-2 py-1 rounded"
                                >
                                  Skip
                                </button>
                              </div>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                deletePackage(pkg.id)
                              }}
                              className="text-red-600 hover:text-red-800 text-xs"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Package Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="card">
          <h4 className="font-medium text-gray-900">Total Packages</h4>
          <p className="text-2xl font-semibold text-gray-900 mt-1">{packages.length}</p>
        </div>
        <div className="card">
          <h4 className="font-medium text-gray-900">Pending Sync</h4>
          <p className="text-2xl font-semibold text-yellow-600 mt-1">
            {packages.filter(p => p.status === 'pending').length}
          </p>
        </div>
        <div className="card">
          <h4 className="font-medium text-gray-900">Conflicts</h4>
          <p className="text-2xl font-semibold text-red-600 mt-1">
            {packages.filter(p => p.status === 'conflict').length}
          </p>
        </div>
        <div className="card">
          <h4 className="font-medium text-gray-900">Synced</h4>
          <p className="text-2xl font-semibold text-green-600 mt-1">
            {packages.filter(p => p.status === 'synced').length}
          </p>
        </div>
      </div>
    </div>
  )
}

export default PackageManager
