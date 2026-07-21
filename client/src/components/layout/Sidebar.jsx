import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Shield, LayoutDashboard, Map, Brain, FileCheck, Cpu, Bot, Siren, FlaskConical, AlertTriangle, Scale, FileText, Settings, LogOut, X, Activity, BarChart3 } from 'lucide-react';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Command Center' },
  { path: '/map', icon: Map, label: 'Plant Map' },
  { path: '/risks', icon: Brain, label: 'Risk Intelligence' },
  { path: '/permits', icon: FileCheck, label: 'Permit Management' },
  { path: '/simulator', icon: Cpu, label: 'IoT Simulator' },
  { path: '/copilot', icon: Bot, label: 'AI Copilot' },
  { path: '/emergency', icon: Siren, label: 'Emergency Response' },
  { path: '/what-if', icon: FlaskConical, label: 'What-If Simulator' },
  { path: '/incidents', icon: AlertTriangle, label: 'Incident Intelligence' },
  { path: '/compliance', icon: Scale, label: 'Compliance' },
  { path: '/reports', icon: FileText, label: 'Reports' },
  { path: '/metrics', icon: BarChart3, label: 'Impact & Metrics' },
  { path: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={onClose} />}
      <aside className={`${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:static inset-y-0 left-0 z-50 w-64 bg-command-card border-r border-command-border flex flex-col transition-transform duration-300`}>
      <div className="flex items-center justify-between p-4 border-b border-command-border">
        <div className="flex items-center gap-2">
          <Shield className="w-7 h-7 text-command-accent" />
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">SafeSphere</h1>
            <p className="text-[10px] text-command-accent tracking-wider">AI SAFETY INTELLIGENCE</p>
          </div>
        </div>
        <button onClick={onClose} className="md:hidden text-command-muted hover:text-white"><X className="w-5 h-5" /></button>
      </div>

      <nav className="flex-1 overflow-y-auto py-2 px-2">
        {navItems.map(({ path, icon: Icon, label }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/dashboard'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-0.5 ${
                isActive
                  ? 'bg-command-accent/15 text-command-accent border border-command-accent/20'
                  : 'text-command-muted hover:text-command-text hover:bg-white/5'
              }`
            }
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-command-border">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-command-accent/20 flex items-center justify-center text-command-accent text-sm font-bold">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-command-muted capitalize">{user?.role?.replace(/_/g, ' ')}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-command-muted hover:text-red-400 hover:bg-red-500/10 transition-colors">
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
    </>
  );
}
