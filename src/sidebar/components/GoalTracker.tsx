import React, { useState } from 'react';
import { Target, CheckCircle2, Circle, Play, AlertCircle, XCircle, Milestone } from 'lucide-react';
import { Goal, Subtask } from '../../services/goalPlanner';

interface GoalTrackerProps {
  goal: Goal | null;
  onSetGoal: (title: string) => void;
  onCancelGoal: () => void;
  onHighlightElement: (id: string, text: string) => void;
}

export default function GoalTracker({
  goal,
  onSetGoal,
  onCancelGoal,
  onHighlightElement
}: GoalTrackerProps) {
  const [goalInput, setGoalInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput.trim()) return;
    onSetGoal(goalInput);
    setGoalInput('');
  };

  // Derive predicted path segments from subtasks (Simulation Mode)
  const getPredictedSegments = (): string[] => {
    if (!goal) return [];
    const segments = ['Home'];
    goal.subtasks.forEach((t) => {
      segments.push(t.text.replace(/^(Navigate to|Select|Open|Locate|Review &) /i, ''));
    });
    return segments;
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50 dark:bg-slate-950 font-sans flex flex-col">
      {/* 1. SETUP GOAL INPUT */}
      {!goal ? (
        <div className="flex-1 flex flex-col justify-center items-center p-6 space-y-4">
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl flex items-center justify-center text-indigo-500 shadow-sm border border-indigo-100/30">
            <Target className="w-6 h-6 animate-pulse" />
          </div>
          <div className="text-center">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Define a Goal</h3>
            <p className="text-xs text-slate-400 max-w-[240px] mt-1">
              WebGuide will split the task into steps, track your progress automatically, and guide you.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="w-full space-y-2 max-w-[280px]">
            <input
              type="text"
              placeholder="e.g., Renew my passport"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:text-slate-200"
            />
            <button
              type="submit"
              disabled={!goalInput.trim()}
              className="w-full py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 rounded-xl shadow-sm transition"
            >
              Start Goal Navigation
            </button>
          </form>
        </div>
      ) : (
        /* 2. ACTIVE GOAL STATUS CHECKLIST */
        <div className="space-y-4 flex-1">
          {/* Header Card */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate max-w-[200px]">
                  {goal.title}
                </h3>
              </div>
              <button
                onClick={onCancelGoal}
                className="text-slate-400 hover:text-red-500 transition p-1 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
                title="Cancel Goal"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            {/* Progress bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400 font-semibold uppercase">Progress</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-bold">{goal.progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 dark:bg-indigo-400 rounded-full transition-all duration-500"
                  style={{ width: `${goal.progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* SIMULATION MODE predicted path */}
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Milestone className="w-4 h-4 text-indigo-500" />
              <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">Predicted Path (Simulation Mode)</span>
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[9px] font-mono leading-none bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
              {getPredictedSegments().map((segment, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-slate-400">──►</span>}
                  <span className={`px-1.5 py-0.5 rounded ${
                    idx === goal.subtasks.filter(s=>s.status==='completed').length + 1
                      ? 'bg-indigo-500 text-white font-bold'
                      : 'text-slate-500'
                  }`}>
                    {segment}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Steps Checklist */}
          <div className="space-y-2">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block px-1">
              Checklist Workflow
            </span>
            
            <div className="space-y-2">
              {goal.subtasks.map((step, idx) => (
                <div
                  key={step.id}
                  className={`p-3 rounded-2xl border transition ${
                    step.status === 'completed'
                      ? 'bg-slate-50/50 dark:bg-slate-950/20 text-slate-400 dark:text-slate-500 border-slate-200/30 dark:border-slate-900/30'
                      : step.status === 'active'
                      ? 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-900/60 shadow-sm ring-1 ring-indigo-500/10'
                      : 'bg-white dark:bg-slate-900 border-slate-200/60 dark:border-slate-800/80 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5">
                      {step.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 fill-emerald-50 dark:fill-emerald-950/10" />
                      ) : step.status === 'active' ? (
                        <Circle className="w-4 h-4 text-indigo-500 animate-pulse stroke-[3]" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300" />
                      )}
                    </span>

                    <div className="flex-1 space-y-1">
                      <div className={`text-xs font-semibold ${
                        step.status === 'completed' 
                          ? 'line-through text-slate-400 dark:text-slate-500' 
                          : 'text-slate-800 dark:text-slate-200'
                      }`}>
                        {step.text}
                      </div>

                      {step.status === 'active' && (
                        <>
                          <div className="text-[10px] text-slate-400 leading-normal select-text">
                            {step.explanation}
                          </div>
                          
                          {step.targetElementId && (
                            <button
                              onClick={() => step.targetElementId && onHighlightElement(step.targetElementId, step.explanation)}
                              className="mt-2 flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 hover:bg-indigo-100/50 rounded-lg transition"
                            >
                              <Play className="w-2.5 h-2.5 fill-current" />
                              Highlight Next Action
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
