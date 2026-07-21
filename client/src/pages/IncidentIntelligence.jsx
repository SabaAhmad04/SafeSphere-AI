import { useState, useEffect } from 'react';
import { dataAPI } from '../services/api.js';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';

const getRiskClass = (level) => {
  switch (level) { case 'critical': return 'risk-critical'; case 'high': return 'risk-high'; case 'moderate': return 'risk-moderate'; default: return 'risk-safe'; }
};

export default function IncidentIntelligence() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    dataAPI.getIncidents().then(r => { setIncidents(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? incidents : incidents.filter(i => i.type === filter);
  const typeCounts = incidents.reduce((acc, i) => { acc[i.type] = (acc[i.type] || 0) + 1; return acc; }, {});

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-command-accent animate-pulse">Loading Incidents...</div></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Incident Intelligence</h1>
        <p className="text-sm text-command-muted">Historical incidents, near-misses, and AI-detected risks</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="stat-card"><span className="text-[10px] text-command-muted uppercase">Total</span><span className="text-xl font-bold text-white">{incidents.length}</span></div>
        <div className="stat-card"><span className="text-[10px] text-command-muted uppercase">AI Detected</span><span className="text-xl font-bold text-purple-400">{typeCounts.ai_detected || 0}</span></div>
        <div className="stat-card"><span className="text-[10px] text-command-muted uppercase">Near Misses</span><span className="text-xl font-bold text-yellow-400">{typeCounts.near_miss || 0}</span></div>
        <div className="stat-card"><span className="text-[10px] text-command-muted uppercase">Prevented</span><span className="text-xl font-bold text-green-400">{typeCounts.prevented_incident || 0}</span></div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {[{ id: 'all', label: 'All' }, { id: 'ai_detected', label: 'AI Detected' }, { id: 'near_miss', label: 'Near Miss' }, { id: 'prevented_incident', label: 'Prevented' }, { id: 'incident', label: 'Incidents' }].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f.id ? 'bg-command-accent text-white' : 'bg-command-card text-command-muted hover:text-white border border-command-border'}`}>{f.label}</button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((inc) => (
          <div key={inc._id} className="card cursor-pointer" onClick={() => setExpandedId(expandedId === inc._id ? null : inc._id)}>
            <div className="flex items-center gap-4">
              <span className={`risk-badge ${getRiskClass(inc.severity)}`}>{inc.severity}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">{inc.title}</p>
                <p className="text-xs text-command-muted">Zone {inc.zoneCode} — {inc.type.replace(/_/g, ' ')} — {new Date(inc.createdAt).toLocaleString()}</p>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-command-bg text-command-muted">{inc.status}</span>
              {expandedId === inc._id ? <ChevronUp className="w-4 h-4 text-command-muted" /> : <ChevronDown className="w-4 h-4 text-command-muted" />}
            </div>
            {expandedId === inc._id && (
              <div className="mt-4 pt-4 border-t border-command-border space-y-3 text-xs">
                <p className="text-command-text">{inc.description}</p>
                {inc.rootCause && <div><span className="text-command-accent font-semibold">Root Cause:</span> <span className="text-command-muted">{inc.rootCause}</span></div>}
                {inc.contributingFactors?.length > 0 && (
                  <div><span className="text-command-accent font-semibold">Contributing Factors:</span>
                    {inc.contributingFactors.map((f, i) => <p key={i} className="text-command-muted ml-2">• {f}</p>)}
                  </div>
                )}
                {inc.actionsTaken?.length > 0 && (
                  <div><span className="text-command-accent font-semibold">Actions Taken:</span>
                    {inc.actionsTaken.map((a, i) => <p key={i} className="text-command-muted ml-2">• {a.action}</p>)}
                  </div>
                )}
                {inc.timeline?.length > 0 && (
                  <div><span className="text-command-accent font-semibold">Timeline:</span>
                    {inc.timeline.map((t, i) => <p key={i} className="text-command-muted ml-2">• {new Date(t.timestamp).toLocaleTimeString()} — {t.event} ({t.source})</p>)}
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
