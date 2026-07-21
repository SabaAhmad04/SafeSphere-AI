import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import LandingPage from './pages/LandingPage.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import PlantMap from './pages/PlantMap.jsx';
import RiskIntelligence from './pages/RiskIntelligence.jsx';
import PermitManagement from './pages/PermitManagement.jsx';
import IoTSimulator from './pages/IoTSimulator.jsx';
import AICopilot from './pages/AICopilot.jsx';
import EmergencyResponse from './pages/EmergencyResponse.jsx';
import WhatIfSimulator from './pages/WhatIfSimulator.jsx';
import IncidentIntelligence from './pages/IncidentIntelligence.jsx';
import Compliance from './pages/Compliance.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';
import Metrics from './pages/Metrics.jsx';
import AppLayout from './components/layout/AppLayout.jsx';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="text-command-accent animate-pulse">Loading SafeSphere AI...</div></div>;
  return isAuthenticated ? children : <Navigate to="/login" />;
};

function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="text-command-accent animate-pulse">Loading SafeSphere AI...</div></div>;
  return isAuthenticated ? <Navigate to="/dashboard" /> : children;
}

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="map" element={<PlantMap />} />
              <Route path="risks" element={<RiskIntelligence />} />
              <Route path="permits" element={<PermitManagement />} />
              <Route path="simulator" element={<IoTSimulator />} />
              <Route path="copilot" element={<AICopilot />} />
              <Route path="emergency" element={<EmergencyResponse />} />
              <Route path="what-if" element={<WhatIfSimulator />} />
              <Route path="incidents" element={<IncidentIntelligence />} />
              <Route path="compliance" element={<Compliance />} />
              <Route path="reports" element={<Reports />} />
              <Route path="metrics" element={<Metrics />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
