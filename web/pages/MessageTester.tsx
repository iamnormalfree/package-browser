import React, { useEffect, useMemo, useState } from 'react'
import { messageClassificationService } from '@shared/services/MessageClassificationService'
import { RuleBasedParser } from '@shared/ai/RuleBasedParser'
import type { ParsedPackageCandidate } from '@shared/utils/types'

interface ClassificationResult {
  primaryType: string
  confidence: number
  structureScore: number
  suggestedParser: string
  detectedPatterns?: string[]
  tags?: Record<string, unknown>
  metadata?: Record<string, unknown>
}

const LOCAL_KEY_BANK = 'tester_bank'
const LOCAL_KEY_MESSAGE = 'tester_message'

const MessageTester: React.FC = () => {
  const [bank, setBank] = useState<string>(() => localStorage.getItem(LOCAL_KEY_BANK) || 'UOB')
  const [message, setMessage] = useState<string>(() => localStorage.getItem(LOCAL_KEY_MESSAGE) || '')
  const [initStatus, setInitStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [initError, setInitError] = useState<string | null>(null)
  const [classification, setClassification] = useState<ClassificationResult | null>(null)
  const [parsing, setParsing] = useState<boolean>(false)
  const [packages, setPackages] = useState<ParsedPackageCandidate[]>([])

  // Persist inputs
  useEffect(() => {
    localStorage.setItem(LOCAL_KEY_BANK, bank)
  }, [bank])

  useEffect(() => {
    localStorage.setItem(LOCAL_KEY_MESSAGE, message)
  }, [message])

  // Initialize classifier examples (served from /config/messageExamples.json within web/public)
  useEffect(() => {
    const init = async () => {
      setInitStatus('loading')
      setInitError(null)
      try {
        await messageClassificationService.initialize()
        setInitStatus('ready')
      } catch (err) {
        console.error('Tester: failed to initialize classifier', err)
        setInitError(err instanceof Error ? err.message : 'Unknown error')
        setInitStatus('error')
      }
    }
    init()
  }, [])

  const canRun = useMemo(() => message.trim().length > 0 && bank.trim().length > 0, [message, bank])

  const handleClassify = () => {
    try {
      const result = messageClassificationService.classifyMessage(message, bank)
      setClassification(result as unknown as ClassificationResult)
    } catch (err) {
      setClassification(null)
      alert('Classification failed: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  const handleParse = () => {
    setParsing(true)
    setPackages([])
    try {
      const parser = new RuleBasedParser()
      const output = parser.parse(message, bank)
      setPackages(output)
    } catch (err) {
      alert('Parsing failed: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setParsing(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">WhatsApp Message Tester</h2>
        <p className="mt-2 text-gray-600">Paste a bank message, classify it, and parse into structured packages using the RuleBasedParser.</p>
      </div>

      {/* Initialization status */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-sm font-medium text-gray-700">Classifier Examples</span>
            {initStatus === 'loading' && <span className="text-yellow-600 text-sm">Initializing…</span>}
            {initStatus === 'ready' && <span className="text-green-600 text-sm">Ready ✓</span>}
            {initStatus === 'error' && <span className="text-red-600 text-sm">Failed ✗</span>}
          </div>
          {initError && (
            <div className="text-sm text-red-700">{initError}</div>
          )}
        </div>
      </div>

      {/* Input form */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bank Alias</label>
            <select
              value={bank}
              onChange={(e) => setBank(e.target.value)}
              className="w-full border rounded-md p-2"
            >
              <option>DBS</option>
              <option>HSBC</option>
              <option>OCBC</option>
              <option>Maybank</option>
              <option>SCB</option>
              <option>UOB</option>
              <option>Others</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full h-32 p-2 border rounded-md"
              placeholder="Paste WhatsApp message here…"
            />
          </div>
        </div>

        <div className="flex items-center space-x-3 mt-4">
          <button
            onClick={handleClassify}
            disabled={!canRun || initStatus !== 'ready'}
            className="btn-secondary disabled:bg-gray-200 disabled:cursor-not-allowed"
          >
            Classify
          </button>
          <button
            onClick={handleParse}
            disabled={!canRun}
            className="btn-primary disabled:bg-gray-200 disabled:cursor-not-allowed"
          >
            Parse with RuleBasedParser
          </button>
        </div>
      </div>

      {/* Classification result */}
      {classification && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-medium text-gray-900">Classification</h3>
            <span className="text-sm text-gray-600">Parser: {classification.suggestedParser}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <div className="text-sm text-gray-500">Primary Type</div>
              <div className="font-medium">{classification.primaryType}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Confidence</div>
              <div className="font-medium">{classification.confidence.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Structure Score</div>
              <div className="font-medium">{classification.structureScore.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Detected Patterns</div>
              <div className="font-medium">{classification.detectedPatterns?.length || 0}</div>
            </div>
          </div>

          <div className="mt-4">
            <details>
              <summary className="cursor-pointer text-sm text-blue-600">Show full classification JSON</summary>
              <pre className="mt-2 p-2 bg-gray-50 rounded text-sm overflow-x-auto">{JSON.stringify(classification, null, 2)}</pre>
            </details>
          </div>
        </div>
      )}

      {/* Parsing results */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-medium text-gray-900">Parsed Packages</h3>
          <div className="text-sm text-gray-600">
            {parsing ? 'Parsing…' : `${packages.length} result(s)`}
          </div>
        </div>
        {packages.length === 0 ? (
          <div className="text-sm text-gray-500">No results yet. Paste a message and click Parse.</div>
        ) : (
          <div className="space-y-3">
            {packages.slice(0, 10).map((pkg, idx) => (
              <details key={idx} className="border rounded-md p-3">
                <summary className="cursor-pointer text-sm">
                  <span className="text-blue-700 font-mono">{pkg.extractedData?.packageName || pkg.extractedData?.name || 'Package'}</span>
                  <span className="ml-3 text-gray-500">confidence {pkg.confidence}</span>
                </summary>
                <pre className="mt-2 p-2 bg-gray-50 rounded text-sm overflow-x-auto">{JSON.stringify(pkg, null, 2)}</pre>
              </details>
            ))}
            {packages.length > 10 && (
              <div className="text-sm text-gray-500">Showing first 10 of {packages.length} results.</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default MessageTester
