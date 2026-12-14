import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, User, ShieldCheck, Play, ChevronDown, ChevronRight, Activity, Terminal } from 'lucide-react';
import { TimelineEvent } from '../../agents/orchestratorAgent';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  confidence?: {
    score: number;
    reasons: string[];
  };
  steps?: { text: string; elementId?: string; explanation: string }[];
}

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  loading: boolean;
  suggestedPrompts: string[];
  onHighlightElement: (id: string, text: string) => void;
  onClearHighlight: () => void;
  accessibilityMode: 'normal' | 'simple';
  onToggleAccessibilityMode: () => void;
  timeline: TimelineEvent[];
  mcpLogs: string[];
}

export default function ChatInterface({
  messages,
  onSendMessage,
  loading,
  suggestedPrompts,
  onHighlightElement,
  onClearHighlight,
  accessibilityMode,
  onToggleAccessibilityMode,
  timeline,
  mcpLogs
}: ChatInterfaceProps) {
  const [inputText, setInputText] = useState('');
  const [traceExpanded, setTraceExpanded] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;
    onSendMessage(inputText);
    setInputText('');
  };

  const handlePromptClick = (prompt: string) => {
    if (loading) return;
    onSendMessage(prompt);
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 dark:bg-slate-950 font-sans">
      
      {/* 1. TOP CONTROL BANNER */}
      <div className="px-4 py-2 bg-slate-100/80 dark:bg-slate-900/80 border-b border-slate-200/50 dark:border-slate-800 flex items-center justify-between z-10 shadow-sm">
        <button
          onClick={() => setTraceExpanded(!traceExpanded)}
          className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-800 rounded-full hover:bg-slate-50 transition"
        >
          <Terminal className="w-2.5 h-2.5" />
          Agent Logs {traceExpanded ? <ChevronDown className="w-2.5 h-2.5 inline" /> : <ChevronRight className="w-2.5 h-2.5 inline" />}
        </button>
        
        <button
          onClick={onToggleAccessibilityMode}
          className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-full border transition ${
            accessibilityMode === 'simple'
              ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/60'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
          }`}
        >
          <Sparkles className="w-2.5 h-2.5" />
          {accessibilityMode === 'simple' ? 'Plain English (Active)' : 'Simplify Terms'}
        </button>
      </div>

      {/* 2. COLLAPSIBLE AGENT TIMELINE TRACE PANELS */}
      {traceExpanded && (
        <div className="bg-slate-950 text-slate-300 border-b border-slate-800 max-h-[160px] overflow-y-auto px-4 py-3 font-mono text-[9px] leading-relaxed space-y-1.5 shadow-inner">
          <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block border-b border-slate-800 pb-1 mb-1.5">
            Collaborative Multi-Agent Timeline & MCP Logs
          </span>
          {timeline.length === 0 ? (
            <div className="text-slate-600 text-center py-2">No agent actions recorded.</div>
          ) : (
            timeline.map((event, idx) => {
              let color = 'text-slate-400';
              if (event.type === 'success') color = 'text-emerald-400';
              if (event.type === 'warning') color = 'text-amber-400';
              if (event.type === 'error') color = 'text-red-400';

              return (
                <div key={idx} className="flex items-start gap-1">
                  <span className="text-slate-500">[{event.timestamp}]</span>
                  <span className="text-indigo-400 font-bold">{event.agentName}:</span>
                  <span className={color}>{event.event}</span>
                </div>
              );
            })
          )}
          
          {mcpLogs.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-1">
              <span className="text-[8px] font-bold text-slate-500 uppercase block mb-1">MCP Tool Activity</span>
              {mcpLogs.map((log, i) => (
                <div key={i} className="text-purple-400">{log}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. MESSAGES VIEW */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
            <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl flex items-center justify-center text-indigo-500 shadow-sm border border-indigo-100/30">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">WebGuide Collaboration Engine</h3>
              <p className="text-xs text-slate-400 max-w-[240px] mt-1">
                Specialized agents work together to help you navigate, mapping routes, detecting PII, and planning steps.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs shadow-sm border ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white border-indigo-700 font-medium'
                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200/60 dark:border-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1.5 opacity-60 text-[10px]">
                  {msg.sender === 'user' ? (
                    <>
                      <span>You</span>
                      <User className="w-3 h-3" />
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 text-indigo-500" />
                      <span>WebGuide AI</span>
                    </>
                  )}
                </div>

                <div className="leading-relaxed whitespace-pre-wrap select-text">{msg.text}</div>

                {/* Reasoning Trace integration */}
                {msg.sender === 'assistant' && msg.confidence && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className={`w-3.5 h-3.5 ${
                        msg.confidence.score >= 80 ? 'text-green-500' : 'text-amber-500'
                      }`} />
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        Agent Confidence: {msg.confidence.score}%
                      </span>
                    </div>
                    {msg.confidence.reasons.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-[9px] text-slate-400 leading-normal list-none pl-0">
                        {msg.confidence.reasons.map((r, i) => (
                          <li key={i} className="flex items-center gap-1">
                            <span className="text-green-500 font-semibold">✓</span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {msg.sender === 'assistant' && msg.steps && msg.steps.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <span className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 block uppercase tracking-wider">
                      Recommended Steps:
                    </span>
                    <div className="space-y-1">
                      {msg.steps.map((step, idx) => (
                        <button
                          key={idx}
                          onClick={() => step.elementId && onHighlightElement(step.elementId, step.explanation)}
                          disabled={!step.elementId}
                          className={`w-full text-left p-2 rounded-xl border text-[11px] transition flex items-center justify-between ${
                            step.elementId
                              ? 'bg-indigo-50/50 hover:bg-indigo-50 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 border-indigo-100 dark:border-indigo-900/30 cursor-pointer'
                              : 'bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed'
                          }`}
                        >
                          <span className="flex-1 pr-2">
                            {idx + 1}. {step.text}
                          </span>
                          {step.elementId && (
                            <span className="text-[8px] bg-indigo-500 text-white font-bold px-1.5 py-0.5 rounded">
                              Highlight
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-start">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl px-4 py-3 shadow-sm flex items-center gap-2">
              <div className="flex space-x-1">
                <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-[10px] text-slate-400 font-medium">Collaborating Agents...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {messages.length === 0 && suggestedPrompts.length > 0 && (
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800">
          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Suggested Actions
          </div>
          <div className="flex flex-wrap gap-1.5">
            {suggestedPrompts.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handlePromptClick(prompt)}
                className="px-2.5 py-1 text-[10px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded-xl hover:border-indigo-500 dark:hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 border-t border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-900">
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <input
            type="text"
            placeholder="Ask where to click, how to renew, search..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading}
            className="w-full pl-3 pr-10 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:text-slate-200 placeholder:text-slate-400 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || loading}
            className="absolute right-1.5 p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 transition"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
