import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Compass, Target, HelpCircle, Activity, 
  Settings, Moon, Sun, ShieldAlert, Sparkles, RefreshCw, Search
} from 'lucide-react';

import ChatInterface from './components/ChatInterface';
import WebsiteMap from './components/WebsiteMap';
import GoalTracker from './components/GoalTracker';
import PageExplainer from './components/PageExplainer';
import ActionHistory from './components/ActionHistory';
import SettingsModal from './components/SettingsModal';
import QuickFind from './components/QuickFind';
import SafetyShield from './components/SafetyShield';

import { SessionState } from '../services/sessionMemory';
import { DOMAnalysisResult } from '../content/domAnalyzer';
import { planGoal, updateGoalProgress, Goal } from '../services/goalPlanner';
import { logAction, getActions, clearActions } from '../services/actionRecorder';
import { getProfileForUrl } from '../future/profiles/profileManager';
import { TimelineEvent } from '../agents/orchestratorAgent';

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

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'map' | 'goal' | 'explain' | 'history' | 'find'>('chat');
  const [messages, setMessages] = useState<Message[]>([]);
  const [session, setSession] = useState<SessionState | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<DOMAnalysisResult | null>(null);
  const [activeProfile, setActiveProfile] = useState<any>(null);
  
  const [loading, setLoading] = useState(false);
  const [explainerText, setExplainerText] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [darkMode, setDarkMode] = useState(false);

  // Agent dashboard states
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [mcpLogs, setMcpLogs] = useState<string[]>([]);
  const [piiDetected, setPiiDetected] = useState(false);
  const [piiTypes, setPiiTypes] = useState<string[]>([]);

  // Initialize and load session/logs on mount
  useEffect(() => {
    loadStateFromBackground();

    // Listen for state synchronization updates from background
    const syncListener = (message: any) => {
      if (message.action === 'SIDEBAR_STATE_SYNCHRONIZED') {
        const { session: newSession, activeAnalysis: newAnalysis, activeProfile: newProfile, timeline: newTimeline, mcpLogs: newMcpLogs } = message.payload;
        setSession(newSession);
        setActiveAnalysis(newAnalysis);
        setActiveProfile(newProfile);
        setTimeline(newTimeline || []);
        setMcpLogs(newMcpLogs || []);
        
        // Auto-update local goal progress if one is active
        if (newSession.currentGoal) {
          refreshLogs();
        }
      } else if (message.action === 'PII_LEAK_ALERTED') {
        const { piiDetected: alertActive, detectedTypes } = message.payload;
        setPiiDetected(alertActive);
        setPiiTypes(detectedTypes || []);
      }
    };

    chrome.runtime.onMessage.addListener(syncListener);
    return () => chrome.runtime.onMessage.removeListener(syncListener);
  }, []);

  const loadStateFromBackground = () => {
    chrome.runtime.sendMessage({ action: 'GET_CURRENT_STATE' }, (response) => {
      if (response) {
        setSession(response.session);
        setActiveAnalysis(response.activeAnalysis);
        setActiveProfile(response.activeProfile);
        setTimeline(response.timeline || []);
        setMcpLogs(response.mcpLogs || []);
        refreshLogs();
      }
    });
  };

  const refreshLogs = () => {
    getActions().then((actions) => {
      setLogs(actions.reverse()); // Show newest first
    });
  };

  // Toggle Dark Mode
  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Send a Chat Message
  const handleSendMessage = (text: string) => {
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    chrome.runtime.sendMessage({
      action: 'EXECUTE_AI_PROMPT',
      payload: { prompt: text, mode: session?.mode || 'normal' }
    }, (res) => {
      setLoading(false);
      if (res && res.response) {
        const aiMsg: Message = {
          id: `ai-${Date.now()}`,
          sender: 'assistant',
          text: res.response.answer,
          confidence: {
            score: res.response.confidenceScore,
            reasons: res.response.confidenceReasons
          },
          steps: res.response.suggestedSteps
        };
        setMessages((prev) => [...prev, aiMsg]);

        // If AI returned steps with elements, highlight the first step immediately
        const firstStep = res.response.suggestedSteps?.[0];
        if (firstStep && firstStep.elementId) {
          handleHighlightElement(firstStep.elementId, firstStep.explanation);
        }
      } else {
        const errMsg: Message = {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: 'Oops! I encountered an error communicating with the AI. Check your internet connection or settings.'
        };
        setMessages((prev) => [...prev, errMsg]);
      }
      loadStateFromBackground(); // Reload timelines & MCP tool logs
    });
  };

  // Highlight Element Trigger
  const handleHighlightElement = (elementId: string, explanation: string) => {
    chrome.runtime.sendMessage({
      action: 'TRIGGER_ELEMENT_HIGHLIGHT',
      payload: { elementId, explanation }
    });
  };

  // Clear Highlights
  const handleClearHighlight = () => {
    chrome.runtime.sendMessage({ action: 'TRIGGER_CLEAR_HIGHLIGHT' });
  };

  // Set Navigation Goal
  const handleSetGoal = async (title: string) => {
    if (!activeAnalysis) return;

    chrome.runtime.sendMessage({
      action: 'EXECUTE_AI_PROMPT',
      payload: { prompt: `Goal: ${title}`, mode: session?.mode || 'normal' }
    }, () => {
      loadStateFromBackground();
      setActiveTab('goal');
    });
  };

  // Cancel Active Goal
  const handleCancelGoal = () => {
    chrome.runtime.sendMessage({
      action: 'SAVE_API_SETTINGS',
      payload: { ...session, currentGoal: null }
    }, () => {
      setSession((prev) => prev ? { ...prev, currentGoal: null } : null);
      logAction('Goal search aborted.').then(refreshLogs);
      handleClearHighlight();
      loadStateFromBackground();
    });
  };

  // Save Settings Changes
  const handleSaveSettings = (key: string, mode: 'normal' | 'simple') => {
    chrome.runtime.sendMessage({
      action: 'SAVE_API_SETTINGS',
      payload: { apiKey: key, mode }
    }, () => {
      setSession((prev) => prev ? { ...prev, apiKey: key, mode } : null);
      logAction(`Configuration saved. Mode: ${mode}`).then(refreshLogs);
      loadStateFromBackground();
    });
  };

  // One-Click Page Explainer
  const handleExplainPage = () => {
    setLoading(true);
    chrome.runtime.sendMessage({
      action: 'EXECUTE_AI_PROMPT',
      payload: { prompt: 'Explain this page simply.', mode: session?.mode || 'normal' }
    }, (res) => {
      setLoading(false);
      if (res && res.response) {
        setExplainerText(res.response.answer);
      } else {
        setExplainerText('Could not generate summary.');
      }
      loadStateFromBackground();
    });
  };

  const handleClearLogs = () => {
    clearActions().then(() => {
      setLogs([]);
    });
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden font-sans border-l border-slate-200 dark:border-slate-800 shadow-xl">
      
      {/* 1. HEADER ROW */}
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm z-10">
        <div className="flex items-center gap-2 select-none">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-indigo-500/20">
            W
          </div>
          <div>
            <h1 className="text-xs font-bold leading-tight font-sans tracking-wide">WebGuide</h1>
            <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider block">
              {activeProfile ? activeProfile.name : 'Web Assistant'}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleDarkMode}
            className="p-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            title="Toggle theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. PII SECURITY SHIELD WARNING */}
      <SafetyShield
        piiDetected={piiDetected}
        detectedTypes={piiTypes}
        onDismiss={() => {
          setPiiDetected(false);
          setPiiTypes([]);
        }}
      />

      {/* 3. DYNAMIC COMPONENT TAB AREA */}
      <div className="flex-1 flex flex-col min-h-0 relative">
        {activeTab === 'chat' && (
          <ChatInterface
            messages={messages}
            onSendMessage={handleSendMessage}
            loading={loading}
            suggestedPrompts={activeProfile ? activeProfile.suggestedPrompts : []}
            onHighlightElement={handleHighlightElement}
            onClearHighlight={handleClearHighlight}
            accessibilityMode={session?.mode || 'normal'}
            onToggleAccessibilityMode={() => {
              const newMode = session?.mode === 'simple' ? 'normal' : 'simple';
              handleSaveSettings(session?.apiKey || '', newMode);
            }}
            timeline={timeline}
            mcpLogs={mcpLogs}
          />
        )}
        
        {activeTab === 'map' && (
          <WebsiteMap
            graph={session?.websiteGraph || {}}
            currentUrl={activeAnalysis?.url || ''}
            onHighlightElement={handleHighlightElement}
          />
        )}

        {activeTab === 'find' && (
          <QuickFind
            analysis={activeAnalysis}
            activeGoal={session?.currentGoal || null}
            clickedElementIds={session?.clickedElements || []}
            onHighlightElement={(id, explanation) => {
              const clicks = [...(session?.clickedElements || [])];
              if (!clicks.includes(id)) {
                clicks.push(id);
                chrome.runtime.sendMessage({
                  action: 'SAVE_API_SETTINGS',
                  payload: { ...session, clickedElements: clicks }
                });
                setSession(prev => prev ? { ...prev, clickedElements: clicks } : null);
              }
              handleHighlightElement(id, explanation);
            }}
          />
        )}

        {activeTab === 'goal' && (
          <GoalTracker
            goal={session?.currentGoal || null}
            onSetGoal={handleSetGoal}
            onCancelGoal={handleCancelGoal}
            onHighlightElement={handleHighlightElement}
          />
        )}

        {activeTab === 'explain' && (
          <PageExplainer
            analysis={activeAnalysis}
            explanationText={explainerText}
            loading={loading}
            onExplain={handleExplainPage}
          />
        )}

        {activeTab === 'history' && (
          <ActionHistory
            logs={logs}
            mcpLogs={mcpLogs}
            onClearLogs={handleClearLogs}
          />
        )}
      </div>

      {/* 4. FOOTER TAB NAVIGATION BAR */}
      <div className="grid grid-cols-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-1 py-1.5 shadow-md">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
            activeTab === 'chat'
              ? 'text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="text-[9px] mt-0.5 font-medium">Assistant</span>
        </button>

        <button
          onClick={() => setActiveTab('map')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
            activeTab === 'map'
              ? 'text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span className="text-[9px] mt-0.5 font-medium">Map</span>
        </button>

        <button
          onClick={() => setActiveTab('find')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
            activeTab === 'find'
              ? 'text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <Search className="w-4 h-4" />
          <span className="text-[9px] mt-0.5 font-medium">Find</span>
        </button>

        <button
          onClick={() => setActiveTab('goal')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
            activeTab === 'goal'
              ? 'text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <Target className="w-4 h-4" />
          <span className="text-[9px] mt-0.5 font-medium">Goal</span>
        </button>

        <button
          onClick={() => setActiveTab('explain')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
            activeTab === 'explain'
              ? 'text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span className="text-[9px] mt-0.5 font-medium">Explain</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
            activeTab === 'history'
              ? 'text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span className="text-[9px] mt-0.5 font-medium">History</span>
        </button>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey={session?.apiKey || ''}
        mode={session?.mode || 'normal'}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
