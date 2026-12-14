import { OrchestratorAgent } from './orchestratorAgent';
import { DOMAnalysisResult } from '../content/domAnalyzer';
import { buildPageGraph, WebsiteGraph } from '../content/websiteGraph';
import { analyzeSiteComplexity, ComplexityAnalysis } from '../services/siteAnalyzer';

export interface HeatmapElement {
  id: string;
  complexity: 'easy' | 'medium' | 'complex';
}

export class WebsiteMappingAgent {
  public mapWebsite(
    domAnalysis: DOMAnalysisResult,
    existingGraph: WebsiteGraph,
    orchestrator: OrchestratorAgent
  ): { graph: WebsiteGraph; complexity: ComplexityAnalysis; heatmap: HeatmapElement[] } {
    orchestrator.logEvent('Website Mapping Agent', 'Analyzing page DOM structures...', 'info');
    
    // Simulate MCP browser tool parseDOM call
    orchestrator.logMcpToolCall('mcp-server-browser', 'parseDOM', JSON.stringify({ url: domAnalysis.url }));

    // 1. Build graph
    const graph = buildPageGraph(domAnalysis, existingGraph);
    orchestrator.logEvent('Website Mapping Agent', `Website Knowledge Graph updated. Discovered ${Object.keys(graph).length} page routes.`, 'success');

    // 2. Score complexity
    const complexity = analyzeSiteComplexity(domAnalysis);
    orchestrator.logEvent(
      'Website Mapping Agent', 
      `Complexity scored: ${complexity.complexityScore}/10. Reasons: ${complexity.reasons[0]}`, 
      complexity.complexityScore >= 7 ? 'warning' : 'info'
    );

    // 3. Generate element heatmap classifications
    const heatmap: HeatmapElement[] = [];

    // Easy (Green): Simple links & buttons
    domAnalysis.links.forEach(l => heatmap.push({ id: l.id, complexity: 'easy' }));
    domAnalysis.buttons.forEach(b => {
      // If button text contains critical words, mark it complex
      const text = b.text.toLowerCase();
      if (text.includes('submit') || text.includes('pay') || text.includes('delete')) {
        heatmap.push({ id: b.id, complexity: 'complex' });
      } else {
        heatmap.push({ id: b.id, complexity: 'easy' });
      }
    });

    // Medium (Yellow): Tabs, dropdowns, accordions
    domAnalysis.tabs.forEach(t => heatmap.push({ id: t.id, complexity: 'medium' }));
    domAnalysis.dropdowns.forEach(d => heatmap.push({ id: d.id, complexity: 'medium' }));
    domAnalysis.accordions.forEach(a => heatmap.push({ id: a.id, complexity: 'medium' }));
    domAnalysis.searchBars.forEach(s => heatmap.push({ id: s.id, complexity: 'medium' }));

    // Complex (Red): Tables, Modals, Pagination
    domAnalysis.tables.forEach(t => heatmap.push({ id: t.id, complexity: 'complex' }));
    domAnalysis.modals.forEach(m => heatmap.push({ id: m.id, complexity: 'complex' }));
    domAnalysis.pagination.forEach(p => heatmap.push({ id: p.id, complexity: 'complex' }));

    orchestrator.logEvent(
      'Website Mapping Agent', 
      `Heatmap generated: ${heatmap.filter(h=>h.complexity==='easy').length} Easy, ${heatmap.filter(h=>h.complexity==='medium').length} Medium, ${heatmap.filter(h=>h.complexity==='complex').length} Complex elements categorized.`, 
      'info'
    );

    return { graph, complexity, heatmap };
  }
}
