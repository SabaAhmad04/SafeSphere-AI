import { useState, useEffect } from 'react';
import { dataAPI } from '../services/api.js';
import { BarChart3, TrendingUp, Clock, Shield, Zap, AlertTriangle, Users, Brain, Target, Award } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'];

export default function Metrics() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dataAPI.getMetrics()
      .then(r => { setMetrics(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-command-accent animate-pulse">Loading Impact Metrics...</div></div>;
  if (!metrics) return <div className="text-center text-command-muted py-20">Failed to load metrics</div>;

  const riskTypeData = metrics.riskByType?.map(r => ({
    name: r._id.replace(/_/g, ' '),
    count: r.count,
    avgScore: Math.round(r.avgScore || 0),
  })) || [];

  const riskZoneData = metrics.riskByZone?.map(r => ({
    name: r._id,
    count: r.count,
    avgScore: Math.round(r.avgScore || 0),
  })) || [];

  const comparisonData = [
    { name: 'Traditional\nSingle-Sensor', leadTime: 25, detection: 'Individual threshold only', color: '#ef4444' },
    { name: 'SafeSphere AI\nCompound Detection', leadTime: 8, detection: 'Multi-signal correlation', color: '#22c55e' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Impact & Metrics</h1>
        <p className="text-sm text-command-muted">SafeSphere AI performance metrics and value demonstration</p>
      </div>

      <div className="card bg-gradient-to-r from-green-500/10 to-blue-500/10 border-green-500/20">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
            <Award className="w-7 h-7 text-green-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Key Innovation</h3>
            <p className="text-sm text-command-text">Single sensors detect hazards. <span className="text-green-400 font-semibold">SafeSphere AI detects situations.</span></p>
            <p className="text-xs text-command-muted mt-1">By correlating weak signals across multiple systems, we predict compound industrial risks before accidents occur.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <MetricCard icon={Brain} label="Compound Risks Detected" value={metrics.compoundRisksDetected} color="text-purple-400" />
        <MetricCard icon={Shield} label="Prevented Incidents" value={metrics.preventedIncidents} color="text-green-400" />
        <MetricCard icon={AlertTriangle} label="Near Misses Identified" value={metrics.nearMisses} color="text-yellow-400" />
        <MetricCard icon={Clock} label="Avg Prediction Lead Time" value={`${metrics.avgPredictionLeadTime} min`} color="text-blue-400" />
        <MetricCard icon={Zap} label="Critical Risks" value={metrics.criticalRisks} color="text-red-400" />
        <MetricCard icon={Users} label="Workers Protected" value="8" color="text-orange-400" subtext="in demo scenario" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-command-accent" />
            Detection Lead Time Comparison
          </h3>
          <p className="text-xs text-command-muted mb-4">How much earlier SafeSphere AI detects risks vs. traditional systems</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#64748b" fontSize={10} label={{ value: 'Minutes after onset', position: 'bottom', fontSize: 10 }} />
                <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={10} width={100} />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="leadTime" radius={[0, 4, 4, 0]}>
                  {comparisonData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 bg-green-500/10 rounded-lg p-3 text-center">
            <p className="text-sm font-bold text-green-400">{metrics.leadTimeImprovement}</p>
            <p className="text-xs text-command-muted">Earlier detection = more time to prevent incidents</p>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-command-accent" />
            Risk Reduction with AI Intervention
          </h3>
          <p className="text-xs text-command-muted mb-4">Projected risk reduction when AI recommendations are followed</p>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-command-muted">Without intervention</span>
                  <span className="text-red-400 font-bold">Escalating</span>
                </div>
                <div className="h-3 bg-command-bg rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-full" style={{ width: '90%' }} />
                </div>
                <p className="text-[10px] text-command-muted mt-1">Risk continues to escalate — potential incident within 30 minutes</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-command-muted">With AI intervention</span>
                  <span className="text-green-400 font-bold">{metrics.riskReductionWithAI}</span>
                </div>
                <div className="h-3 bg-command-bg rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-green-500 to-green-600 rounded-full" style={{ width: '28%' }} />
                </div>
                <p className="text-[10px] text-command-muted mt-1">Risk decreases to safe levels within 20 minutes</p>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="bg-command-bg rounded p-2 text-center">
              <p className="text-[10px] text-command-muted">Single-Sensor Baseline</p>
              <p className="text-sm font-bold text-red-400">{metrics.singleSensorBaseline}</p>
            </div>
            <div className="bg-command-bg rounded p-2 text-center">
              <p className="text-[10px] text-command-muted">SafeSphere AI</p>
              <p className="text-sm font-bold text-green-400">{metrics.safeSphereDetection}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-command-accent" />
            Risk Types Detected
          </h3>
          <div className="h-48">
            {riskTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskTypeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={9} angle={-20} textAnchor="end" height={50} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="count" name="Count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-command-muted text-xs">No risk data yet</div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <Target className="w-4 h-4 text-command-accent" />
            Risks by Zone
          </h3>
          <div className="h-48">
            {riskZoneData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskZoneData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="count" name="Risks Detected" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-command-muted text-xs">No zone data yet</div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4 text-command-accent" />
          Traditional vs. SafeSphere AI — Detection Comparison
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-command-border">
                <th className="text-left py-3 px-4 text-command-muted font-medium">Metric</th>
                <th className="text-center py-3 px-4 text-red-400 font-medium">Traditional Single-Sensor</th>
                <th className="text-center py-3 px-4 text-green-400 font-medium">SafeSphere AI</th>
                <th className="text-center py-3 px-4 text-command-accent font-medium">Improvement</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-command-border/50">
                <td className="py-3 px-4 text-command-text">Detection Method</td>
                <td className="py-3 px-4 text-center text-command-muted">Individual sensor threshold</td>
                <td className="py-3 px-4 text-center text-command-muted">Multi-signal compound analysis</td>
                <td className="py-3 px-4 text-center text-green-400 font-semibold">Contextual awareness</td>
              </tr>
              <tr className="border-b border-command-border/50">
                <td className="py-3 px-4 text-command-text">Time to Detection</td>
                <td className="py-3 px-4 text-center text-red-400 font-bold">T+25 minutes</td>
                <td className="py-3 px-4 text-center text-green-400 font-bold">T+8 minutes</td>
                <td className="py-3 px-4 text-center text-green-400 font-semibold">17 min earlier</td>
              </tr>
              <tr className="border-b border-command-border/50">
                <td className="py-3 px-4 text-command-text">False Negatives</td>
                <td className="py-3 px-4 text-center text-red-400">High (below-threshold events missed)</td>
                <td className="py-3 px-4 text-center text-green-400">Low (compound patterns detected)</td>
                <td className="py-3 px-4 text-center text-green-400 font-semibold">Significant reduction</td>
              </tr>
              <tr className="border-b border-command-border/50">
                <td className="py-3 px-4 text-command-text">Root Cause Visibility</td>
                <td className="py-3 px-4 text-center text-command-muted">Single sensor alert</td>
                <td className="py-3 px-4 text-center text-command-muted">Full contributing factor breakdown</td>
                <td className="py-3 px-4 text-center text-green-400 font-semibold">Complete picture</td>
              </tr>
              <tr className="border-b border-command-border/50">
                <td className="py-3 px-4 text-command-text">Automated Response</td>
                <td className="py-3 px-4 text-center text-command-muted">Manual investigation required</td>
                <td className="py-3 px-4 text-center text-command-muted">Auto-suspend permits, evacuate, notify</td>
                <td className="py-3 px-4 text-center text-green-400 font-semibold">Immediate action</td>
              </tr>
              <tr>
                <td className="py-3 px-4 text-command-text">Risk Projection</td>
                <td className="py-3 px-4 text-center text-command-muted">Not available</td>
                <td className="py-3 px-4 text-center text-command-muted">With/without intervention timelines</td>
                <td className="py-3 px-4 text-center text-green-400 font-semibold">Predictive capability</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="card bg-command-bg/50">
        <p className="text-xs text-command-muted text-center">
          <AlertTriangle className="w-3 h-3 inline mr-1" />
          All metrics are based on demo/simulated data for hackathon demonstration purposes.
          <br />In production, these metrics would be validated against real operational data.
        </p>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, color = 'text-command-text', subtext }) {
  return (
    <div className="stat-card">
      <Icon className={`w-5 h-5 ${color}`} />
      <span className={`text-xl font-bold ${color}`}>{value}</span>
      <span className="text-[10px] text-command-muted uppercase tracking-wide">{label}</span>
      {subtext && <span className="text-[9px] text-command-muted">({subtext})</span>}
    </div>
  );
}
