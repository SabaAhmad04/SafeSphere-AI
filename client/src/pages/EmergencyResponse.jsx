import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext.jsx';
import { dataAPI } from '../services/api.js';
import { Siren, AlertTriangle, Users, FileCheck, Shield, Clock, CheckCircle, Radio, MapPin, Brain, FileText } from 'lucide-react';

export default function EmergencyResponse() {
  const [emergencies, setEmergencies] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [permits, setPermits] = useState([]);
  const { on, emergencyAlert, liveEvents } = useSocket();

  useEffect(() => {
    dataAPI.getWorkers().then(r => setWorkers(r.data)).catch(() => {});
    dataAPI.getPermits().then(r => setPermits(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const unsub1 = on('alert:critical', (data) => {
      setAlerts(prev => [data, ...prev].slice(0, 20));
      setEmergencies(prev => [data, ...prev].slice(0, 10));
    });
    const unsub2 = on('emergency:activated', (data) => {
      setAlerts(prev => [{ alert: { title: `EMERGENCY: Zone ${data.zoneCode}`, message: `Emergency type: ${data.type}. ${data.workers?.length || 0} workers affected.`, severity: 'emergency' }, emergency: data }, ...prev].slice(0, 20));
    });
    return () => { unsub1(); unsub2(); };
  }, [on]);

  const evacuatingWorkers = workers.filter(w => w.status === 'evacuating' || w.status === 'at_risk');
  const suspendedPermits = permits.filter(p => p.status === 'suspended');
  const emergencyEvents = liveEvents.filter(e => e.type === 'emergency' || e.type === 'emergency_activated' || e.type === 'evacuation');

  const responseProtocol = [
    { step: 'Detect compound risk', icon: Brain, active: alerts.length > 0 },
    { step: 'Activate emergency alert', icon: Siren, active: alerts.length > 0 },
    { step: 'Identify workers in zone', icon: Users, active: evacuatingWorkers.length > 0 },
    { step: 'Suspend dangerous permits', icon: FileCheck, active: suspendedPermits.length > 0 },
    { step: 'Notify safety officers', icon: Shield, active: alerts.length > 0 },
    { step: 'Initiate evacuation', icon: MapPin, active: evacuatingWorkers.some(w => w.status === 'evacuating') },
    { step: 'Preserve sensor timeline', icon: Clock, active: alerts.length > 0 },
    { step: 'Generate incident report', icon: FileText, active: alerts.length > 2 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Emergency Response Center</h1>
        <p className="text-sm text-command-muted">Emergency alert management and response coordination</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="stat-card"><Siren className="w-5 h-5 text-red-400" /><span className="text-xl font-bold text-red-400">{emergencies.length}</span><span className="text-[10px] text-command-muted">Active Emergencies</span></div>
        <div className="stat-card"><AlertTriangle className="w-5 h-5 text-orange-400" /><span className="text-xl font-bold text-orange-400">{alerts.length}</span><span className="text-[10px] text-command-muted">Critical Alerts</span></div>
        <div className="stat-card"><Users className="w-5 h-5 text-yellow-400" /><span className="text-xl font-bold text-yellow-400">{evacuatingWorkers.length}</span><span className="text-[10px] text-command-muted">Workers at Risk</span></div>
        <div className="stat-card"><FileCheck className="w-5 h-5 text-blue-400" /><span className="text-xl font-bold text-blue-400">{suspendedPermits.length}</span><span className="text-[10px] text-command-muted">Permits Suspended</span></div>
      </div>

      {emergencyAlert && (
        <div className="card bg-red-500/10 border-red-500/30 zone-pulse-critical">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
              <Siren className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-red-400">ACTIVE EMERGENCY</h3>
              <p className="text-sm text-command-text">{emergencyAlert.alert?.title}</p>
              <p className="text-xs text-command-muted">{emergencyAlert.alert?.message}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="bg-command-bg rounded p-2 text-center">
              <p className="text-xs text-command-muted">Zone</p>
              <p className="text-sm font-bold text-white">{emergencyAlert.emergency?.zoneCode}</p>
            </div>
            <div className="bg-command-bg rounded p-2 text-center">
              <p className="text-xs text-command-muted">Workers Affected</p>
              <p className="text-sm font-bold text-yellow-400">{emergencyAlert.emergency?.affectedWorkers}</p>
            </div>
            <div className="bg-command-bg rounded p-2 text-center">
              <p className="text-xs text-command-muted">Permits Suspended</p>
              <p className="text-sm font-bold text-red-400">{emergencyAlert.emergency?.suspendedPermits}</p>
            </div>
          </div>
        </div>
      )}

      {evacuatingWorkers.length > 0 && (
        <div className="card bg-yellow-500/10 border-yellow-500/20">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Users className="w-4 h-4 text-yellow-400" /> Workers Requiring Attention</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {evacuatingWorkers.map(w => (
              <div key={w._id} className="flex items-center gap-3 p-2 bg-command-bg rounded text-xs">
                <div className={`w-2 h-2 rounded-full ${w.status === 'evacuating' ? 'bg-red-400 animate-pulse' : 'bg-yellow-400'}`} />
                <div className="flex-1">
                  <p className="text-command-text">{w.name}</p>
                  <p className="text-command-muted">{w.employeeId} — {w.role}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] ${w.status === 'evacuating' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{w.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><Shield className="w-4 h-4 text-command-accent" /> Response Protocol</h3>
          <div className="space-y-3">
            {responseProtocol.map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-xs">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${item.active ? 'bg-green-500/20 text-green-400' : 'bg-command-accent/20 text-command-accent'}`}>
                  {item.active ? <CheckCircle className="w-3.5 h-3.5" /> : i + 1}
                </div>
                <span className={`${item.active ? 'text-green-400' : 'text-command-text'}`}>{item.step}</span>
                {item.active && <CheckCircle className="w-3.5 h-3.5 text-green-400 ml-auto" />}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><Radio className="w-4 h-4 text-command-accent" /> Emergency Activity Log</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {alerts.length === 0 && emergencyEvents.length === 0 ? (
              <div className="text-center py-8">
                <Shield className="w-8 h-8 text-green-400 mx-auto mb-2" />
                <p className="text-command-muted text-xs">No active emergencies</p>
                <p className="text-command-muted text-[10px]">All systems operating normally</p>
              </div>
            ) : (
              [...alerts.map((a, i) => ({ ...a, _key: `alert-${i}` })), ...emergencyEvents.map((e, i) => ({ _key: `event-${i}`, alert: { title: e.message || 'System Event', severity: 'info' }, emergency: e }))]
                .slice(0, 15)
                .map((item) => (
                  <div key={item._key} className={`p-3 rounded text-xs ${item.alert?.severity === 'emergency' ? 'bg-red-500/10 border border-red-500/20' : 'bg-command-bg'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className={`w-3.5 h-3.5 ${item.alert?.severity === 'emergency' ? 'text-red-400' : 'text-command-muted'}`} />
                      <span className="font-semibold text-white">{item.alert?.title}</span>
                    </div>
                    <p className="text-command-muted">{item.alert?.message}</p>
                    <p className="text-command-muted mt-1">Simulated action — {item.emergency?.zoneCode || 'System'}</p>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
