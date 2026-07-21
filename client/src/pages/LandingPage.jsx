import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Shield, Brain, Map, FileCheck, Bot, Siren, FlaskConical, ArrowRight, AlertTriangle, Activity, Users, HardHat, Thermometer, CheckCircle } from 'lucide-react';

const features = [
  { icon: Brain, title: 'Compound Risk Detection', desc: 'Correlates IoT sensors, SCADA data, permits, and worker locations to detect multi-signal risk scenarios that single-sensor systems miss.' },
  { icon: Map, title: 'Live Plant Digital Twin', desc: 'Real-time geospatial visualization of all zones, sensors, workers, and equipment with risk-colored status indicators.' },
  { icon: FileCheck, title: 'Permit Intelligence', desc: 'AI-powered safety evaluation of work permits against current plant conditions before approval.' },
  { icon: Bot, title: 'AI Safety Copilot', desc: 'RAG-powered safety officer that answers questions using live plant data and uploaded safety documents.' },
  { icon: Siren, title: 'Emergency Response', desc: 'Automated emergency orchestration: permit suspension, worker evacuation, and multi-role notifications.' },
  { icon: FlaskConical, title: 'What-If Risk Simulation', desc: 'Model the impact of interventions before deployment. See projected risk reduction over time.' },
];

const steps = [
  { num: '01', title: 'Sense', desc: 'IoT sensors, SCADA systems, and manual inputs stream real-time data from across the plant.' },
  { num: '02', title: 'Correlate', desc: 'SafeSphere AI cross-references sensor readings with permits, maintenance, and worker locations.' },
  { num: '03', title: 'Predict', desc: 'Compound risk engine identifies dangerous combinations before they become incidents.' },
  { num: '04', title: 'Explain', desc: 'AI generates clear, actionable explanations with contributing factors and recommended actions.' },
  { num: '05', title: 'Act', desc: 'Automated emergency workflows suspend permits, evacuate workers, and notify response teams.' },
];

