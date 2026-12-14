import React from 'react';
import { Trash2, Activity, Terminal } from 'lucide-react';

interface ActionHistoryProps {
  logs: string[];
  mcpLogs: string[];
  onClearLogs: () => void;
}

export default function ActionHistory({ logs, mcpLogs, onClearLogs }: ActionHistoryProps) {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50 dark:bg-slate-950 font-sans flex flex-col space-y-4">
      {/* Overview Info */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-sm space-y-3 flex items-start justify-between">
        <div className="flex items-start gap-2.5">
          <Activity className="w-5 h-5 text-indigo-500 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Replay & Audit Trail</h4>
            <p className="text-[9px] text-slate-400 leading-normal">
              A transparent receipt of navigation steps, highlighted targets, and page changes processed.
            </p>
          </div>
        </div>
        
        {logs.length > 0 && (
          <button
            onClick={onClearLogs}
            className="text-slate-400 hover:text-red-500 transition p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
            title="Clear Audit Logs"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* MCP logs panel */}
      <div className="space-y-2">
        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block px-1 flex items-center gap-1">
          <Terminal className="w-3 h-3 text-indigo-500" />
          MCP Tool Execution Logs ({mcpLogs.length})
        </span>

        {mcpLogs.length === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-center text-slate-600 font-mono text-[9px]">
            No MCP tool actions called yet.
          </div>
        ) : (
          <div className="bg-slate-950 border border-slate-800 p-3 rounded-2xl font-mono text-[9px] text-indigo-300 space-y-1.5 max-h-[140px] overflow-y-auto shadow-inner leading-normal">
            {mcpLogs.map((log, idx) => (
              <div key={idx} className="truncate" title={log}>{log}</div>
            ))}
          </div>
        )}
      </div>

      {/* User Activity Logs */}
      <div className="flex-1 space-y-2">
        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block px-1">
          User Activity Events ({logs.length})
        </span>

        {logs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl p-6 text-center text-slate-400 text-[10px]">
            No actions recorded yet. Begin by setting a goal or asking navigation questions.
          </div>
        ) : (
          <div className="space-y-1.5 font-mono">
            {logs.map((log, idx) => {
              const match = log.match(/^\[(.*?)\] (.*)$/);
              const time = match ? match[1] : '';
              const text = match ? match[2] : log;

              return (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 border border-slate-200/30 dark:border-slate-800/60 p-2.5 rounded-xl shadow-sm text-[10px] flex items-start gap-2"
                >
                  <span className="text-[9px] text-indigo-500 font-semibold bg-indigo-50 dark:bg-indigo-950/20 px-1 py-0.5 rounded select-none">
                    {time}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 leading-relaxed select-text flex-1">
                    {text}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
