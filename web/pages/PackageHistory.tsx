import React, { useState, useEffect, useMemo } from 'react'

interface PackageVersion {
  id: string
  packageId: string
  version: number
  packageName: string
  bank: string
  propertyType: string
  data: Record<string, unknown>
  changeType: 'created' | 'updated' | 'deleted' | 'restored'
  changedFields: string[]
  timestamp: string
  source: 'manual' | 'import' | 'sync' | 'api'
  userId?: string
  comment?: string
}

interface PackageHistoryStats {
  totalVersions: number
  uniquePackages: number
  recentChanges: number
  byChangeType: {
    created: number
    updated: number
    deleted: number
    restored: number
  }
}

const PackageHistory: React.FC = () => {
  const [versions, setVersions] = useState<PackageVersion[]>([])
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null)
  const [filterChangeType, setFilterChangeType] = useState<'all' | 'created' | 'updated' | 'deleted' | 'restored'>('all')
  const [filterSource, setFilterSource] = useState<'all' | 'manual' | 'import' | 'sync' | 'api'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedVersion, setSelectedVersion] = useState<PackageVersion | null>(null)
  const [showVersionModal, setShowVersionModal] = useState(false)
  const [compareVersions, setCompareVersions] = useState<[PackageVersion | null, PackageVersion | null]>([null, null])
  const [showCompareModal, setShowCompareModal] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadPackageHistory()
  }, [])

  const loadPackageHistory = async () => {
    setLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const mockVersions: PackageVersion[] = [
        {
          id: 'v-1',
          packageId: 'pkg-1',
          version: 3,
          packageName: 'DBS Fixed Rate Package',
          bank: 'DBS',
          propertyType: 'HDB',
          data: {
            packageName: 'DBS Fixed Rate Package',
            bank: 'DBS',
            propertyType: 'HDB',
            minLoanAmount: 500000,
            year1InterestType: '2.3% Fixed',
            lockInPeriod: 2,
            remarks: 'Updated promotional rate'
          },
          changeType: 'updated',
          changedFields: ['year1InterestType', 'remarks'],
          timestamp: '2024-01-15T14:30:00Z',
          source: 'manual',
          userId: 'user-1',
          comment: 'Updated interest rate based on latest promotion'
        },
        {
          id: 'v-2',
          packageId: 'pkg-1',
          version: 2,
          packageName: 'DBS Fixed Rate Package',
          bank: 'DBS',
          propertyType: 'HDB',
          data: {
            packageName: 'DBS Fixed Rate Package',
            bank: 'DBS',
            propertyType: 'HDB',
            minLoanAmount: 500000,
            year1InterestType: '2.5% Fixed',
            lockInPeriod: 2,
            remarks: 'Standard promotional rate'
          },
          changeType: 'updated',
          changedFields: ['year1InterestType'],
          timestamp: '2024-01-14T10:15:00Z',
          source: 'sync',
          comment: 'Rate adjustment from bank update'
        },
        {
          id: 'v-3',
          packageId: 'pkg-1',
          version: 1,
          packageName: 'DBS Fixed Rate Package',
          bank: 'DBS',
          propertyType: 'HDB',
          data: {
            packageName: 'DBS Fixed Rate Package',
            bank: 'DBS',
            propertyType: 'HDB',
            minLoanAmount: 500000,
            year1InterestType: '2.8% Fixed',
            lockInPeriod: 2
          },
          changeType: 'created',
          changedFields: [],
          timestamp: '2024-01-10T09:00:00Z',
          source: 'import',
          comment: 'Initial package creation from rate sheet import'
        },
        {
          id: 'v-4',
          packageId: 'pkg-2',
          version: 2,
          packageName: 'OCBC Floating Rate Package',
          bank: 'OCBC',
          propertyType: 'Private',
          data: {
            packageName: 'OCBC Floating Rate Package',
            bank: 'OCBC',
            propertyType: 'Private',
            minLoanAmount: 1000000,
            year1InterestType: '3M SORA + 0.5%',
            lockInPeriod: 3,
            remarks: 'Premium package for high-value properties'
          },
          changeType: 'updated',
          changedFields: ['remarks'],
          timestamp: '2024-01-13T16:45:00Z',
          source: 'manual',
          userId: 'user-2',
          comment: 'Added package description'
        },
        {
          id: 'v-5',
          packageId: 'pkg-2',
          version: 1,
          packageName: 'OCBC Floating Rate Package',
          bank: 'OCBC',
          propertyType: 'Private',
          data: {
            packageName: 'OCBC Floating Rate Package',
            bank: 'OCBC',
            propertyType: 'Private',
            minLoanAmount: 1000000,
            year1InterestType: '3M SORA + 0.5%',
            lockInPeriod: 3
          },
          changeType: 'created',
          changedFields: [],
          timestamp: '2024-01-12T11:20:00Z',
          source: 'api',
          comment: 'Package created via API integration'
        },
        {
          id: 'v-6',
          packageId: 'pkg-3',
          version: 1,
          packageName: 'UOB Promotional Package',
          bank: 'UOB',
          propertyType: 'HDB',
          data: {},
          changeType: 'deleted',
          changedFields: [],
          timestamp: '2024-01-11T13:30:00Z',
          source: 'manual',
          userId: 'user-1',
          comment: 'Package discontinued due to policy changes'
        }
      ]
      
      setVersions(mockVersions)
    } catch (error) {
      console.error('Failed to load package history:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredVersions = useMemo(() => {
    return versions.filter(version => {
      const matchesSearch = searchQuery === '' ||
        version.packageName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        version.bank.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (version.comment && version.comment.toLowerCase().includes(searchQuery.toLowerCase()))
      
      const matchesChangeType = filterChangeType === 'all' || version.changeType === filterChangeType
      const matchesSource = filterSource === 'all' || version.source === filterSource
      const matchesPackage = selectedPackageId === null || version.packageId === selectedPackageId
      
      return matchesSearch && matchesChangeType && matchesSource && matchesPackage
    })
  }, [versions, searchQuery, filterChangeType, filterSource, selectedPackageId])

  const stats: PackageHistoryStats = useMemo(() => {
    const totalVersions = versions.length
    const uniquePackages = new Set(versions.map(v => v.packageId)).size
    const recentChanges = versions.filter(v => 
      new Date(v.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000)
    ).length
    
    const byChangeType = {
      created: versions.filter(v => v.changeType === 'created').length,
      updated: versions.filter(v => v.changeType === 'updated').length,
      deleted: versions.filter(v => v.changeType === 'deleted').length,
      restored: versions.filter(v => v.changeType === 'restored').length
    }
    
    return { totalVersions, uniquePackages, recentChanges, byChangeType }
  }, [versions])

  const uniquePackages = useMemo(() => {
    const packageMap = new Map<string, { id: string, name: string, bank: string, latestVersion: number }>()
    
    versions.forEach(version => {
      const existing = packageMap.get(version.packageId)
      if (!existing || version.version > existing.latestVersion) {
        packageMap.set(version.packageId, {
          id: version.packageId,
          name: version.packageName,
          bank: version.bank,
          latestVersion: version.version
        })
      }
    })
    
    return Array.from(packageMap.values())
  }, [versions])

  const restoreVersion = async (version: PackageVersion) => {
    try {
      // Simulate API call to restore version
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const newVersion: PackageVersion = {
        ...version,
        id: `v-${Date.now()}`,
        version: Math.max(...versions.filter(v => v.packageId === version.packageId).map(v => v.version)) + 1,
        changeType: 'restored',
        changedFields: Object.keys(version.data),
        timestamp: new Date().toISOString(),
        source: 'manual',
        comment: `Restored from version ${version.version}`
      }
      
      setVersions(prev => [newVersion, ...prev])
      
    } catch (error) {
      console.error('Failed to restore version:', error)
    }
  }

  const exportHistory = () => {
    const dataStr = JSON.stringify(filteredVersions, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `package-history-${new Date().toISOString().split('T')[0]}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const compareVersionsHandler = (version1: PackageVersion, version2: PackageVersion) => {
    setCompareVersions([version1, version2])
    setShowCompareModal(true)
  }

  const getChangeTypeColor = (changeType: PackageVersion['changeType']) => {
    switch (changeType) {
      case 'created': return 'bg-green-100 text-green-800'
      case 'updated': return 'bg-blue-100 text-blue-800'
      case 'deleted': return 'bg-red-100 text-red-800'
      case 'restored': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getSourceColor = (source: PackageVersion['source']) => {
    switch (source) {
      case 'manual': return 'bg-blue-100 text-blue-800'
      case 'import': return 'bg-green-100 text-green-800'
      case 'sync': return 'bg-yellow-100 text-yellow-800'
      case 'api': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const getFieldDiff = (field: string, oldValue: unknown, newValue: unknown) => {
    const oldStr = String(oldValue || '')
    const newStr = String(newValue || '')
    
    if (oldStr === newStr) return null
    
    return {
      field,
      old: oldStr,
      new: newStr,
      type: oldStr === '' ? 'added' : newStr === '' ? 'removed' : 'changed'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Package History & Versioning</h2>
        <p className="mt-2 text-gray-600">
          Track changes and manage versions of your mortgage packages
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{stats.totalVersions}</div>
            <div className="text-sm text-gray-600">Total Versions</div>
          </div>
        </div>
        <div className="card">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.uniquePackages}</div>
            <div className="text-sm text-gray-600">Unique Packages</div>
          </div>
        </div>
        <div className="card">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{stats.recentChanges}</div>
            <div className="text-sm text-gray-600">Recent Changes (24h)</div>
          </div>
        </div>
        <div className="card">
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">{stats.byChangeType.updated}</div>
            <div className="text-sm text-gray-600">Updates</div>
          </div>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="card">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search History</label>
              <input
                type="text"
                placeholder="Search by package name, bank, or comment..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Change Type</label>
                <select
                  value={filterChangeType}
                  onChange={(e) => setFilterChangeType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Types</option>
                  <option value="created">Created</option>
                  <option value="updated">Updated</option>
                  <option value="deleted">Deleted</option>
                  <option value="restored">Restored</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Source</label>
                <select
                  value={filterSource}
                  onChange={(e) => setFilterSource(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Sources</option>
                  <option value="manual">Manual</option>
                  <option value="import">Import</option>
                  <option value="sync">Sync</option>
                  <option value="api">API</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Package</label>
              <select
                value={selectedPackageId || ''}
                onChange={(e) => setSelectedPackageId(e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Packages</option>
                {uniquePackages.map(pkg => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.name} ({pkg.bank}) - v{pkg.latestVersion}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex space-x-2">
              <button onClick={exportHistory} className="btn-secondary flex-1">
                📥 Export History
              </button>
              <button onClick={loadPackageHistory} className="btn-secondary flex-1" disabled={loading}>
                🔄 Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* History Timeline */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Version History ({filteredVersions.length})
        </h3>

        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">Loading history...</p>
          </div>
        ) : filteredVersions.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">No version history found matching your criteria.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVersions.map((version, index) => {
              const nextVersion = filteredVersions[index + 1]
              const canCompare = nextVersion && nextVersion.packageId === version.packageId
              
              return (
                <div key={version.id} className="border rounded-lg p-4 hover:border-gray-300 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="font-medium text-gray-900">
                          {version.packageName} v{version.version}
                        </h4>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getChangeTypeColor(version.changeType)}`}>
                          {version.changeType}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSourceColor(version.source)}`}>
                          {version.source}
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-2">
                        {version.bank} • {version.propertyType} • {formatTimestamp(version.timestamp)}
                      </p>
                      
                      {version.changedFields.length > 0 && (
                        <div className="mb-2">
                          <span className="text-sm text-gray-600">Changed fields: </span>
                          <span className="text-sm font-medium text-blue-600">
                            {version.changedFields.join(', ')}
                          </span>
                        </div>
                      )}
                      
                      {version.comment && (
                        <p className="text-sm text-gray-800 bg-gray-50 p-2 rounded italic">
                          "{version.comment}"
                        </p>
                      )}
                    </div>
                    
                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => {
                          setSelectedVersion(version)
                          setShowVersionModal(true)
                        }}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        View Details
                      </button>
                      
                      {canCompare && (
                        <button
                          onClick={() => compareVersionsHandler(version, nextVersion)}
                          className="text-sm text-green-600 hover:text-green-800"
                        >
                          Compare
                        </button>
                      )}
                      
                      {version.changeType !== 'deleted' && version.changeType !== 'restored' && (
                        <button
                          onClick={() => restoreVersion(version)}
                          className="text-sm text-purple-600 hover:text-purple-800"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Version Detail Modal */}
      {showVersionModal && selectedVersion && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">
                  Version Details - {selectedVersion.packageName} v{selectedVersion.version}
                </h3>
                <button
                  onClick={() => setShowVersionModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="px-6 py-4 max-h-[calc(90vh-120px)] overflow-y-auto">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Change Type:</span>
                    <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getChangeTypeColor(selectedVersion.changeType)}`}>
                      {selectedVersion.changeType}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Source:</span>
                    <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSourceColor(selectedVersion.source)}`}>
                      {selectedVersion.source}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Timestamp:</span>
                    <div className="font-medium">{formatTimestamp(selectedVersion.timestamp)}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">User:</span>
                    <div className="font-medium">{selectedVersion.userId || 'System'}</div>
                  </div>
                </div>
                
                {selectedVersion.comment && (
                  <div>
                    <span className="text-gray-600">Comment:</span>
                    <div className="mt-1 p-3 bg-gray-50 rounded text-sm">{selectedVersion.comment}</div>
                  </div>
                )}
                
                <div>
                  <span className="text-gray-600">Package Data:</span>
                  <pre className="mt-1 p-3 bg-gray-50 rounded text-sm overflow-x-auto">
                    {JSON.stringify(selectedVersion.data, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compare Versions Modal */}
      {showCompareModal && compareVersions[0] && compareVersions[1] && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">
                  Compare Versions: v{compareVersions[1]!.version} → v{compareVersions[0]!.version}
                </h3>
                <button
                  onClick={() => setShowCompareModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="px-6 py-4 max-h-[calc(90vh-120px)] overflow-y-auto">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">
                    Version {compareVersions[1]!.version} (Previous)
                  </h4>
                  <div className="text-sm text-gray-600 mb-4">
                    {formatTimestamp(compareVersions[1]!.timestamp)}
                  </div>
                  <pre className="p-3 bg-red-50 rounded text-sm overflow-x-auto">
                    {JSON.stringify(compareVersions[1]!.data, null, 2)}
                  </pre>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">
                    Version {compareVersions[0]!.version} (Current)
                  </h4>
                  <div className="text-sm text-gray-600 mb-4">
                    {formatTimestamp(compareVersions[0]!.timestamp)}
                  </div>
                  <pre className="p-3 bg-green-50 rounded text-sm overflow-x-auto">
                    {JSON.stringify(compareVersions[0]!.data, null, 2)}
                  </pre>
                </div>
              </div>
              
              <div className="mt-6">
                <h4 className="font-medium text-gray-900 mb-2">Changes Summary</h4>
                <div className="space-y-2">
                  {compareVersions[0]!.changedFields.map(field => {
                    const diff = getFieldDiff(
                      field,
                      compareVersions[1]!.data[field],
                      compareVersions[0]!.data[field]
                    )
                    
                    if (!diff) return null
                    
                    return (
                      <div key={field} className="p-2 border rounded text-sm">
                        <div className="font-medium text-gray-900">{diff.field}</div>
                        <div className="grid grid-cols-2 gap-4 mt-1">
                          <div className="text-red-600">
                            <span className="font-medium">Old:</span> {diff.old || '(empty)'}
                          </div>
                          <div className="text-green-600">
                            <span className="font-medium">New:</span> {diff.new || '(empty)'}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PackageHistory
