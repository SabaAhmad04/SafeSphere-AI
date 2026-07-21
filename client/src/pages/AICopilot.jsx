import { useState, useRef, useEffect, useCallback } from 'react';
import { useSocket } from '../context/SocketContext.jsx';
import { dataAPI, documentAPI } from '../services/api.js';
import { Bot, Send, FileText, Upload, Trash2, BookOpen, X, Loader2, AlertTriangle, Shield, Brain, Users, HardHat, CheckCircle, Clock, Zap, Activity } from 'lucide-react';

const suggestedQuestions = [
  { icon: Brain, label: 'Analyze current plant risk', question: 'Analyze the current overall plant risk status and summarize key concerns.' },
  { icon: AlertTriangle, label: 'Why is Zone A critical?', question: 'Why is Zone A currently at critical risk? What are the contributing factors?' },
  { icon: HardHat, label: 'Check active permits', question: 'What work permits are currently active and are any of them at risk?' },
  { icon: Users, label: 'Show workers at risk', question: 'Which workers are currently in high-risk or critical zones?' },
  { icon: Zap, label: 'Recommend emergency actions', question: 'Based on current conditions, what emergency actions should be taken?' },
  { icon: Shield, label: 'Explain latest risk prediction', question: 'Explain the latest risk prediction in detail with contributing factors.' },
];

const quickPrompts = [
  'What should I do if methane levels increase?',
  'Is it safe to approve the current hot-work permit?',
  'What procedure should be followed during a gas leak?',
  'Show me recent critical safety events.',
];

function formatResponse(text) {
  if (!text) return null;
  const lines = text.split('\n');
  return lines.map((line, i) => {
    if (line.startsWith('RISK ANALYSIS') || line.startsWith('INCIDENT REPORT')) {
      return <h4 key={i} className="text-command-accent font-bold text-sm mt-3 mb-1">{line}</h4>;
    }
    if (line.startsWith('Severity:') || line.startsWith('Zone:')) {
      return <p key={i} className="text-xs text-command-muted">{line}</p>;
    }
    if (line.startsWith('• ') || line.startsWith('- ')) {
      return <p key={i} className="text-sm ml-2 my-0.5">{line}</p>;
    }
    if (line.match(/^\d+\./)) {
      return <p key={i} className="text-sm my-0.5">{line}</p>;
    }
    if (line.includes('IMMEDIATE ACTIONS') || line.includes('RECOMMENDATIONS') || line.includes('WHY THIS') || line.includes('CONTRIBUTING') || line.includes('EXECUTIVE') || line.includes('ROOT CAUSE')) {
      return <h5 key={i} className="text-command-accent font-semibold text-xs mt-3 mb-1 uppercase tracking-wide">{line}</h5>;
    }
    if (line.trim() === '') return <div key={i} className="h-1" />;
    return <p key={i} className="text-sm">{line}</p>;
  });
}

