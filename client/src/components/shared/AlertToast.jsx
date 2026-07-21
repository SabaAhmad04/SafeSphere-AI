import { useState, useEffect } from 'react';
import { useSocket } from '../../context/SocketContext.jsx';
import { AlertTriangle, X, Shield, Siren, Info } from 'lucide-react';

const TOAST_DURATION = 8000;

const severityStyles = {
  emergency: {
    bg: 'bg-red-600',
    border: 'border-red-400',
    icon: Siren,
    iconColor: 'text-white',
    textColor: 'text-white',
    subtextColor: 'text-red-100',
  },
  critical: {
    bg: 'bg-red-500/95',
    border: 'border-red-400',
    icon: AlertTriangle,
    iconColor: 'text-red-100',
    textColor: 'text-white',
    subtextColor: 'text-red-100',
  },
  high: {
    bg: 'bg-orange-500/95',
    border: 'border-orange-400',
    icon: AlertTriangle,
    iconColor: 'text-orange-100',
    textColor: 'text-white',
    subtextColor: 'text-orange-100',
  },
  moderate: {
    bg: 'bg-yellow-500/95',
    border: 'border-yellow-400',
    icon: Info,
    iconColor: 'text-yellow-100',
    textColor: 'text-white',
    subtextColor: 'text-yellow-100',
  },
  default: {
    bg: 'bg-command-card',
    border: 'border-command-border',
    icon: Shield,
    iconColor: 'text-command-accent',
    textColor: 'text-command-text',
    subtextColor: 'text-command-muted',
  },
};

function Toast({ alert, onDismiss }) {
  const [visible, setVisible] = useState(true);
  const severity = alert.severity || 'default';
  const style = severityStyles[severity] || severityStyles.default;
  const Icon = style.icon;

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300);
    }, TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-lg border shadow-2xl transition-all duration-300 ${style.bg} ${style.border} ${
        visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full'
      }`}
    >
      <div className="flex-shrink-0 mt-0.5">
        <Icon className={`w-5 h-5 ${style.iconColor}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold ${style.textColor}`}>{alert.title}</p>
        {alert.message && (
          <p className={`text-xs mt-1 ${style.subtextColor} line-clamp-2`}>{alert.message}</p>
        )}
      </div>
      <button
        onClick={() => {
          setVisible(false);
          setTimeout(onDismiss, 300);
        }}
        className={`flex-shrink-0 p-1 rounded hover:bg-white/10 ${style.textColor}`}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function AlertToast() {
  const { alerts, emergencyAlert } = useSocket();
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    if (alerts.length > 0) {
      const latest = alerts[0];
      if (latest.severity === 'critical' || latest.severity === 'emergency') {
        setToasts(prev => {
          const duplicate = prev.some(t => t.title === latest.title && t.message === latest.message);
          if (duplicate) return prev;
          return [latest, ...prev].slice(0, 3);
        });
      }
    }
  }, [alerts]);

  useEffect(() => {
    if (emergencyAlert?.alert) {
      setToasts(prev => {
        const duplicate = prev.some(t => t.title === emergencyAlert.alert.title);
        if (duplicate) return prev;
        return [emergencyAlert.alert, ...prev].slice(0, 3);
      });
    }
  }, [emergencyAlert]);

  const dismissToast = (index) => {
    setToasts(prev => prev.filter((_, i) => i !== index));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[70] space-y-2 max-w-sm">
      {toasts.map((toast, i) => (
        <Toast key={`${toast.title}-${toast.message}-${i}`} alert={toast} onDismiss={() => dismissToast(i)} />
      ))}
    </div>
  );
}
