import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext.jsx';
import { Cpu, Play, Square, Zap, AlertTriangle, Radio } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const SENSOR_COLORS = {
  methane: '#ef4444', co: '#f97316', h2s: '#eab308', oxygen: '#22c55e',
  temperature: '#f59e0b', pressure: '#3b82f6', smoke: '#a855f7', co2: '#6366f1', humidity: '#06b6d4',
};

const SENSOR_ICONS = {
  methane: '🔥', co: '💨', h2s: '☠️', oxygen: '🫁',
  temperature: '🌡️', pressure: '🔵', smoke: '🌫️', co2: '💨', humidity: '💧',
};

export default function IoTSimulator() {
  const [sensors, setSensors] = useState({});
  const [simRunning, setSimRunning] = useState(false);
  const [simMode, setSimMode] = useState('normal');
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoStep, setDemoStep] = useState(null);
  const [history, setHistory] = useState([]);
  const { sensorData, on, emit } = useSocket();

  useEffect(() => {
    const unsub = on('sensor:update', (data) => {
      setSensors(prev => ({ ...prev, [data.code]: data }));
      setHistory(prev => [...prev, { time: new Date().toLocaleTimeString(), ...data }].slice(-60));
    });
    return unsub;
  }, [on]);

  useEffect(() => {
    const unsub1 = on('simulator:status', (data) => {
      setSimRunning(data.running ?? simRunning);
      if (data.mode) setSimMode(data.mode);
    });
    const unsub2 = on('demo:step', (data) => { setDemoStep(data); setDemoRunning(true); });
    const unsub3 = on('demo:complete', () => { setDemoStep(null); setDemoRunning(false); setSimMode('normal'); });
    return () => { unsub1(); unsub2(); unsub3(); };
  }, [on]);

  const startSim = (mode) => { emit('simulator:start', { mode, interval: 2000 }); setSimRunning(true); setSimMode(mode); };
  const stopSim = () => { emit('simulator:stop'); setSimRunning(false); };
  const runDemo = () => { emit('demo:start'); };

  const sensorList = Object.values(sensors);
  const chartData = history.slice(-30).map((h, i) => ({ i, methane: h.type === 'methane' ? h.value : undefined, temperature: h.type === 'temperature' ? h.value : undefined, co: h.type === 'co' ? h.value : undefined }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">IoT / SCADA Simulator</h1>
        <p className="text-sm text-command-muted">Real-time sensor data simulation for plant zones</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex gap-2">
          <button onClick={() => startSim('normal')} className={`btn-primary text-xs ${simMode === 'normal' && simRunning ? 'ring-2 ring-green-400' : ''}`}><Radio className="w-3.5 h-3.5 inline mr-1" />Normal</button>
          <button onClick={() => startSim('warning')} className={`btn-primary text-xs ${simMode === 'warning' && simRunning ? 'ring-2 ring-yellow-400' : ''}`}><AlertTriangle className="w-3.5 h-3.5 inline mr-1" />Warning</button>
          <button onClick={() => startSim('critical')} className={`btn-primary text-xs ${simMode === 'critical' && simRunning ? 'ring-2 ring-red-400' : ''}`}><Zap className="w-3.5 h-3.5 inline mr-1" />Critical</button>
        </div>
        <button onClick={stopSim} disabled={!simRunning} className="btn-danger text-xs"><Square className="w-3.5 h-3.5 inline mr-1" />Stop</button>
        <button onClick={runDemo} disabled={demoRunning} className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-lg text-xs transition-colors disabled:opacity-50">
          {demoRunning ? '🔄 Demo Running...' : '🎬 Run Demo Scenario'}
        </button>
      </div>

      {demoStep && (
        <div className="card bg-purple-500/10 border-purple-500/30">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center animate-pulse">
              <Zap className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-purple-400">Demo Scenario — Step {demoStep.phase + 1}/{demoStep.total}</p>
              <p className="text-xs text-command-muted">{demoStep.message}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card">
          <h3 className="font-semibold text-sm mb-4">Live Sensor Feed</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="i" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="methane" stroke="#ef4444" fill="#ef444433" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="temperature" stroke="#f59e0b" fill="#f59e0b33" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-sm mb-4">Active Sensors</h3>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {sensorList.length === 0 ? (
              <p className="text-command-muted text-xs text-center py-8">Waiting for sensor data...</p>
            ) : (
              sensorList.map((s) => (
                <div key={s.code} className={`flex items-center gap-3 p-2 rounded text-xs ${s.status === 'alarm' ? 'bg-red-500/10 border border-red-500/20' : 'bg-command-bg/50'}`}>
                  <span className="text-base">{SENSOR_ICONS[s.type] || '📊'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-command-text truncate">{s.name}</p>
                    <p className="text-command-muted">{s.zoneCode} — {s.type}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${s.status === 'alarm' ? 'text-red-400' : s.status === 'warning' ? 'text-yellow-400' : 'text-green-400'}`}>{s.value}{s.unit}</p>
                    <p className="text-command-muted">{s.status}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