export default function AICopilot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [showDocs, setShowDocs] = useState(false);
  const [plantContext, setPlantContext] = useState(null);
  const [connectionError, setConnectionError] = useState(false);
  const { on, emit, connected } = useSocket();
  const chatEnd = useRef(null);
  const inputRef = useRef(null);

  const loadContext = useCallback(async () => {
    try {
      const res = await dataAPI.getDashboard();
      setPlantContext(res.data);
    } catch {
      setPlantContext(null);
    }
  }, []);

  useEffect(() => {
    loadContext();
    documentAPI.getDocuments().then(r => setDocuments(r.data)).catch(() => {});
  }, [loadContext]);

  useEffect(() => {
    const unsub = on('ai:answer', (data) => {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.answer,
        sources: data.sources || [],
        contextUsed: data.contextUsed || false,
        provider: data.provider || 'unknown',
        timestamp: new Date(),
      }]);
      setLoading(false);
      setConnectionError(false);
    });
    return unsub;
  }, [on]);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    const userMsg = { role: 'user', content: msg, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    emit('ai:ask', { question: msg });
    setLoading(true);
    setInput('');
    setConnectionError(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setLoading(false);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name);
    formData.append('type', 'safety_manual');
    try {
      await documentAPI.uploadDocument(formData);
      const res = await documentAPI.getDocuments();
      setDocuments(res.data);
    } catch (err) {
      console.error('Upload failed:', err);
    }
    setUploading(false);
    e.target.value = '';
  };

  const handleDeleteDoc = async (id) => {
    try {
      await documentAPI.deleteDocument(id);
      setDocuments(prev => prev.filter(d => d._id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const zoneRiskSummary = plantContext?.zones?.map(z =>
    `${z.code}: ${z.riskLevel} (${z.riskScore}%)`
  ).join(', ') || 'Loading...';

  return (
    <div className="space-y-4 h-[calc(100vh-6rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bot className="w-6 h-6 text-command-accent" /> AI Safety Copilot
          </h1>
          <p className="text-sm text-command-muted">Context-aware safety officer powered by RAG and live plant data</p>
        </div>
        <div className="flex items-center gap-2">
          {plantContext && (
            <div className="flex items-center gap-2 bg-command-card border border-command-border rounded-lg px-3 py-1.5 text-xs">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-command-muted">Plant data loaded</span>
            </div>
          )}
          <button onClick={clearChat} className="btn-ghost text-xs flex items-center gap-1" disabled={messages.length === 0}>
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-0">
        {/* Chat Area */}
        <div className="lg:col-span-3 card flex flex-col h-full min-h-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
            {messages.length === 0 && !loading ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 rounded-2xl bg-command-accent/10 flex items-center justify-center mb-4">
                  <Bot className="w-8 h-8 text-command-accent" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">SafeSphere AI Safety Copilot</h3>
                <p className="text-sm text-command-muted max-w-md mb-6">
                  I am your AI Safety Officer. I understand the current state of the plant and can answer questions about risks, permits, workers, and safety procedures.
                </p>

                {/* Plant Context Summary */}
                {plantContext && (
                  <div className="bg-command-bg border border-command-border rounded-xl p-4 max-w-lg w-full mb-6">
                    <div className="flex items-center gap-2 mb-3">
                      <Activity className="w-4 h-4 text-command-accent" />
                      <span className="text-xs font-semibold text-command-accent uppercase tracking-wide">Current Plant Status</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div><span className="text-command-muted">Safety Score:</span> <span className="text-white font-medium">{plantContext.overview?.safetyScore}%</span></div>
                      <div><span className="text-command-muted">Risk Level:</span> <span className={`font-medium ${plantContext.overview?.riskLevel === 'critical' ? 'text-red-400' : plantContext.overview?.riskLevel === 'high' ? 'text-orange-400' : 'text-green-400'}`}>{plantContext.overview?.riskLevel?.toUpperCase()}</span></div>
                      <div><span className="text-command-muted">Active Alerts:</span> <span className="text-white font-medium">{plantContext.alerts?.active || 0}</span></div>
                      <div><span className="text-command-muted">Workers at Risk:</span> <span className="text-white font-medium">{plantContext.assets?.workersAtRisk || 0}</span></div>
                    </div>
                  </div>
                )}

                {/* Suggested Questions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg w-full">
                  {suggestedQuestions.map(({ icon: Icon, label, question }) => (
                    <button key={label} onClick={() => sendMessage(question)} className="flex items-center gap-3 p-3 rounded-lg border border-command-border bg-command-card hover:border-command-accent/50 hover:bg-command-accent/5 transition-all text-left group">
                      <Icon className="w-4 h-4 text-command-accent flex-shrink-0" />
                      <span className="text-xs text-command-muted group-hover:text-command-text transition-colors">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-xl p-4 ${msg.role === 'user' ? 'bg-command-accent text-white' : 'bg-command-bg border border-command-border'}`}>
                    {msg.role === 'assistant' && (
                      <div className="flex items-center gap-1.5 mb-2">
                        <Bot className="w-4 h-4 text-command-accent" />
                        <span className="text-[10px] text-command-accent font-semibold uppercase tracking-wide">SafeSphere AI</span>
                        {msg.contextUsed && (
                          <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full ml-1">Live data</span>
                        )}
                        {msg.provider === 'fallback' && (
                          <span className="text-[10px] bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded-full ml-1">Contextual analysis</span>
                        )}
                      </div>
                    )}
                    <div className="text-sm leading-relaxed">
                      {msg.role === 'assistant' ? formatResponse(msg.content) : <p>{msg.content}</p>}
                    </div>
                    {msg.sources?.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-command-border">
                        <p className="text-[10px] text-command-accent font-semibold mb-1.5 flex items-center gap-1">
                          <BookOpen className="w-3 h-3" /> Sources
                        </p>
                        <div className="space-y-1">
                          {msg.sources.map((s, j) => (
                            <div key={j} className="flex items-center gap-2 text-[10px]">
                              <FileText className="w-3 h-3 text-command-muted" />
                              <span className="text-command-text">{s.title}</span>
                              <span className="text-command-muted">({s.type})</span>
                              <span className="text-command-accent ml-auto">relevance: {s.relevance}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {msg.timestamp && (
                      <p className="text-[10px] text-command-muted mt-2 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {msg.timestamp.toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-command-bg border border-command-border rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Bot className="w-5 h-5 text-command-accent" />
                      <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-command-accent rounded-full animate-ping" />
                    </div>
                    <div>
                      <p className="text-sm text-command-text font-medium">Analyzing plant data...</p>
                      <div className="flex items-center gap-1 mt-1">
                        <div className="w-1.5 h-1.5 bg-command-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-1.5 h-1.5 bg-command-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-1.5 h-1.5 bg-command-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEnd} />
          </div>

          {/* Quick Prompts */}
          {messages.length > 0 && messages.length < 3 && !loading && (
            <div className="px-4 pb-2 flex gap-2 flex-wrap">
              {quickPrompts.map((prompt, i) => (
                <button key={i} onClick={() => sendMessage(prompt)} className="text-[10px] px-2.5 py-1 rounded-full border border-command-border text-command-muted hover:text-command-accent hover:border-command-accent/50 transition-colors">
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="border-t border-command-border p-3 flex-shrink-0">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="input-field flex-1"
                placeholder="Ask about safety procedures, risks, permits, workers..."
                disabled={loading}
              />
              <button onClick={() => sendMessage()} disabled={loading || !input.trim()} className="btn-primary px-4 disabled:opacity-50">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
            {!connected && (
              <p className="text-[10px] text-yellow-400 mt-1.5 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Backend disconnected — responses may be delayed
              </p>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-4 min-h-0">
          {/* Knowledge Base */}
          <div className="card flex flex-col flex-1 min-h-0">
            <div className="flex items-center justify-between mb-3 flex-shrink-0">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-command-accent" /> Knowledge Base
              </h3>
              <label className="cursor-pointer p-1.5 rounded-lg hover:bg-command-bg transition-colors">
                <input type="file" className="hidden" onChange={handleUpload} accept=".txt,.md,.pdf,.doc,.docx" />
                <Upload className={`w-4 h-4 ${uploading ? 'text-command-accent animate-pulse' : 'text-command-muted hover:text-command-accent'}`} />
              </label>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
              {documents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <FileText className="w-8 h-8 text-command-muted/50 mb-2" />
                  <p className="text-command-muted text-xs">No documents uploaded</p>
                  <p className="text-command-muted/50 text-[10px] mt-1">Upload safety manuals, SOPs, or incident reports</p>
                </div>
              ) : (
                documents.map((doc) => (
                  <div key={doc._id} className="flex items-center gap-2 p-2.5 bg-command-bg rounded-lg text-xs group">
                    <FileText className="w-4 h-4 text-command-accent flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-command-text truncate font-medium">{doc.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-command-muted capitalize">{doc.type?.replace(/_/g, ' ')}</span>
                        {doc.fileSize > 0 && <span className="text-command-muted/50">{(doc.fileSize / 1024).toFixed(1)}KB</span>}
                      </div>
                    </div>
                    <button onClick={() => handleDeleteDoc(doc._id)} className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/10 rounded transition-all">
                      <Trash2 className="w-3 h-3 text-red-400" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-command-border flex-shrink-0">
              {uploading ? (
                <div className="flex items-center gap-2 text-xs text-command-accent">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Processing document...
                </div>
              ) : (
                <p className="text-[10px] text-command-muted text-center">
                  Upload documents for RAG-powered answers
                </p>
              )}
            </div>
          </div>

          {/* Zone Risk Summary */}
          {plantContext && (
            <div className="card flex-shrink-0">
              <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-command-accent" /> Zone Status
              </h3>
              <div className="space-y-2">
                {plantContext.zones?.map((zone) => (
                  <div key={zone.id} className="flex items-center gap-2 text-xs">
                    <div className={`w-2 h-2 rounded-full ${
                      zone.riskLevel === 'critical' ? 'bg-red-500' :
                      zone.riskLevel === 'high' ? 'bg-orange-500' :
                      zone.riskLevel === 'moderate' ? 'bg-yellow-500' : 'bg-green-500'
                    }`} />
                    <span className="text-command-text flex-1">{zone.code}</span>
                    <span className={`font-medium ${
                      zone.riskLevel === 'critical' ? 'text-red-400' :
                      zone.riskLevel === 'high' ? 'text-orange-400' :
                      zone.riskLevel === 'moderate' ? 'text-yellow-400' : 'text-green-400'
                    }`}>{zone.riskScore}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

