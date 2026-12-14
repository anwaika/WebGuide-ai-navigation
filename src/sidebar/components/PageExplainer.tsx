import React from 'react';
import { Sparkles, HelpCircle, AlertTriangle, ArrowRight, Gauge, Check } from 'lucide-react';
import { DOMAnalysisResult } from '../../content/domAnalyzer';
import { ComplexityAnalysis, analyzeSiteComplexity } from '../../services/siteAnalyzer';

interface PageExplainerProps {
  analysis: DOMAnalysisResult | null;
  explanationText: string | null;
  loading: boolean;
  onExplain: () => void;
}

export default function PageExplainer({
  analysis,
  explanationText,
  loading,
  onExplain
}: PageExplainerProps) {
  // If we have DOM analysis, compute the site complexity
  const complexityReport: ComplexityAnalysis | null = analysis 
    ? analyzeSiteComplexity(analysis) 
    : null;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50 dark:bg-slate-950 font-sans space-y-4">
      
      {/* 1. SITE COMPLEXITY CARD */}
      {complexityReport && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-indigo-500" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Website Complexity</span>
            </div>
            
            {/* Speedometer score */}
            <div className="flex items-center gap-1">
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                complexityReport.complexityScore >= 7
                  ? 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400'
                  : complexityReport.complexityScore >= 4
                  ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400'
                  : 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400'
              }`}>
                {complexityReport.complexityScore} / 10
              </span>
            </div>
          </div>

          {/* Bullet Reasons */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
              Complexity Analysis:
            </span>
            <ul className="space-y-1 text-[10px] text-slate-500 dark:text-slate-400 pl-1.5 list-none">
              {complexityReport.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-1.5 leading-normal">
                  <span className="text-indigo-500 mt-0.5">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* 2. PAGE SUMMARY CARD */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-500" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Page Summary</span>
        </div>

        {!explanationText ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-[10px] text-slate-400 max-w-[220px] mx-auto leading-normal">
              Click the button below to generate a plain-language summary detailing the purpose, primary actions, and next steps for this page.
            </p>
            <button
              onClick={onExplain}
              disabled={loading || !analysis}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white disabled:text-slate-400 text-xs font-semibold rounded-xl shadow-sm transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {loading ? 'Analyzing Page Content...' : 'Explain This Page'}
            </button>
          </div>
        ) : (
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            {/* Summary details */}
            <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap select-text">
              {explanationText}
            </div>

            <button
              onClick={onExplain}
              disabled={loading}
              className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Re-analyze Page
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
