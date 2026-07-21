import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext.jsx';
import { dataAPI } from '../services/api.js';
import { Brain, AlertTriangle, TrendingUp, ChevronDown, ChevronUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const getRiskClass = (level) => {
  switch (level) { case 'critical': return 'risk-critical'; case 'high': return 'risk-high'; case 'moderate': return 'risk-moderate'; default: return 'risk-safe'; }
};

export default function RiskIntelligence() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const { riskUpdates, on } = useSocket();

  useEffect(() => {
    dataAPI.getPredictions().then(r => { setPredictions(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const unsub = on('risk:detected', (data) => {
      setPredictions(prev => [data.prediction, ...prev].slice(0, 50));
    });
    return unsub;
  }, [on]);

  const typeDistribution = predictions.reduce((acc, p) => {
    acc[p.riskType] = (acc[p.riskType] || 0) + 1;
    return acc;
  }, {});
  const chartData = Object.entries(typeDistribution).map(([name, count]) => ({ name: name.replace(/_/g, ' '), count }));

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-command-accent animate-pulse">Loading Risk Intelligence...</div></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Risk Intelligence</h1>
        <p className="text-sm text-command-muted">Compound risk predictions and analysis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><Brain className="w-4 h-4 text-command-accent" /> Risk Type Distribution</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} angle={-30} textAnchor="end" height={60} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3 className="font-semibold text-sm mb-4">Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-xs"><span className="text-command-muted">Total Predictions</span><span className="text-white font-bold">{predictions.length}</span></div>
            <div className="flex justify-between text-xs"><span className="text-command-muted">Critical</span><span className="text-red-400 font-bold">{predictions.filter(p => p.severity === 'critical').length}</span></div>
            <div className="flex justify-between text-xs"><span className="text-command-muted">High</span><span className="text-orange-400 font-bold">{predictions.filter(p => p.severity === 'high').length}</span></div>
            <div className="flex justify-between text-xs"><span className="text-command-muted">Moderate</span><span className="text-yellow-400 font-bold">{predictions.filter(p => p.severity === 'moderate').length}</span></div>
            <div className="flex justify-between text-xs"><span className="text-command-muted">Avg Score</span><span className="text-white font-bold">{predictions.length ? Math.round(predictions.reduce((s, p) => s + p.riskScore, 0) / predictions.length) : 0}%</span></div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {predictions.map((pred, i) => (
          <div key={pred._id || i} className="card cursor-pointer" onClick={() => setExpandedId(expandedId === pred._id ? null : pred._id)}>
            <div className="flex items-center gap-4">
              <span className={`risk-badge ${getRiskClass(pred.severity)}`}>{pred.severity}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">{pred.riskType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
                <p className="text-xs text-command-muted">Zone {pred.zoneCode} — Score: {pred.riskScore}% — {new Date(pred.detectedAt).toLocaleString()}</p>
              </div>
              {expandedId === pred._id ? <ChevronUp className="w-4 h-4 text-command-muted" /> : <ChevronDown className="w-4 h-4 text-command-muted" />}
            </div>
            {expandedId === pred._id && (
              <div className="mt-4 pt-4 border-t border-command-border space-y-3">
                <div>
                  <h4 className="text-xs font-semibold text-command-accent mb-2">Contributing Factors</h4>
                  {pred.contributingFactors?.map((f, j) => (
                    <div key={j} className="flex items-center gap-3 text-xs mb-1.5">
                      <div className="w-24">
                        <div className="h-1.5 bg-command-bg rounded-full overflow-hidden">
                          <div className="h-full bg-command-accent rounded-full" style={{ width: `${Math.min(100, f.weight * 2.5)}%` }} />
                        </div>
                      </div>
                      <span className="text-command-muted">+{f.weight}%</span>
                      <span className="text-command-text">{f.factor}</span>
                    </div>
                  ))}
                </div>
                {pred.explanation && (
                  <div>
                    <h4 className="text-xs font-semibold text-command-accent mb-1">AI Explanation</h4>
                    <pre className="text-xs text-command-muted whitespace-pre-wrap bg-command-bg rounded p-2">{pred.explanation}</pre>
                  </div>
                )}
                {pred.recommendedActions?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-command-accent mb-1">Recommended Actions</h4>
                    {pred.recommendedActions.map((a, j) => (
                      <p key={j} className="text-xs text-command-muted mb-1">{j + 1}. {a}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
