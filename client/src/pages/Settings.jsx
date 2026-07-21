import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { Settings as SettingsIcon, User, Bell, Shield, Cpu, Zap, Save, CheckCircle } from 'lucide-react';

const defaultSettings = {
  alertSound: true,
  criticalAlertSound: true,
  emailNotifications: false,
  autoRefresh: true,
  refreshInterval: 15,
  theme: 'dark',
  compactMode: false,
  showSensorValues: true,
  riskThreshold: 75,
  emergencyAutoNotify: true,
};

export default function Settings() {
  const { user } = useAuth();
  const { connected, emit } = useSocket();
  const [simMode, setSimMode] = useState('normal');
  const [settings, setSettings] = useState(defaultSettings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const savedSettings = localStorage.getItem('safesphere_settings');
    if (savedSettings) {
      setSettings({ ...defaultSettings, ...JSON.parse(savedSettings) });
    }
  }, []);

  const handleSimMode = (mode) => {
    setSimMode(mode);
    emit('simulator:mode', { mode });
  };

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const saveSettings = () => {
    localStorage.setItem('safesphere_settings', JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)} className={`relative w-10 h-5 rounded-full transition-colors ${value ? 'bg-command-accent' : 'bg-command-border'}`}>
      <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  );

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="text-sm text-command-muted">System configuration and preferences</p>
        </div>
        <button onClick={saveSettings} className="btn-primary flex items-center gap-2 text-sm">
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved!' : 'Save Settings'}
        </button>
      </div>

      <div className="card">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><User className="w-4 h-4 text-command-accent" /> User Profile</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">Name</span><span className="text-white">{user?.name}</span></div>
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">Email</span><span className="text-white">{user?.email}</span></div>
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">Role</span><span className="text-white capitalize">{user?.role?.replace(/_/g, ' ')}</span></div>
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">Zone</span><span className="text-white">{user?.zone || 'All Zones'}</span></div>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><Bell className="w-4 h-4 text-command-accent" /> Notification Preferences</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div><p className="text-sm text-white">Alert Sound</p><p className="text-xs text-command-muted">Play sound for new alerts</p></div>
            <Toggle value={settings.alertSound} onChange={v => updateSetting('alertSound', v)} />
          </div>
          <div className="flex items-center justify-between">
            <div><p className="text-sm text-white">Critical Alert Sound</p><p className="text-xs text-command-muted">Louder alert for critical/emergency events</p></div>
            <Toggle value={settings.criticalAlertSound} onChange={v => updateSetting('criticalAlertSound', v)} />
          </div>
          <div className="flex items-center justify-between">
            <div><p className="text-sm text-white">Email Notifications</p><p className="text-xs text-command-muted">Send email for critical alerts (demo only)</p></div>
            <Toggle value={settings.emailNotifications} onChange={v => updateSetting('emailNotifications', v)} />
          </div>
          <div className="flex items-center justify-between">
            <div><p className="text-sm text-white">Emergency Auto-Notify</p><p className="text-xs text-command-muted">Automatically notify all roles during emergency</p></div>
            <Toggle value={settings.emergencyAutoNotify} onChange={v => updateSetting('emergencyAutoNotify', v)} />
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><Cpu className="w-4 h-4 text-command-accent" /> Simulator Control</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-command-muted">Connection</span>
            <span className={`text-sm font-medium flex items-center gap-1.5 ${connected ? 'text-green-400' : 'text-red-400'}`}>
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div>
            <p className="text-sm text-command-muted mb-2">Simulation Mode</p>
            <div className="flex gap-2">
              {['normal', 'warning', 'critical'].map((mode) => {
                const isActive = simMode === mode;
                const baseClass = 'px-4 py-2 rounded-lg text-xs font-medium transition-colors border ';
                const activeClass = isActive ? 'bg-command-accent text-white border-command-accent' : 'bg-command-bg text-command-muted hover:text-white border-command-border';
                return (
                  <button key={mode} onClick={() => handleSimMode(mode)} className={baseClass + activeClass}>
                    {mode === 'normal' && <Zap className="w-3 h-3 inline mr-1" />}
                    {mode === 'warning' && <Shield className="w-3 h-3 inline mr-1" />}
                    {mode === 'critical' && <span className="inline mr-1">!</span>}
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-command-muted mt-2">Controls the baseline behavior of the IoT sensor simulator</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><SettingsIcon className="w-4 h-4 text-command-accent" /> Display Settings</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div><p className="text-sm text-white">Auto-Refresh Dashboard</p><p className="text-xs text-command-muted">Automatically refresh dashboard data</p></div>
            <Toggle value={settings.autoRefresh} onChange={v => updateSetting('autoRefresh', v)} />
          </div>
          {settings.autoRefresh && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-command-muted">Refresh Interval (seconds)</span>
              <select value={settings.refreshInterval} onChange={e => updateSetting('refreshInterval', parseInt(e.target.value))} className="input-field w-24 text-sm">
                <option value={5}>5s</option>
                <option value={10}>10s</option>
                <option value={15}>15s</option>
                <option value={30}>30s</option>
                <option value={60}>60s</option>
              </select>
            </div>
          )}
          <div className="flex items-center justify-between">
            <div><p className="text-sm text-white">Show Sensor Values</p><p className="text-xs text-command-muted">Display raw sensor values on plant map</p></div>
            <Toggle value={settings.showSensorValues} onChange={v => updateSetting('showSensorValues', v)} />
          </div>
          <div className="flex items-center justify-between">
            <div><p className="text-sm text-white">Compact Mode</p><p className="text-xs text-command-muted">Reduce spacing for more data density</p></div>
            <Toggle value={settings.compactMode} onChange={v => updateSetting('compactMode', v)} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-command-muted">Risk Alert Threshold</span>
            <div className="flex items-center gap-2">
              <input type="range" min="50" max="100" value={settings.riskThreshold} onChange={e => updateSetting('riskThreshold', parseInt(e.target.value))} className="w-32 accent-command-accent" />
              <span className="text-sm text-white w-8">{settings.riskThreshold}%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><Shield className="w-4 h-4 text-command-accent" /> System Information</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">Version</span><span className="text-white">1.0.0</span></div>
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">Environment</span><span className="text-white">Development</span></div>
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">AI Provider</span><span className="text-white">Gemini / Fallback</span></div>
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">Database</span><span className="text-white">MongoDB</span></div>
          <div className="flex items-center justify-between text-sm"><span className="text-command-muted">Real-time</span><span className="text-white">Socket.IO</span></div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-command-muted">Risk Engine</span>
            <span className="text-white">6 Compound Rules</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-command-muted">RAG Engine</span>
            <span className="text-white">Keyword Search + AI</span>
          </div>
        </div>
      </div>

      <div className="card bg-command-bg/50">
        <p className="text-xs text-command-muted text-center">
          SafeSphere AI — Prototype for Hackathon Demonstration
          <br />Single sensors detect hazards. SafeSphere AI detects situations.
        </p>
      </div>
    </div>
  );
}
