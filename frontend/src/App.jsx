import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import LiveCallBanner from './components/LiveCallBanner'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import Calls from './pages/Calls'
import Campaigns from './pages/Campaigns'
import Settings from './pages/Settings'
import './styles/globals.css'

export default function App() {
  return (
    <BrowserRouter>
      <div style={{ display: 'flex' }}>
        <Navbar />
        <main style={{ marginLeft: 220, flex: 1, minHeight: '100vh' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/calls" element={<Calls />} />
            <Route path="/campaigns" element={<Campaigns />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
        <LiveCallBanner />
      </div>
    </BrowserRouter>
  )
}