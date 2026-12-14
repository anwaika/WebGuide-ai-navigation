import React, { useState } from 'react';
import { Folder, FileText, Play, ChevronDown, ChevronRight, Compass, Eye, EyeOff } from 'lucide-react';
import { WebsiteGraph, normalizePath } from '../../content/websiteGraph';

interface WebsiteMapProps {
  graph: WebsiteGraph;
  currentUrl: string;
  onHighlightElement: (id: string, text: string) => void;
}

export default function WebsiteMap({ graph, currentUrl, onHighlightElement }: WebsiteMapProps) {
  const currentPath = normalizePath(currentUrl);
  const [collapsedNodes, setCollapsedNodes] = useState<{ [path: string]: boolean }>({});
  const [heatmapActive, setHeatmapActive] = useState(false);

  const toggleCollapse = (path: string) => {
    setCollapsedNodes((prev) => ({
      ...prev,
      [path]: !prev[path],
    }));
  };

  const handleToggleHeatmap = () => {
    const nextState = !heatmapActive;
    setHeatmapActive(nextState);

    chrome.runtime.sendMessage({
      action: nextState ? 'TRIGGER_DRAW_HEATMAP' : 'TRIGGER_CLEAR_HEATMAP'
    });
  };

  const renderNode = (path: string, depth: number = 0) => {
    const node = graph[path];
    if (!node) return null;

    const isCurrent = path === currentPath;
    const isCollapsed = collapsedNodes[path] || false;
    const hasChildren = node.childrenPaths.length > 0 || node.elements.length > 0;

    return (
      <div key={path} className="flex flex-col">
        <div
          onClick={() => hasChildren && toggleCollapse(path)}
          style={{ paddingLeft: `${depth * 12 + 6}px` }}
          className={`group flex items-center gap-2 py-1.5 px-2 text-[11px] rounded-lg cursor-pointer transition ${
            isCurrent
              ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 font-semibold'
              : 'hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300'
          }`}
        >
          {hasChildren ? (
            <span className="text-slate-400 hover:text-slate-600">
              {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </span>
          ) : (
            <span className="w-3.5 h-3.5" />
          )}

          {node.type === 'home' || node.type === 'category' ? (
            <Folder className="w-3.5 h-3.5 text-indigo-500/70 dark:text-indigo-400/70" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-slate-400" />
          )}

          <span className="flex-1 truncate select-none">{node.title || path}</span>

          {isCurrent && (
            <span className="text-[8px] bg-indigo-500 text-white font-bold px-1 py-0.5 rounded leading-none">
              You
            </span>
          )}
        </div>

        {!isCollapsed && hasChildren && (
          <div className="flex flex-col">
            {node.childrenPaths.map((childPath) => renderNode(childPath, depth + 1))}

            {node.elements.map((el) => (
              <div
                key={el.id}
                onClick={() => onHighlightElement(el.id, `Interact with the "${el.text}" ${el.type}`)}
                style={{ paddingLeft: `${(depth + 1) * 12 + 20}px` }}
                className="group flex items-center justify-between py-1 px-2 text-[10px] text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 cursor-pointer rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 transition"
              >
                <div className="flex items-center gap-1.5 truncate">
                  <Play className="w-2.5 h-2.5 text-emerald-500 fill-emerald-500" />
                  <span className="truncate">{el.text}</span>
                </div>
                <span className="opacity-0 group-hover:opacity-100 text-[8px] bg-slate-200 dark:bg-slate-800 text-slate-500 px-1 py-0.5 rounded font-bold transition uppercase">
                  {el.type}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50 dark:bg-slate-950 font-sans">
      
      {/* Banner & Complexity Heatmap Switch */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-sm space-y-3 mb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-indigo-500" />
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Website Knowledge Graph</h4>
              <p className="text-[9px] text-slate-400">
                A dynamic hierarchical representation of directories, actions, and sections discovered.
              </p>
            </div>
          </div>
        </div>

        {/* Heatmap Toggle Control */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Page Difficulty Heatmap</span>
          <button
            onClick={handleToggleHeatmap}
            className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg border transition ${
              heatmapActive
                ? 'bg-indigo-600 border-indigo-700 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            }`}
          >
            {heatmapActive ? (
              <>
                <EyeOff className="w-3 h-3" />
                Hide Heatmap
              </>
            ) : (
              <>
                <Eye className="w-3 h-3" />
                Show Heatmap
              </>
            )}
          </button>
        </div>
      </div>

      <div className="space-y-1 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-sm">
        {graph['/'] ? renderNode('/') : (
          <div className="text-center py-6 text-slate-400 text-[10px]">
            No structure discovered. Please reload the webpage.
          </div>
        )}
      </div>
    </div>
  );
}
