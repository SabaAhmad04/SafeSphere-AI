import { useState, useEffect } from 'react';
import { dataAPI } from '../services/api.js';
import { FileCheck, CheckCircle, XCircle, AlertTriangle, Clock, Shield } from 'lucide-react';

const getPermitStatusClass = (status) => {
  switch (status) {
    case 'active': case 'approved': return 'text-green-400 bg-green-500/20';
    case 'suspended': case 'rejected': return 'text-red-400 bg-red-500/20';
    case 'pending': return 'text-yellow-400 bg-yellow-500/20';
    default: return 'text-command-muted bg-command-bg';
  }
};

const getSafetyStatus = (status) => {
  switch (status) {
    case 'safe': return { icon: CheckCircle, color: 'text-green-400', label: 'SAFE TO APPROVE' };
    case 'review_required': return { icon: AlertTriangle, color: 'text-yellow-400', label: 'REVIEW REQUIRED' };
    case 'unsafe': return { icon: XCircle, color: 'text-red-400', label: 'UNSAFE — BLOCK PERMIT' };
    default: return { icon: Clock, color: 'text-command-muted', label: 'NOT EVALUATED' };
  }
};

export default function PermitManagement() {
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(null);

  useEffect(() => {
    dataAPI.getPermits().then(r => { setPermits(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const handleEvaluate = async (permitId) => {
    setEvaluating(permitId);
    try {
      const res = await dataAPI.evaluatePermit(permitId);
      setPermits(prev => prev.map(p => p._id === permitId ? res.data.permit : p));
    } catch (err) {
      console.error(err);
    }
    setEvaluating(null);
  };

  const handleApprove = async (permitId) => {
    try {
      const res = await dataAPI.approvePermit(permitId);
      setPermits(prev => prev.map(p => p._id === permitId ? res.data : p));
    } catch (err) {
      alert(err.response?.data?.error || 'Cannot approve');
    }
  };

  const handleSuspend = async (permitId) => {
    try {
      const res = await dataAPI.suspendPermit(permitId, 'Suspended by operator');
      setPermits(prev => prev.map(p => p._id === permitId ? res.data : p));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="text-command-accent animate-pulse">Loading Permits...</div></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Permit Intelligence</h1>
        <p className="text-sm text-command-muted">AI-powered permit-to-work evaluation and management</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="stat-card"><span className="text-[10px] text-command-muted uppercase">Total Permits</span><span className="text-xl font-bold text-white">{permits.length}</span></div>
        <div className="stat-card"><span className="text-[10px] text-command-muted uppercase">Active</span><span className="text-xl font-bold text-green-400">{permits.filter(p => p.status === 'active').length}</span></div>
        <div className="stat-card"><span className="text-[10px] text-command-muted uppercase">Suspended</span><span className="text-xl font-bold text-red-400">{permits.filter(p => p.status === 'suspended').length}</span></div>
        <div className="stat-card"><span className="text-[10px] text-command-muted uppercase">Pending</span><span className="text-xl font-bold text-yellow-400">{permits.filter(p => p.status === 'pending').length}</span></div>
      </div>

      <div className="space-y-3">
        {permits.map((permit) => {
          const safety = getSafetyStatus(permit.safetyCheckResult?.status);
          const SafetyIcon = safety.icon;
          return (
            <div key={permit._id} className="card">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-command-accent/10 flex items-center justify-center flex-shrink-0">
                  <FileCheck className="w-5 h-5 text-command-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-white">{permit.permitNumber}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${getPermitStatusClass(permit.status)}`}>{permit.status}</span>
                    <span className="text-xs text-command-muted">{permit.type.replace(/_/g, ' ')}</span>
                  </div>
                  <p className="text-xs text-command-muted mb-2">{permit.title} — Zone {permit.zoneCode}</p>

                  {permit.safetyCheckResult?.status && (
                    <div className={`flex items-center gap-2 text-xs mb-2 ${safety.color}`}>
                      <SafetyIcon className="w-4 h-4" />
                      <span className="font-semibold">{safety.label}</span>
                      {permit.safetyCheckResult.explanation && <span className="text-command-muted">— {permit.safetyCheckResult.explanation}</span>}
                    </div>
                  )}

                  {permit.safetyCheckResult?.factors?.length > 0 && (
                    <div className="bg-command-bg rounded p-2 mb-2">
                      <p className="text-[10px] text-command-accent mb-1 font-semibold">Risk Factors:</p>
                      {permit.safetyCheckResult.factors.map((f, i) => (
                        <p key={i} className="text-xs text-command-muted">• {f}</p>
                      ))}
                    </div>
                  )}

                  {permit.suspensionReason && (
                    <div className="bg-red-500/10 rounded p-2 mb-2 text-xs text-red-400">
                      <AlertTriangle className="w-3 h-3 inline mr-1" />{permit.suspensionReason}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button onClick={() => handleEvaluate(permit._id)} disabled={evaluating === permit._id} className="btn-primary text-xs py-1 px-3">
                    {evaluating === permit._id ? 'Evaluating...' : 'AI Evaluate'}
                  </button>
                  {permit.status === 'pending' && permit.safetyCheckResult?.status === 'safe' && (
                    <button onClick={() => handleApprove(permit._id)} className="btn-success text-xs py-1 px-3">Approve</button>
                  )}
                  {(permit.status === 'active' || permit.status === 'approved') && (
                    <button onClick={() => handleSuspend(permit._id)} className="btn-danger text-xs py-1 px-3">Suspend</button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
