import React, { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import Dashboard from '../pages/Dashboard'
import FieldMapping from '../pages/FieldMapping'
import PackageManager from '../pages/PackageManager'
import ConflictResolution from '../pages/ConflictResolution'
import BatchPreview from '../pages/BatchPreview'
import PackageHistory from '../pages/PackageHistory'
import ConfigurationManager from '../pages/ConfigurationManager'
import WorkflowDemo from '../pages/WorkflowDemo'
import MessageTester from '../pages/MessageTester'
import './App.css'

interface AppProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any
}

const AppContent: React.FC = () => {
  const location = useLocation()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900">
              📊 Schema Inspector
            </h1>
            <nav className="flex space-x-4">
              <Link
                to="/"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                📊 Dashboard
              </Link>

              <Link
                to="/workflow"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/workflow' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                🔄 Unified Workflow
              </Link>

              <Link
                to="/mapping"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/mapping' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                🔗 Field Mapping
              </Link>
              <Link
                to="/packages"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/packages' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                📦 Package Manager
              </Link>
              <Link
                to="/conflicts"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/conflicts' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                ⚠️ Conflicts
              </Link>
              <Link
                to="/batch"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/batch' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                📋 Batch Preview
              </Link>
              <Link
                to="/history"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/history' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                📚 History
              </Link>
              <Link
                to="/config"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/config' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                ⚙️ Config
              </Link>
              <Link
                to="/tester"
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  location.pathname === '/tester' ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                🧪 Tester
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/workflow" element={<WorkflowDemo />} />
          <Route path="/mapping" element={<FieldMapping />} />
          <Route path="/packages" element={<PackageManager />} />
          <Route path="/conflicts" element={<ConflictResolution />} />
          <Route path="/batch" element={<BatchPreview />} />
          <Route path="/history" element={<PackageHistory />} />
          <Route path="/config" element={<ConfigurationManager />} />
          <Route path="/tester" element={<MessageTester />} />
        </Routes>
      </main>
    </div>
  )
}

const App: React.FC<AppProps> = () => {
  useEffect(() => {
    document.title = 'Schema Inspector - Package Browser'
  }, [])

  return (
    <Router>
      <AppContent />
    </Router>
  )
}

export default App
