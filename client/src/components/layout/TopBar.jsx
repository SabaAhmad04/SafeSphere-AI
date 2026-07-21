import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { Activity, Bell, Wifi, WifiOff, Menu, X, Shield, Radio } from 'lucide-react';

export default function TopBar({ onMenuToggle }) {
  const { user } = useAuth();
  const { connected, alerts, emergencyAlert, demoStep } = useSocket();
  const [showAlerts, setShowAlerts] = useState(false);

  const criticalAlerts = alerts.filter(a => a.severity === 'critical' || a.severity === 'emergency');

  return (
    <>
      <header className="h-14 bg-command-card border-b border-command-border flex items-center justify-between px-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onMenuToggle} className="md:hidden text-command-muted hover:text-white">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-green-400" />
            <span className="text-sm font-medium hidden sm:inline">Safety Command Center</span>
          </div>
          {demoStep && (
            <div className="flex items-center gap-2 bg-purple-500/15 border border-purple-500/30 rounded-lg px-3 py-1">
              <Radio className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
              <span className="text-xs text-purple-400 font-medium">Demo Active — Step {demoStep.phase + 1}/{demoStep.total}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            {connected ? (
              <><Wifi className="w-3.5 h-3.5 text-green-400" /><span className="text-green-400">LIVE</span></>
            ) : (
              <><WifiOff className="w-3.5 h-3.5 text-red-400" /><span className="text-red-400">OFFLINE</span></>
            )}
          </div>

          <div className="relative">
            <button onClick={() => setShowAlerts(!showAlerts)} className="relative p-2 rounded-lg hover:bg-white/5 transition-colors">
              <Bell className="w-4 h-4 text-command-muted" />
              {criticalAlerts.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-[10px] font-bold flex items-center justify-center text-white animate-pulse">
                  {criticalAlerts.length}
                </span>
              )}
            </button>
            {showAlerts && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-command-card border border-command-border rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto">
                <div className="p-3 border-b border-command-border flex items-center justify-between">
                  <span className="text-sm font-semibold">Alerts ({alerts.length})</span>
                  <button onClick={() => setShowAlerts(false)} className="text-command-muted hover:text-white"><X className="w-4 h-4" /></button>
                </div>
                {alerts.length === 0 ? (
                  <div className="p-4 text-center text-command-muted text-sm">No active alerts</div>
                ) : (
                  alerts.slice(0, 10).map((alert, i) => (
                    <div key={i} className={`p-3 border-b border-command-border ${alert.severity === 'emergency' ? 'bg-red-500/10 border-l-2 border-l-red-500' : alert.severity === 'critical' ? 'bg-red-500/5' : alert.severity === 'warning' ? 'bg-yellow-500/5' : ''}`}>
                      <div className="flex items-start justify-between">
                        <p className="text-xs font-medium">{alert.title}</p>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${alert.severity === 'emergency' ? 'bg-red-500/20 text-red-400' : alert.severity === 'critical' ? 'bg-red-500/20 text-red-400' : alert.severity === 'warning' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-blue-500/20 text-blue-400'}`}>{alert.severity}</span>
                      </div>
                      <p className="text-xs text-command-muted mt-1">{alert.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {emergencyAlert && (
        <div className="fixed inset-x-0 top-0 z-[60] bg-red-600 border-b-2 border-red-400 p-4 animate-slide-in shadow-2xl">
          <div className="max-w-4xl mx-auto flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center animate-pulse">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-white font-bold text-lg">EMERGENCY ALERT</p>
              <p className="text-red-100 text-sm">{emergencyAlert.alert?.title} — {emergencyAlert.alert?.message}</p>
            </div>
            <button onClick={() => setShowAlerts(true)} className="px-4 py-2 bg-white text-red-600 rounded-lg font-bold text-sm hover:bg-red-50">
              View Details
            </button>
          </div>
        </div>
      )}
    </>
  );
}
