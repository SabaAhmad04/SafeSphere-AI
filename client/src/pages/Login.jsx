import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Shield, Zap, Lock, User, Home, UserPlus, ChevronRight } from 'lucide-react';

const demoRoles = [
  { id: 'safety_officer', label: 'Safety Officer', desc: 'Full access to all safety features', icon: Shield },
  { id: 'plant_manager', label: 'Plant Manager', desc: 'Overview and management access', icon: User },
  { id: 'control_room', label: 'Control Room', desc: 'Real-time monitoring access', icon: Zap },
  { id: 'worker', label: 'Worker', desc: 'View alerts and permits', icon: User },
];

const roles = [
  { id: 'safety_officer', label: 'Safety Officer' },
  { id: 'plant_manager', label: 'Plant Manager' },
  { id: 'control_room', label: 'Control Room Operator' },
  { id: 'worker', label: 'Worker' },
];

export default function Login() {
  const { login, demoLogin, register } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState('account_type');
  const [authMode, setAuthMode] = useState('login');
  const [selectedRole, setSelectedRole] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('worker');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'auto';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const handleDemoLogin = async () => {
    if (!selectedRole) { setError('Please select a role'); return; }
    setLoading(true);
    setError('');
    try {
      await demoLogin(selectedRole);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error;
      if (msg) {
        setError(msg);
      } else if (err.code === 'ERR_NETWORK') {
        setError('Unable to connect to the SafeSphere server. Please ensure the server is running.');
      } else {
        setError('Demo login failed. Please try again.');
      }
    }
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error;
      if (msg) {
        setError(msg);
      } else if (err.code === 'ERR_NETWORK') {
        setError('Unable to connect to the SafeSphere server. Please ensure the server is running.');
      } else {
        setError('Login failed. Please try again.');
      }
    }
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) { setError('Passwords do not match'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await register(name, email, password, role);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error;
      if (msg) {
        setError(msg);
      } else if (err.code === 'ERR_NETWORK') {
        setError('Unable to connect to the SafeSphere server. Please ensure the server is running.');
      } else {
        setError('Registration failed. Please try again.');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-command-bg flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <button onClick={() => {
            if (view === 'account_type') navigate('/');
            else { setView('account_type'); setError(''); setEmail(''); setPassword(''); setConfirmPassword(''); setName(''); setSelectedRole(null); }
          }} className="inline-flex items-center gap-2 text-command-muted hover:text-command-accent text-sm mb-6 transition-colors">
            <Home className="w-4 h-4" />
            {view === 'account_type' ? 'Back to Home' : 'Back'}
          </button>
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-command-accent/20 flex items-center justify-center">
              <Shield className="w-8 h-8 text-command-accent" />
            </div>
            <div className="text-left">
              <h1 className="text-3xl font-bold text-white">SafeSphere AI</h1>
              <p className="text-xs text-command-accent tracking-widest">INDUSTRIAL SAFETY INTELLIGENCE</p>
            </div>
          </div>
          <p className="text-command-muted mt-4 max-w-md mx-auto">
            Choose how you want to access the Industrial Safety Command Center.
          </p>
        </div>

        {error && <div className="card bg-red-500/10 border-red-500/30 mb-4 text-center"><p className="text-red-400 text-sm">{error}</p></div>}

        {view === 'account_type' && (
          <div className="space-y-3">
            <button onClick={() => { setView('demo'); setError(''); }} className="w-full card-glow text-left group cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-command-accent/10 flex items-center justify-center group-hover:bg-command-accent/20 transition-colors">
                  <Zap className="w-6 h-6 text-command-accent" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-white">Demo Account</p>
                  <p className="text-xs text-command-muted">Explore using pre-configured demo data with simulated sensors, workers, and safety incidents.</p>
                </div>
                <ChevronRight className="w-5 h-5 text-command-muted group-hover:text-command-accent transition-colors" />
              </div>
            </button>
            <button onClick={() => { setView('personal'); setAuthMode('login'); setError(''); }} className="w-full card-glow text-left group cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center group-hover:bg-green-500/20 transition-colors">
                  <User className="w-6 h-6 text-green-400" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-white">Personal Account</p>
                  <p className="text-xs text-command-muted">Login or create your own SafeSphere AI account with persistent data.</p>
                </div>
                <ChevronRight className="w-5 h-5 text-command-muted group-hover:text-green-400 transition-colors" />
              </div>
            </button>
          </div>
        )}

        {view === 'demo' && (
          <div className="card">
            <h3 className="text-sm font-semibold text-white mb-1">Select Your Role</h3>
            <p className="text-xs text-command-muted mb-4">Choose a demo role to explore the platform.</p>
            <div className="space-y-2 mb-6">
              {demoRoles.map(({ id, label, desc, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => { setSelectedRole(id); setError(''); }}
                  className={`w-full flex items-center gap-4 p-4 rounded-lg border transition-all text-left group ${selectedRole === id ? 'border-command-accent bg-command-accent/10' : 'border-command-border bg-command-bg hover:border-command-accent/50 hover:bg-command-accent/5'}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${selectedRole === id ? 'bg-command-accent/20' : 'bg-command-accent/10 group-hover:bg-command-accent/20'}`}>
                    <Icon className="w-5 h-5 text-command-accent" />
                  </div>
                  <div>
                    <p className="font-medium text-white text-sm">{label}</p>
                    <p className="text-xs text-command-muted">{desc}</p>
                  </div>
                </button>
              ))}
            </div>
            <button onClick={handleDemoLogin} disabled={loading || !selectedRole} className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-50">
              {loading ? 'Connecting...' : 'Continue with Demo Account'}
            </button>
          </div>
        )}

        {view === 'personal' && (
          <div className="card">
            <div className="flex gap-2 mb-6">
              <button onClick={() => { setAuthMode('login'); setError(''); setEmail(''); setPassword(''); }} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${authMode === 'login' ? 'bg-command-accent text-white' : 'bg-command-bg text-command-muted hover:text-white'}`}>
                Login
              </button>
              <button onClick={() => { setAuthMode('register'); setError(''); setEmail(''); setPassword(''); setConfirmPassword(''); setName(''); }} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${authMode === 'register' ? 'bg-command-accent text-white' : 'bg-command-bg text-command-muted hover:text-white'}`}>
                Create Account
              </button>
            </div>

            {authMode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-command-muted mb-1">Email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="you@example.com" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-command-muted mb-1">Password</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="input-field" placeholder="Enter password" required />
                </div>
                <button type="submit" disabled={loading} className="w-full btn-primary flex items-center justify-center gap-2">
                  <Lock className="w-4 h-4" />
                  {loading ? 'Signing in...' : 'Login to SafeSphere AI'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-command-muted mb-1">Full Name</label>
                  <input type="text" value={name} onChange={e => setName(e.target.value)} className="input-field" placeholder="John Doe" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-command-muted mb-1">Email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="you@example.com" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-command-muted mb-1">Password</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="input-field" placeholder="Min 6 characters" required minLength={6} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-command-muted mb-1">Confirm Password</label>
                  <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="input-field" placeholder="Re-enter password" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-command-muted mb-1">Account Role</label>
                  <select value={role} onChange={e => setRole(e.target.value)} className="input-field">
                    {roles.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                </div>
                <button type="submit" disabled={loading} className="w-full btn-primary flex items-center justify-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  {loading ? 'Creating account...' : 'Create Account'}
                </button>
              </form>
            )}
          </div>
        )}

        <p className="text-center text-command-muted text-xs mt-6">
          Prototype — Single sensors detect hazards. SafeSphere AI detects situations.
        </p>
      </div>
    </div>
  );
}
