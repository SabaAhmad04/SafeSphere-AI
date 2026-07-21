import { useState, useEffect } from 'react';
import { dataAPI } from '../services/api.js';
import { Scale, CheckCircle, AlertTriangle, XCircle, FileText, Clock } from 'lucide-react';

export default function Compliance() {
  const [permits, setPermits] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dataAPI.getPermits(), dataAPI.getMaintenance(), dataAPI.getZones()])
      .then(([p, m, z]) => { setPermits(p.data); setMaintenance(m.data); setZones(z.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const expiredPermits = permits.filter(p => p.status === 'expired' || (p.validUntil && new Date(p.validUntil) < new Date()));
  const suspendedPermits = permits.filter(p => p.status === 'suspended');
  const overdueMaintenance = maintenance.filter(m => m.status === 'planned' && m.startDate && new Date(m.startDate) < new Date());
  const activeMaintenance = maintenance.filter(m => m.status === 'in_progress');

  const checks = [
    { label: 'Permits Valid', status: expiredPermits.length === 0 ? 'pass' : 'fail', detail: expiredPermits.length === 0 ? 'All permits are within validity period' : `${expiredPermits.length} expired permit(s)`, icon: expiredPermits.length === 0 ? CheckCircle : XCircle },
    { label: 'No Suspended Permits', status: suspendedPermits.length === 0 ? 'pass' : 'warn', detail: suspendedPermits.length === 0 ? 'No permits currently suspended' : `${suspendedPermits.length} suspended permit(s)`, icon: suspendedPermits.length === 0 ? CheckCircle : AlertTriangle },
    { label: 'Maintenance Current', status: overdueMaintenance.length === 0 ? 'pass' : 'fail', detail: overdueMaintenance.length === 0 ? 'All maintenance activities are on schedule' : `${overdueMaintenance.length} overdue maintenance task(s)`, icon: overdueMaintenance.length === 0 ? CheckCircle : XCircle },
    { label: 'Zone Risk Levels', status: zones.some(z => z.currentRiskLevel === 'critical') ? 'fail' : zones.some(z => z.currentRiskLevel === 'high') ? 'warn' : 'pass', detail: `${zones.filter(z => z.currentRiskLevel === 'safe').length}/${zones.length} zones at safe risk level`, icon: zones.some(z => z.currentRiskLevel === 'critical') ? XCircle : zones.some(z => z.currentRiskLevel === 'high') ? AlertTriangle : CheckCircle },
  ];

  const passCount = checks.filter(c => c.status === 'pass').length;

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-command-accent animate-pulse">Loading Compliance...</div></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Compliance Intelligence</h1>
        <p className="text-sm text-command-muted">Automated compliance checks against safety policies</p>
      </div>

      <div className="card">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full border-4 flex items-center justify-center" style={{ borderColor: passCount === checks.length ? '#22c55e' : '#f59e0b' }}>
            <span className="text-xl font-bold text-white">{passCount}/{checks.length}</span>
          </div>
          <div>
            <h3 className="font-semibold text-white">Compliance Score</h3>
            <p className="text-xs text-command-muted">{passCount === checks.length ? 'All checks passing' : `${checks.length - passCount} check(s) need attention`}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {checks.map((check, i) => {
            const Icon = check.icon;
            return (
              <div key={i} className={`flex items-start gap-3 p-3 rounded-lg ${check.status === 'pass' ? 'bg-green-500/10' : check.status === 'fail' ? 'bg-red-500/10' : 'bg-yellow-500/10'}`}>
                <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${check.status === 'pass' ? 'text-green-400' : check.status === 'fail' ? 'text-red-400' : 'text-yellow-400'}`} />
                <div>
                  <p className="text-sm font-medium text-white">{check.label}</p>
                  <p className="text-xs text-command-muted">{check.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-command-accent" /> Permit Status</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {permits.map((p) => (
              <div key={p._id} className="flex items-center justify-between text-xs p-2 bg-command-bg rounded">
                <span className="text-command-text">{p.permitNumber} — {p.type.replace(/_/g, ' ')}</span>
                <span className={`px-2 py-0.5 rounded ${p.status === 'active' ? 'bg-green-500/20 text-green-400' : p.status === 'suspended' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{p.status}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Clock className="w-4 h-4 text-command-accent" /> Maintenance Status</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {maintenance.map((m) => (
              <div key={m._id} className="flex items-center justify-between text-xs p-2 bg-command-bg rounded">
                <span className="text-command-text">{m.equipmentCode} — {m.type}</span>
                <span className={`px-2 py-0.5 rounded ${m.status === 'in_progress' ? 'bg-blue-500/20 text-blue-400' : m.status === 'completed' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{m.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card bg-command-bg/50">
        <p className="text-xs text-command-muted text-center">
          <AlertTriangle className="w-3 h-3 inline mr-1" />
          This is a prototype compliance module. It does not provide official legal compliance certification.
          Always consult qualified safety professionals for regulatory compliance.
        </p>
      </div>
    </div>
  );
}
