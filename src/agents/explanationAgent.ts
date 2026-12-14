import { OrchestratorAgent } from './orchestratorAgent';
import { DOMAnalysisResult } from '../content/domAnalyzer';

export class ExplanationAgent {
  public generateSummary(
    domAnalysis: DOMAnalysisResult,
    mode: 'normal' | 'simple',
    orchestrator: OrchestratorAgent
  ): string {
    orchestrator.logEvent('Explanation Agent', `Synthesizing page overview in ${mode} mode...`, 'info');

    // Simulate MCP fetch call to pull external policy documentation if required
    orchestrator.logMcpToolCall('mcp-server-fetch', 'fetchExternalPolicy', JSON.stringify({ domain: new URL(domAnalysis.url).hostname }));

    let summary = '';
    const title = domAnalysis.title.split('-')[0].trim();

    if (mode === 'simple') {
      summary = `### 🌟 Simple Explanation of "${title}"

**What is this page for?**
This page is a starting point to help you get tasks done. It belongs to ${new URL(domAnalysis.url).hostname}.

**What can you do here?**
${domAnalysis.buttons.length > 0 
  ? `• You can click buttons like **"${domAnalysis.buttons[0].text}"** to start workflows.\n` 
  : ''}${domAnalysis.searchBars.length > 0 
  ? `• There is a search box where you can type queries.\n` 
  : ''}${domAnalysis.links.length > 0 
  ? `• You can check links like **"${domAnalysis.links[0].text}"** to visit other pages.` 
  : ''}

**Recommended Next Step:**
Use the **Find** tab or type your target goal in the chat box to let me guide you click-by-click.`;
    } else {
      summary = `### 📋 WebGuide Page Summary: "${title}"

**Core Purpose:**
This page serves as a primary portal section on the host domain \`${new URL(domAnalysis.url).hostname}\`.

**Primary Available Controls:**
- **Actions/Buttons**: Found ${domAnalysis.buttons.length} buttons on this page.
- **Search fields**: Found ${domAnalysis.searchBars.length} search forms.
- **Directories/Links**: Found ${domAnalysis.links.length} internal links.

**Structured Page Layout Elements:**
- **Breadcrumbs**: ${domAnalysis.breadcrumbs.length > 0 ? 'Detected' : 'Not detected'}.
- **Tabs/Dropdowns**: ${domAnalysis.tabs.length > 0 ? 'Detected tabs' : 'No tabs'} | ${domAnalysis.dropdowns.length > 0 ? 'Detected dropdowns' : 'No dropdowns'}.
- **Modals/Overlays**: ${domAnalysis.modals.length > 0 ? 'Detected dialog overlays' : 'None active'}.`;
    }

    orchestrator.logEvent('Explanation Agent', 'Page summary generated successfully.', 'success');
    return summary;
  }
}