const metrics = [
  { value: '17 min', label: 'Earlier Risk Detection', sub: 'vs single-sensor baseline' },
  { value: '87%', label: 'Compound Risk Identified', sub: 'that sensors alone would miss' },
  { value: '4', label: 'Signals Correlated', sub: 'sensors, permits, workers, maintenance' },
  { value: '< 5s', label: 'Automated Response', sub: 'from detection to action' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    document.body.classList.add('allow-scroll');
    document.body.style.overflow = 'auto';
    return () => {
      document.body.classList.remove('allow-scroll');
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <div className="min-h-screen bg-command-bg text-command-text overflow-y-auto">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-command-bg/80 backdrop-blur-xl border-b border-command-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-command-accent/20 flex items-center justify-center">
              <Shield className="w-5 h-5 text-command-accent" />
            </div>
            <div>
              <span className="text-lg font-bold text-white">SafeSphere</span>
              <span className="text-[10px] text-command-accent tracking-widest ml-2">AI</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button onClick={() => navigate('/dashboard')} className="btn-primary text-sm flex items-center gap-2">
                Command Center <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button onClick={() => navigate('/login')} className="btn-ghost text-sm">Login</button>
                <button onClick={() => navigate('/login')} className="btn-primary text-sm flex items-center gap-2">
                  Get Started <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-command-accent/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-red-500/5 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-command-accent/3 rounded-full blur-3xl" />
        </div>
        <div className="max-w-7xl mx-auto relative">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-px flex-1 max-w-[60px] bg-command-accent/50" />
            <span className="text-command-accent text-xs tracking-widest font-medium">AI-POWERED INDUSTRIAL SAFETY</span>
            <div className="h-px flex-1 max-w-[60px] bg-command-accent/50" />
          </div>
          <h1 className="text-5xl md:text-7xl font-bold text-white leading-tight max-w-4xl mb-6">
            Predict Industrial Risks{' '}
            <span className="text-command-accent">Before They Become</span>{' '}
            Disasters
          </h1>
          <p className="text-lg text-command-muted max-w-2xl mb-10 leading-relaxed">
            SafeSphere AI connects IoT sensors, SCADA data, work permits, maintenance activity, and worker locations to detect compound safety risks that traditional single-sensor systems miss.
          </p>
          <div className="flex flex-wrap gap-4">
            <button onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')} className="btn-primary text-base px-8 py-3 flex items-center gap-2 group">
              Launch Safety Command Center
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')} className="btn-ghost text-base px-8 py-3 flex items-center gap-2 border border-command-border hover:border-command-accent/50">
              Explore Live Demo
            </button>
          </div>

          {/* Live status bar */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl">
            {[
              { icon: Activity, label: '5 Zones Monitored', color: 'text-green-400' },
              { icon: Thermometer, label: '14 Sensors Online', color: 'text-blue-400' },
              { icon: Users, label: '8 Workers Tracked', color: 'text-yellow-400' },
              { icon: Brain, label: '6 Risk Rules Active', color: 'text-purple-400' },
            ].map(({ icon: Icon, label, color }) => (
              <div key={label} className="flex items-center gap-2 bg-command-card/50 border border-command-border rounded-lg px-3 py-2">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="text-xs text-command-muted">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The Problem */}
      <section className="py-20 px-6 border-t border-command-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-command-accent text-xs tracking-widest font-medium">THE PROBLEM</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white mt-3 mb-4">
              Industrial plants generate massive safety data.
              <br />
              <span className="text-command-muted">The problem is that these systems operate independently.</span>
            </h2>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-6 mb-12">
            {['IoT Sensors', 'SCADA', 'Work Permits', 'Maintenance', 'Worker Location'].map((item, i) => (
              <div key={item} className="flex items-center gap-3">
                <div className="bg-command-card border border-command-border rounded-lg px-4 py-3 text-center">
                  <p className="text-sm font-medium text-command-text">{item}</p>
                </div>
                {i < 4 && <span className="text-command-muted text-lg hidden md:block">+</span>}
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="w-px h-8 bg-command-accent/50" />
            <div className="bg-command-accent/10 border border-command-accent/30 rounded-xl px-8 py-4 flex items-center gap-3">
              <Shield className="w-6 h-6 text-command-accent" />
              <span className="text-lg font-bold text-command-accent">SafeSphere AI</span>
            </div>
            <div className="w-px h-8 bg-command-accent/50" />
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl px-8 py-4 flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-400" />
              <span className="text-lg font-bold text-green-400">Predictive Safety Intelligence</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6 border-t border-command-border bg-command-card/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-command-accent text-xs tracking-widest font-medium">HOW IT WORKS</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white mt-3">Sense. Correlate. Predict. Explain. Act.</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            {steps.map((step, i) => (
              <div key={step.num} className="relative">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-command-accent/10 border border-command-accent/20 flex items-center justify-center text-command-accent font-bold text-sm">{step.num}</div>
                  {i < 4 && <div className="hidden md:block absolute top-5 left-full w-full h-px bg-command-accent/20" />}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{step.title}</h3>
                <p className="text-sm text-command-muted leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="py-20 px-6 border-t border-command-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-command-accent text-xs tracking-widest font-medium">CORE FEATURES</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white mt-3">Complete Safety Intelligence Platform</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card-glow group cursor-default">
                <div className="w-12 h-12 rounded-xl bg-command-accent/10 flex items-center justify-center mb-4 group-hover:bg-command-accent/20 transition-colors">
                  <Icon className="w-6 h-6 text-command-accent" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
                <p className="text-sm text-command-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compound Risk Example */}
      <section className="py-20 px-6 border-t border-command-border bg-command-card/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-command-accent text-xs tracking-widest font-medium">COMPOUND RISK DETECTION</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white mt-3">The Innovation That Saves Lives</h2>
            <p className="text-command-muted mt-3 max-w-2xl mx-auto">Individual sensors may not trigger alarms. SafeSphere AI correlates multiple signals to detect danger.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-4">
              {[
                { label: 'Elevated Methane', icon: Thermometer, color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
                { label: 'Hot Work Permit Active', icon: HardHat, color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
                { label: 'Equipment Maintenance', icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
                { label: 'Worker Proximity', icon: Users, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
              ].map(({ label, icon: Icon, color, bg }) => (
                <div key={label} className={`flex items-center gap-4 p-4 rounded-lg border ${bg}`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                  <span className="text-sm font-medium text-command-text">{label}</span>
                  <span className={`text-xs ml-auto ${color}`}>+15-35%</span>
                </div>
              ))}
              <div className="flex items-center justify-center py-4">
                <div className="w-px h-8 bg-red-500/50" />
              </div>
              <div className="bg-red-500/10 border-2 border-red-500/30 rounded-xl p-6 text-center">
                <p className="text-3xl font-bold text-red-400 mb-1">87%</p>
                <p className="text-sm text-red-300">Compound Explosion Risk</p>
                <p className="text-xs text-command-muted mt-2">Preventive Action Triggered Automatically</p>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-white">Each signal alone? <span className="text-command-muted">Within normal limits.</span></h3>
              <h3 className="text-2xl font-bold text-white">Combined? <span className="text-red-400">Critical danger.</span></h3>
              <p className="text-command-muted leading-relaxed">
                Traditional safety systems monitor each sensor independently. A methane reading of 1.2% LEL is below the 2% alarm threshold. A hot work permit is routine. Equipment maintenance is scheduled. Workers are where they should be.
              </p>
              <p className="text-command-muted leading-relaxed">
                But SafeSphere AI sees the compound picture: methane rising + open flame nearby + compromised equipment + workers in the blast radius = <span className="text-red-400 font-semibold">87% explosion risk</span>.
              </p>
              <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                <p className="text-sm text-green-300">Action taken 17 minutes before traditional alarm would trigger.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics */}
      <section className="py-20 px-6 border-t border-command-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-command-accent text-xs tracking-widest font-medium">IMPACT METRICS</span>
            <h2 className="text-3xl md:text-4xl font-bold text-white mt-3">Measurable Safety Improvement</h2>
            <p className="text-xs text-command-muted mt-2">Simulated metrics for hackathon demonstration</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {metrics.map(({ value, label, sub }) => (
              <div key={label} className="card-glow text-center">
                <p className="text-4xl font-bold text-command-accent mb-2">{value}</p>
                <p className="text-sm font-semibold text-white mb-1">{label}</p>
                <p className="text-xs text-command-muted">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-6 border-t border-command-border bg-command-card/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Move From Reactive Safety to <span className="text-command-accent">Predictive Safety</span>
          </h2>
          <p className="text-command-muted mb-8 max-w-2xl mx-auto">
            See how SafeSphere AI correlates multiple data streams to detect compound risks before they become disasters.
          </p>
          <button onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')} className="btn-primary text-base px-10 py-3 flex items-center gap-2 mx-auto group">
            Enter Safety Command Center
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-command-border">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-command-accent" />
            <span className="text-sm font-bold text-white">SafeSphere AI</span>
            <span className="text-xs text-command-muted ml-2">AI-Powered Industrial Safety Intelligence</span>
          </div>
          <p className="text-xs text-command-muted">Prototype for Hackathon Demonstration — Single sensors detect hazards. SafeSphere AI detects situations.</p>
        </div>
      </footer>
    </div>
  );
}
