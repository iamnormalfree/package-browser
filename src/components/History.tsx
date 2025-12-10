import { useState, useEffect } from 'react'
import type { ParseHistory } from '../utils/types'
import { historyService } from '../services/HistoryService'

interface HistoryProps {
  onClose: () => void
  onRestoreSession: (historyItem: ParseHistory) => void
}

export default function History({ onClose, onRestoreSession }: HistoryProps) {
  const [history, setHistory] = useState<ParseHistory[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalSessions: 0,
    bankCounts: {} as Record<string, number>,
    avgPackagesPerSession: 0,
    avgConfidence: 0
  })
  const [expandedItem, setExpandedItem] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = async () => {
    setIsLoading(true)
    try {
      const [historyData, statsData] = await Promise.all([
        historyService.getHistory(),
        historyService.getHistoryStats()
      ])
      setHistory(historyData)
      setStats(statsData)
    } catch (error) {
      console.error('Failed to load history:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteItem = async (id: string) => {
    if (confirm('Are you sure you want to delete this parsing session?')) {
      const success = await historyService.deleteHistoryItem(id)
      if (success) {
        await loadHistory() // Refresh the list
      } else {
        alert('Failed to delete item')
      }
    }
  }

  const handleClearAll = async () => {
    if (confirm('Are you sure you want to clear all parsing history? This action cannot be undone.')) {
      await historyService.clearHistory()
      await loadHistory()
    }
  }

  const filteredHistory = history.filter(item => 
    item.selectedBanker.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.detectedBank.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.whatsappText.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (isLoading) {
    return (
      <div className="w-[480px] min-h-[500px] bg-white">
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-6">
          <h1 className="text-xl font-semibold">Parsing History</h1>
          <p className="text-purple-100 text-sm mt-1">Loading history...</p>
        </div>
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-purple-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading history...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-[480px] min-h-[500px] bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Parsing History</h1>
            <p className="text-purple-100 text-sm mt-1">
              {stats.totalSessions} sessions • Avg {stats.avgPackagesPerSession.toFixed(1)} packages
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 text-purple-100 hover:text-white hover:bg-purple-600 rounded-lg transition-colors text-lg font-bold"
            title="Close History"
          >
            ×
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="bg-purple-50 border-b border-purple-200 p-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-purple-600 font-medium">Avg Confidence:</span>
            <span className="ml-2">{Math.round(stats.avgConfidence * 100)}%</span>
          </div>
          <div>
            <span className="text-purple-600 font-medium">Top Bank:</span>
            <span className="ml-2">
              {Object.keys(stats.bankCounts).length > 0 
                ? Object.entries(stats.bankCounts).sort(([,a], [,b]) => b - a)[0][0]
                : 'N/A'
              }
            </span>
          </div>
        </div>
      </div>

      {/* Search and Controls */}
      <div className="p-4 border-b border-gray-200 space-y-3">
        <div>
          <input
            type="text"
            placeholder="Search by bank, message content..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
          />
        </div>
        
        {history.length > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">
              {filteredHistory.length} of {history.length} sessions
            </span>
            <button
              onClick={handleClearAll}
              className="text-sm text-red-600 hover:text-red-700 font-medium"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* History List */}
      <div className="max-h-[320px] overflow-y-auto">
        {filteredHistory.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">📊</div>
            <p className="text-gray-600 mb-2">
              {history.length === 0 ? 'No parsing history yet' : 'No matching sessions found'}
            </p>
            <p className="text-sm text-gray-500">
              {history.length === 0 
                ? 'Parse your first WhatsApp message to see it here' 
                : 'Try adjusting your search terms'
              }
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredHistory.map((item) => (
              <div key={item.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm font-medium text-gray-900">
                        {item.selectedBanker}
                      </span>
                      {item.detectedBank !== item.selectedBanker && (
                        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                          AI: {item.detectedBank}
                        </span>
                      )}
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                        {Math.round(item.bankConfidence * 100)}%
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">
                      {historyService.formatTimestamp(item.timestamp)}
                    </p>
                    
                    <p className="text-xs text-gray-500 truncate">
                      {item.whatsappText.substring(0, 100)}
                      {item.whatsappText.length > 100 && '...'}
                    </p>
                    
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                      <span>📦 {item.extractedPackages.length} packages</span>
                      {item.processingTime && (
                        <span>⏱️ {item.processingTime}ms</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => setExpandedItem(expandedItem === item.id ? null : item.id)}
                      className="text-purple-600 hover:text-purple-700 text-sm font-medium"
                    >
                      {expandedItem === item.id ? 'Hide' : 'View'}
                    </button>
                    <button
                      onClick={() => onRestoreSession(item)}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      Restore
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="text-red-600 hover:text-red-700 text-sm font-medium"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedItem === item.id && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <div className="space-y-3">
                      {/* WhatsApp Message */}
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-1">WhatsApp Message:</h4>
                        <div className="text-xs text-gray-600 bg-white p-2 rounded border max-h-24 overflow-y-auto">
                          {item.whatsappText}
                        </div>
                      </div>

                      {/* Extracted Packages */}
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                          Extracted Packages ({item.extractedPackages.length}):
                        </h4>
                        <div className="space-y-2">
                          {item.extractedPackages.map((pkg, index) => (
                            <div key={index} className="text-xs bg-white p-2 rounded border">
                              <div className="font-medium">{pkg.packageName}</div>
                              <div className="text-gray-600 mt-1 space-y-1">
                                <div>
                                  {pkg.lockInPeriod && `Lock-in: ${pkg.lockInPeriod}y • `}
                                  {pkg.minLoanAmount && `Min: $${pkg.minLoanAmount.toLocaleString()}`}
                                </div>
                                <div className="space-y-0.5">
                                  <div>Year 1: {pkg.year1Interest || 'N/A'}%</div>
                                  <div>Year 2: {pkg.year2Interest || 'N/A'}%</div>
                                  <div>Year 3: {pkg.year3Interest || 'N/A'}%</div>
                                  <div>Year 4: {pkg.year4Interest || 'N/A'}%</div>
                                  <div>Year 5: {pkg.year5Interest || 'N/A'}%</div>
                                  <div>Thereafter: {pkg.thereafterInterest || 'N/A'}%</div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
} 