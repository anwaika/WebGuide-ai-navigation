import React, { useState, useEffect } from 'react';
import { Search, Play, ShieldAlert, Sparkles, Navigation } from 'lucide-react';
import { DOMAnalysisResult } from '../../content/domAnalyzer';
import { rankRecommendations, Recommendation } from '../../services/recommendationEngine';
import { Goal } from '../../services/goalPlanner';

interface QuickFindProps {
  analysis: DOMAnalysisResult | null;
  activeGoal: Goal | null;
  clickedElementIds: string[];
  onHighlightElement: (id: string, text: string) => void;
}

export default function QuickFind({
  analysis,
  activeGoal,
  clickedElementIds,
  onHighlightElement
}: QuickFindProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<Recommendation[]>([]);

  useEffect(() => {
    if (!analysis || !searchQuery.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      const ranked = rankRecommendations(searchQuery, analysis, activeGoal, clickedElementIds);
      setResults(ranked);
    }, 200); // Debounce search ranking

    return () => clearTimeout(timer);
  }, [searchQuery, analysis, activeGoal, clickedElementIds]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50 dark:bg-slate-950 font-sans flex flex-col space-y-4">
      {/* Search Input Card */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-sm space-y-2">
        <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1.5">
          <Search className="w-4 h-4 text-indigo-500" />
          Quick Find Action Search
        </h3>
        <p className="text-[10px] text-slate-400 leading-normal">
          Type keywords like "renew", "scholarship", "apply", or "contact" to instantly search buttons, links, search fields, and sections on this page.
        </p>
        <div className="relative flex items-center mt-2">
          <input
            type="text"
            placeholder="Search keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={!analysis}
            className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:text-slate-200 placeholder:text-slate-400"
          />
          <Search className="absolute left-2.5 w-3.5 h-3.5 text-slate-400" />
        </div>
      </div>

      {/* Results List */}
      <div className="flex-1 space-y-2">
        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block px-1">
          Search Results ({results.length})
        </span>

        {searchQuery.trim() === '' ? (
          <div className="text-center py-8 text-slate-400 text-[10px]">
            Enter a search term to find page components.
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-[10px] space-y-1">
            <ShieldAlert className="w-6 h-6 text-slate-300 mx-auto" />
            <p>No matching elements found on this page.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {results.map((rec, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 p-3 rounded-2xl shadow-sm space-y-2.5 transition hover:shadow"
              >
                {/* Header info */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 truncate">
                    <span className="text-[8px] bg-indigo-500 text-white font-bold px-1.5 py-0.5 rounded uppercase tracking-wide mr-1.5 inline-block select-none leading-none">
                      {rec.element.type}
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block mt-1">
                      {rec.element.text || rec.element.placeholder || 'Unnamed Item'}
                    </span>
                  </div>
                  
                  {/* Confidence score */}
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full select-none ${
                    rec.confidence >= 80
                      ? 'bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400'
                      : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400'
                  }`}>
                    {rec.confidence}% Match
                  </span>
                </div>

                {/* Reasons bullet points */}
                <ul className="text-[9px] text-slate-400 pl-4 list-disc space-y-0.5 border-t border-slate-100 dark:border-slate-800 pt-2">
                  {rec.reasons.slice(0, 2).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>

                {/* Highlight trigger */}
                <button
                  onClick={() => onHighlightElement(rec.element.id, `Interact with the "${rec.element.text || rec.element.placeholder}" ${rec.element.type}`)}
                  className="w-full flex items-center justify-center gap-1 py-1.5 text-[10px] font-semibold text-indigo-700 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 hover:bg-indigo-100/50 rounded-lg transition"
                >
                  <Navigation className="w-3 h-3 fill-current" />
                  Locate and Highlight
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
