import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext.jsx';
import { dataAPI } from '../services/api.js';
import { FlaskConical, TrendingUp, TrendingDown, AlertTriangle, Shield, Zap, Play, RefreshCw } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';

export default function WhatIfSimulator() {
  const [predictions, setPredictions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const { on } = useSocket();

  useEffect(() => {
    dataAPI.getPredictions().then(r => { setPredictions(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const unsub = on('risk:detected', (data) => {
      setPredictions(prev => [data.prediction, ...prev].slice(0, 50));
    });
    return unsub;
  }, [on]);

  const activeRisk = selected || predictions.find(p => p.severity === 'critical' || p.severity === 'high') || predictions[0];

  const runSimulation = async () => {
    if (!activeRisk) return;
    setSimulating(true);
    try {
      const res = await dataAPI.simulateWhatIf({ predictionId: activeRisk._id });
      setSimulationResult(res.data);
    } catch (err) {
      console.error('Simulation error:', err);
      const timeline = activeRisk.predictedTimeline;
      if (timeline) {
        setSimulationResult({
          prediction: { riskType: activeRisk.riskType, riskScore: activeRisk.riskScore, zoneCode: activeRisk.zoneCode, severity: activeRisk.severity },
          simulation: {
            withoutIntervention: timeline.withoutIntervention,
            withIntervention: timeline.withIntervention,
            currentRisk: timeline.currentRisk,
            recommendedInterventions: activeRisk.recommendedActions || [],
            riskReduction: Math.max(0, activeRisk.riskScore - (timeline.withIntervention[timeline.withIntervention.length - 1]?.projectedRisk || 0)),
          },
        });
      }
    }
    setSimulating(false);
  };

  useEffect(() => {
    if (activeRisk && !simulationResult) {
      runSimulation();
    }
  }, [activeRisk?._id]);

  const timeline = simulationResult?.simulation;
  const chartData = timeline
    ? timeline.withoutIntervention.map((w, i) => ({
        time: `${w.timeMinutes}m`,
        'No Intervention': w.projectedRisk,
        'With AI Intervention': timeline.withIntervention[i]?.projectedRisk || 0,
        'Current Risk': timeline.currentRisk,
      }))
    : activeRisk?.predictedTimeline
      ? activeRisk.predictedTimeline.withoutIntervention.map((w, i) => ({
          time: `${w.timeMinutes}m`,
          'No Intervention': w.projectedRisk,
          'With AI Intervention': activeRisk.predictedTimeline.withIntervention[i]?.projectedRisk || 0,
          'Current Risk': activeRisk.predictedTimeline.currentRisk,
        }))
      : [];

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-command-accent animate-pulse">Loading What-If Simulator...</div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">What-If Simulator</h1>
          <p className="text-sm text-command-muted">See what happens without intervention vs. with AI-recommended actions</p>
        </div>
        {activeRisk && (
          <button onClick={runSimulation} disabled={simulating} className="btn-primary text-xs">
            <RefreshCw className={`w-3.5 h-3.5 inline mr-1 ${simulating ? 'animate-spin' : ''}`} />
            {simulating ? 'Simulating...' : 'Re-simulate'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card">
          <h3 className="font-semibold text-sm mb-3">Select Risk Scenario</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {predictions.length === 0 ? (
              <p className="text-command-muted text-xs text-center py-8">No risk predictions available. Start the IoT simulator to generate scenarios.</p>
            ) : (
              predictions.slice(0, 10).map((pred) => (
                <button
                  key={pred._id}
                  onClick={() => { setSelected(pred); setSimulationResult(null); }}
                  className={`w-full text-left p-3 rounded-lg text-xs transition-colors ${
                    activeRisk?._id === pred._id ? 'bg-command-accent/15 border border-command-accent/30' : 'bg-command-bg/50 hover:bg-command-bg border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`risk-badge ${pred.severity === 'critical' ? 'risk-critical' : pred.severity === 'high' ? 'risk-high' : 'risk-moderate'}`}>{pred.severity}</span>
                    <span className="text-command-text font-medium">{pred.riskType.replace(/_/g, ' ')}</span>
                  </div>
                  <p className="text-command-muted">Zone {pred.zoneCode} — Score: {pred.riskScore}%</p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-2 card">
          {activeRisk ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-purple-400" />
                    Projected Outcomes
                  </h3>
                  <p className="text-xs text-command-muted">Current Risk: {activeRisk.riskScore}% — {activeRisk.riskType.replace(/_/g, ' ')}</p>
                </div>
                <span className="text-[10px] text-command-muted bg-command-bg px-2 py-1 rounded">Simulated/Modelled Projections</span>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} />
                    <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <ReferenceLine y={80} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Critical', fill: '#ef4444', fontSize: 10 }} />
                    <ReferenceLine y={60} stroke="#f97316" strokeDasharray="3 3" label={{ value: 'High', fill: '#f97316', fontSize: 10 }} />
                    <Line type="monotone" dataKey="No Intervention" stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" dot={{ fill: '#ef4444' }} />
                    <Line type="monotone" dataKey="With AI Intervention" stroke="#22c55e" strokeWidth={2} dot={{ fill: '#22c55e' }} />
                    <Line type="monotone" dataKey="Current Risk" stroke="#3b82f6" strokeWidth={1} strokeDasharray="3 3" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="bg-red-500/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-red-400" />
                    <span className="text-xs font-semibold text-red-400">Without Intervention</span>
                  </div>
                  {timeline?.withoutIntervention.slice(0, 4).map((t, i) => (
                    <div key={i} className="flex justify-between text-xs mb-1">
                      <span className="text-command-muted">{t.timeMinutes} min</span>
                      <span className={`font-bold ${t.projectedRisk >= 80 ? 'text-red-400' : t.projectedRisk >= 60 ? 'text-orange-400' : 'text-yellow-400'}`}>{t.projectedRisk}%</span>
                    </div>
                  ))}
                  <p className="text-[10px] text-command-muted mt-2">Risk escalates without intervention — potential incident within 30 min</p>
                </div>
                <div className="bg-green-500/10 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingDown className="w-4 h-4 text-green-400" />
                    <span className="text-xs font-semibold text-green-400">With AI Intervention</span>
                  </div>
                  {timeline?.withIntervention.slice(0, 4).map((t, i) => (
                    <div key={i} className="flex justify-between text-xs mb-1">
                      <span className="text-command-muted">{t.timeMinutes} min</span>
                      <span className={`font-bold ${t.projectedRisk <= 20 ? 'text-green-400' : t.projectedRisk <= 40 ? 'text-yellow-400' : 'text-orange-400'}`}>{t.projectedRisk}%</span>
                    </div>
                  ))}
                  <p className="text-[10px] text-command-muted mt-2">Risk decreases with recommended actions — safe within 20 min</p>
                </div>
              </div>

              {timeline?.recommendedInterventions?.length > 0 && (
                <div className="mt-4 bg-command-bg rounded-lg p-3">
                  <h4 className="text-xs font-semibold text-command-accent mb-2 flex items-center gap-1"><Shield className="w-3 h-3" /> Recommended Interventions</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                    {timeline.recommendedInterventions.map((a, i) => (
                      <p key={i} className="text-xs text-command-muted flex items-start gap-1">
                        <Zap className="w-3 h-3 text-green-400 mt-0.5 flex-shrink-0" />
                        {a}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {simulationResult?.disclaimer && (
                <div className="mt-3 bg-command-bg/50 rounded p-2">
                  <p className="text-[10px] text-command-muted text-center">
                    <AlertTriangle className="w-3 h-3 inline mr-1" />
                    {simulationResult.disclaimer}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <FlaskConical className="w-12 h-12 text-command-muted mx-auto mb-3" />
              <p className="text-command-muted">Select a risk scenario to view projections</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
