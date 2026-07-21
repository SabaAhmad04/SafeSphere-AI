import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext.jsx';
import { dataAPI } from '../services/api.js';
import { Shield, AlertTriangle, Users, HardHat, Thermometer, Activity, Cpu, Flame, Brain, TrendingUp, Eye, Radio, Zap, Clock } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const getRiskClass = (level) => {
  switch (level) {
    case 'critical': return 'risk-critical';
    case 'high': return 'risk-high';
    case 'moderate': return 'risk-moderate';
    default: return 'risk-safe';
  }
};

const getEventIcon = (type) => {
  switch (type) {
    case 'risk': return Brain;
    case 'emergency': return AlertTriangle;
    case 'emergency_activated': return Zap;
    case 'evacuation': return Users;
    case 'permit': return HardHat;
    case 'permit_flagged': return AlertTriangle;
    case 'worker': return Users;
    case 'maintenance': return Cpu;
    case 'demo': return Radio;
    default: return Radio;
  }
};

const getEventColor = (type) => {
  switch (type) {
    case 'risk': return 'text-orange-400';
    case 'emergency': return 'text-red-400';
    case 'emergency_activated': return 'text-red-400';
    case 'evacuation': return 'text-red-400';
    case 'permit': return 'text-green-400';
    case 'permit_flagged': return 'text-red-400';
    case 'worker': return 'text-blue-400';
    case 'maintenance': return 'text-yellow-400';
    case 'demo': return 'text-purple-400';
    default: return 'text-green-400';
  }
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { liveEvents, connected, riskUpdates, on } = useSocket();
  const navigate = useNavigate();

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await dataAPI.getDashboard();
      setData(res.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 15000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-command-accent animate-pulse text-lg">Loading Command Center...</div></div>;
  if (!data) return <div className="text-center text-command-muted py-20">Failed to load dashboard data</div>;

  const { overview, alerts, assets, recentPredictions, trend, zones } = data;

  const enrichedZones = zones?.map(z => {
    const update = riskUpdates[z.code];
    return {
      ...z,
      riskLevel: update?.riskLevel || z.riskLevel,
      riskScore: update?.riskScore || z.riskScore,
    };
  }) || zones;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Safety Command Center</h1>
          <p className="text-sm text-command-muted">Real-time industrial safety intelligence</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
            <span className="text-xs text-command-muted">{connected ? 'All systems online' : 'Reconnecting...'}</span>
          </div>
          <div className="text-xs text-command-muted bg-command-card px-3 py-1 rounded-lg">
            <Clock className="w-3 h-3 inline mr-1" />
            {new Date().toLocaleTimeString()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        <StatCard icon={Shield} label="Safety Score" value={`${overview.safetyScore}%`} color={overview.safetyScore >= 80 ? 'text-green-400' : overview.safetyScore >= 60 ? 'text-yellow-400' : 'text-red-400'} />
        <StatCard icon={Activity} label="Risk Level" value={overview.riskLevel.toUpperCase()} color={overview.riskLevel === 'critical' ? 'text-red-400' : overview.riskLevel === 'high' ? 'text-orange-400' : 'text-green-400'} />
        <StatCard icon={AlertTriangle} label="Critical Alerts" value={alerts.critical} color="text-red-400" pulse={alerts.critical > 0} />
        <StatCard icon={Users} label="Workers at Risk" value={assets.workersAtRisk} color="text-orange-400" />
        <StatCard icon={HardHat} label="Active Permits" value={assets.permitsActive} color="text-blue-400" />
        <StatCard icon={Cpu} label="Sensors Online" value={`${assets.sensorsOnline}/${assets.sensorsTotal}`} color="text-green-400" />
        <StatCard icon={Thermometer} label="Alarm Sensors" value={assets.alarmSensors} color={assets.alarmSensors > 0 ? 'text-red-400' : 'text-green-400'} />
        <StatCard icon={Flame} label="Maintenance" value={assets.maintenanceActive} color="text-yellow-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-command-accent" />
            <h3 className="font-semibold text-sm">Risk Trend (24h)</h3>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend.map(t => ({ time: t._id?.split(' ')[1] || '', score: Math.round(t.avgScore || 0), count: t.count || 0 }))}>
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="score" stroke="#ef4444" fill="url(#riskGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Eye className="w-4 h-4 text-command-accent" />
            <h3 className="font-semibold text-sm">Live Event Stream</h3>
          </div>
          <div className="h-56 overflow-y-auto space-y-1.5 pr-1">
            {liveEvents.length === 0 ? (
              <p className="text-command-muted text-xs text-center py-8">Waiting for events...</p>
            ) : (
              liveEvents.slice(0, 20).map((evt, i) => {
                const EventIcon = getEventIcon(evt.type);
                const eventColor = getEventColor(evt.type);
                return (
                  <div key={i} className={`flex items-start gap-2 text-xs p-2 rounded bg-command-bg/50 ${evt.type === 'emergency' || evt.type === 'emergency_activated' ? 'border border-red-500/20' : ''}`}>
                    <EventIcon className={`w-3.5 h-3.5 ${eventColor} mt-0.5 flex-shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-command-text truncate">
                        {evt.type === 'risk' && `Risk detected: ${evt.zone?.code} — Score: ${evt.zone?.riskScore}%`}
                        {evt.type === 'sensor' && `${evt.name}: ${evt.value}${evt.unit}`}
                        {evt.type === 'emergency' && evt.alert?.title}
                        {evt.type === 'emergency_activated' && `EMERGENCY: Zone ${evt.zoneCode}`}
                        {evt.type === 'evacuation' && `EVACUATION: Zone ${evt.zoneCode}`}
                        {evt.type === 'permit' && `Permit ${evt.permitNumber} activated`}
                        {evt.type === 'permit_flagged' && `Permit ${evt.permitNumber} SUSPENDED`}
                        {evt.type === 'worker' && `Worker ${evt.employeeId} → ${evt.status}`}
                        {evt.type === 'maintenance' && `Maintenance started: ${evt.equipmentCode}`}
                        {evt.type === 'demo' && evt.message}
                      </p>
                      <p className="text-command-muted">
                        {evt.time?.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm flex items-center gap-2"><Brain className="w-4 h-4 text-command-accent" /> Recent AI Predictions</h3>
            <button onClick={() => navigate('/risks')} className="text-xs text-command-accent hover:underline">View All</button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {recentPredictions.length === 0 ? (
              <p className="text-command-muted text-xs text-center py-8">No recent predictions</p>
            ) : (
              recentPredictions.map((pred, i) => (
                <div key={i} className="flex items-center gap-3 p-2 rounded bg-command-bg/50 text-xs">
                  <span className={`risk-badge ${getRiskClass(pred.severity)}`}>{pred.severity}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-command-text truncate">{pred.riskType.replace(/_/g, ' ')}</p>
                    <p className="text-command-muted">Zone {pred.zoneCode} — Score: {pred.riskScore}%</p>
                  </div>
                  <span className="text-command-muted">{new Date(pred.detectedAt).toLocaleTimeString()}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm flex items-center gap-2"><Activity className="w-4 h-4 text-command-accent" /> Zone Risk Status</h3>
            <button onClick={() => navigate('/map')} className="text-xs text-command-accent hover:underline">Plant Map</button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {enrichedZones?.map((zone, i) => (
              <div key={i} className="flex items-center gap-3 p-2 rounded bg-command-bg/50 text-xs cursor-pointer hover:bg-command-card transition-colors" onClick={() => navigate('/map')}>
                <div className={`w-3 h-3 rounded-full ${zone.riskLevel === 'critical' ? 'bg-red-500 zone-pulse-critical' : zone.riskLevel === 'high' ? 'bg-orange-500' : zone.riskLevel === 'moderate' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                <div className="flex-1">
                  <p className="text-command-text">{zone.name}</p>
                  <p className="text-command-muted">{zone.code} — {zone.type}</p>
                </div>
                <span className={`risk-badge ${getRiskClass(zone.riskLevel)}`}>{zone.riskScore}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color = 'text-command-text', pulse }) {
  return (
    <div className="stat-card group">
      <div className="flex items-center gap-2 mb-1">
        <Icon className={`w-4 h-4 ${color}`} />
        <span className="text-[10px] text-command-muted uppercase tracking-wide">{label}</span>
      </div>
      <p className={`text-xl font-bold ${color} ${pulse ? 'animate-pulse' : ''}`}>{value}</p>
    </div>
  );
}
