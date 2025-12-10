import { useState, useEffect } from 'react'
import Settings from './components/Settings'
import History from './components/History'
import { learningService } from './services/LearningService'
import { historyService } from './services/HistoryService'
import { stateService } from './services/StateService'
import type { ParseHistory } from './utils/types'

function App() {
  const [activeTab, setActiveTab] = useState('parse')
  const [whatsappText, setWhatsappText] = useState('')
  const [selectedBanker, setSelectedBanker] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [results, setResults] = useState<any[]>([])
  const [detectedBank, setDetectedBank] = useState<string>('')
  const [bankConfidence, setBankConfidence] = useState<number>(0)
  const [showResults, setShowResults] = useState(false)
  const [originalMessage, setOriginalMessage] = useState<string>('')
  const [originalDetectedBank, setOriginalDetectedBank] = useState<string>('')

  // Mock banker options - this will be replaced with actual alias map later
  const bankerOptions = [
    { value: '', label: 'Select Banker' },
    { value: 'DBS', label: 'DBS' },
    { value: 'UOB', label: 'UOB' },
    { value: 'OCBC', label: 'OCBC' },
    { value: 'HSBC', label: 'HSBC' },
    { value: 'Standard Chartered', label: 'Standard Chartered' },
  ]

  // Initialize services and load persistent state on component mount
  useEffect(() => {
    const initializeApp = async () => {
      await learningService.initialize()
      
      // Load persistent state
      const savedState = await stateService.getState()
      setWhatsappText(savedState.lastWhatsappText)
      setSelectedBanker(savedState.lastSelectedBanker)
      setResults(savedState.lastResults)
      setDetectedBank(savedState.lastDetectedBank)
      setBankConfidence(savedState.lastBankConfidence)
      setShowResults(savedState.showResults)
    }
    
    initializeApp()
  }, [])

  // Save state whenever relevant data changes
  useEffect(() => {
    const saveCurrentState = async () => {
      await stateService.saveState({
        lastWhatsappText: whatsappText,
        lastSelectedBanker: selectedBanker,
        lastResults: results,
        lastDetectedBank: detectedBank,
        lastBankConfidence: bankConfidence,
        showResults: showResults
      })
    }
    
    // Debounce state saving
    const timeoutId = setTimeout(saveCurrentState, 500)
    return () => clearTimeout(timeoutId)
  }, [whatsappText, selectedBanker, results, detectedBank, bankConfidence, showResults])

  const handleParse = async () => {
    if (!whatsappText.trim() || !selectedBanker) {
      alert('Please enter WhatsApp text and select a banker')
      return
    }

    setIsLoading(true)
    const startTime = Date.now()
    
    try {
      console.log('Sending WhatsApp text to service worker for parsing...')
      
      // Send message to service worker for AI parsing
      const response = await chrome.runtime.sendMessage({
        type: 'PARSE_WHATSAPP_TEXT',
        data: {
          text: whatsappText,
          banker: selectedBanker
        }
      })

      if (response.success) {
        const { results, detectedBank, bankConfidence, processingTime } = response.data
        console.log(`Parsing completed in ${processingTime}ms`)
        console.log('Extracted packages:', results)
        console.log('Detected bank:', detectedBank, 'Confidence:', bankConfidence)
        
        // Store results and bank detection for UI display
        setResults(results)
        setDetectedBank(detectedBank || selectedBanker)
        setOriginalDetectedBank(detectedBank || selectedBanker) // Store original AI detection
        setBankConfidence(bankConfidence || 0)
        setOriginalMessage(whatsappText) // Store original message for learning
        setShowResults(true)

        // Add to history
        await historyService.addToHistory({
          timestamp: startTime,
          whatsappText: whatsappText,
          selectedBanker: selectedBanker,
          detectedBank: detectedBank || selectedBanker,
          bankConfidence: bankConfidence || 0,
          extractedPackages: results,
          processingTime: processingTime
        })
      } else {
        throw new Error(response.error || 'Parsing failed')
      }
    } catch (error) {
      console.error('Error parsing:', error)
      alert(`❌ Error occurred during parsing:\n\n${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRestoreSession = (historyItem: ParseHistory) => {
    setWhatsappText(historyItem.whatsappText)
    setSelectedBanker(historyItem.selectedBanker)
    setDetectedBank(historyItem.detectedBank)
    setBankConfidence(historyItem.bankConfidence)
    setResults(historyItem.extractedPackages)
    setShowResults(true)
    setOriginalMessage(historyItem.whatsappText)
    setOriginalDetectedBank(historyItem.detectedBank)
    setActiveTab('parse')
  }

  const handleClear = async () => {
    // Clear all form data
    setWhatsappText('')
    setSelectedBanker('')
    setResults([])
    setDetectedBank('')
    setBankConfidence(0)
    setShowResults(false)
    setOriginalMessage('')
    setOriginalDetectedBank('')
    
    // Clear saved state
    await stateService.clearState()
    
    console.log('Form and saved state cleared')
  }

  // Show specific tab content
  if (activeTab === 'settings') {
    return <Settings onClose={() => setActiveTab('parse')} />
  }

  if (activeTab === 'history') {
    return <History onClose={() => setActiveTab('parse')} onRestoreSession={handleRestoreSession} />
  }

    return (
    <div className="w-[480px] min-h-[500px] bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">
              Mortgage Package Updater
            </h1>
            <p className="text-blue-100 text-sm mt-1">
              Parse WhatsApp messages and update rates
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-between items-center mt-4">
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab('parse')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
                activeTab === 'parse'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-blue-100 hover:text-white hover:bg-blue-600'
              }`}
            >
              📝 Parse
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
                activeTab === 'history'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-blue-100 hover:text-white hover:bg-blue-600'
              }`}
            >
              📊 History
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
                activeTab === 'settings'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-blue-100 hover:text-white hover:bg-blue-600'
              }`}
            >
              ⚙️ Settings
            </button>
          </div>
          
          <button
            onClick={handleClear}
            className="px-3 py-1 text-blue-100 hover:text-white hover:bg-blue-600 rounded-lg transition-colors text-sm font-medium"
            title="Clear all data and refresh extension"
          >
            🔄 Clear
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6 space-y-6">
        {/* Banker Selection */}
        <div>
          <label htmlFor="banker" className="block text-sm font-medium text-gray-700 mb-2">
            Select Banker
          </label>
          <select
            id="banker"
            value={selectedBanker}
            onChange={(e) => setSelectedBanker(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 shadow-sm"
          >
            {bankerOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* WhatsApp Text Input */}
        <div>
          <label htmlFor="whatsappText" className="block text-sm font-medium text-gray-700 mb-2">
            WhatsApp Message
          </label>
          <textarea
            id="whatsappText"
            value={whatsappText}
            onChange={(e) => setWhatsappText(e.target.value)}
            placeholder="Paste the banker's WhatsApp message here..."
            rows={8}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none bg-white text-gray-900 shadow-sm"
          />
          <div className="flex justify-between items-center mt-2">
            <p className="text-xs text-gray-500">
              Maximum 10KB text supported
            </p>
            <p className="text-xs text-gray-500">
              {whatsappText.length} characters
            </p>
          </div>
        </div>

        {/* Parse Button */}
        <button
          onClick={handleParse}
          disabled={isLoading || !whatsappText.trim() || !selectedBanker}
          className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-200 ${
            isLoading
              ? 'bg-blue-500 text-white cursor-not-allowed'
              : !whatsappText.trim() || !selectedBanker
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md'
          }`}
        >
          {isLoading ? (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-200 border-t-white mr-3"></div>
              Parsing message...
            </div>
          ) : (
            'Parse Message'
          )}
        </button>

        {/* Bank Detection & Results */}
        {showResults && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-green-800 mb-2">🤖 Bank Detection</h3>
              <div className="flex items-center space-x-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Detected Bank ({Math.round(bankConfidence * 100)}% confidence)
                  </label>
                  <select
                    value={detectedBank}
                    onChange={(e) => setDetectedBank(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-gray-900 shadow-sm"
                  >
                    {bankerOptions.slice(1).map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={async () => {
                    try {
                                             // Create learning data from the current parsing results
                       const learningData = learningService.createLearningData(
                         originalMessage,
                         originalDetectedBank, // Original AI detection
                         detectedBank, // User confirmed bank (may be corrected)
                         bankConfidence,
                         results.length
                       )

                      // Send to n8n webhook
                      const success = await learningService.sendLearningData(learningData)
                      
                      if (success) {
                        alert('✅ Bank confirmation saved to learning system!\nThis will help improve future detection.')
                      } else {
                        alert('⚠️ Learning data saved locally but n8n webhook not configured.\nCheck Settings → Backup Configuration.')
                      }
                    } catch (error) {
                      console.error('Error sending learning data:', error)
                      alert('❌ Failed to save learning data. Please try again.')
                    }
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  Confirm
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-green-800 mb-3">📦 Extracted Packages ({results.length})</h3>
              <div className="space-y-3">
                {results.map((pkg: any, index: number) => (
                  <div key={index} className="bg-white border border-gray-200 rounded-lg p-3">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium text-gray-900">{pkg.packageName}</h4>
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {Math.round(pkg.confidence * 100)}% confidence
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div className="grid grid-cols-2 gap-2">
                        <div>🏦 Bank: {pkg.bankName}</div>
                        <div>🔒 Lock-in: {pkg.lockInPeriod} years</div>
                        <div className="col-span-2">💰 Min loan: ${pkg.minLoanAmount?.toLocaleString() || 'N/A'}</div>
                      </div>
                      
                      {/* Interest Rates by Year - Complete Structure */}
                      <div className="space-y-1">
                        <div>📈 Year 1: {pkg.year1Interest || 'N/A'}% ({pkg.year1InterestType || 'N/A'})</div>
                        <div>📈 Year 2: {pkg.year2Interest || 'N/A'}% ({pkg.year2InterestType || 'N/A'})</div>
                        <div>📈 Year 3: {pkg.year3Interest || 'N/A'}% ({pkg.year3InterestType || 'N/A'})</div>
                        <div>📈 Year 4: {pkg.year4Interest || 'N/A'}% ({pkg.year4InterestType || 'N/A'})</div>
                        <div>📈 Year 5: {pkg.year5Interest || 'N/A'}% ({pkg.year5InterestType || 'N/A'})</div>
                        <div>⏭️ Thereafter: {pkg.thereafterInterest || 'N/A'}% ({pkg.thereafterInterestType || 'N/A'})</div>
                      </div>
                      
                      {pkg.remarks && (
                        <div>📝 {pkg.remarks}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick Help */}
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Quick Guide</h3>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• Select the banker from the dropdown</li>
            <li>• Paste the WhatsApp message with rate updates</li>
            <li>• Click Parse to extract package information</li>
            <li>• Use the settings ⚙️ to configure Airtable connection</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default App
