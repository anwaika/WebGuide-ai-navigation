import { BaseAgent } from './baseAgent';
import { AgentMessage, WebGraphNode } from '../types';

export class WebsiteMappingAgent extends BaseAgent {
  public static readonly PROMPT = `
You are the Website Mapping Agent for WebGuide.
Your job is to analyze page structures (DOM) and build a semantic map (graph) of the website.
Responsibilities:
1. Parse the page's interactive elements (buttons, inputs, links).
2. Classify elements based on semantic intent (e.g. "Submit Button", "Search Bar", "Login Link").
3. Assign a Complexity Score to the page node based on layout density, nesting, and interactive nodes.
4. Establish connections/edges when user or agent navigates across URLs.
5. Create and update the Complexity Heatmap visualization data.
`;

  protected setupSubscriptions(): void {
    this.eventBus.subscribe('MAP_CURRENT_SITE', (msg) => this.handleMessage(msg));
  }

  public async handleMessage(message: AgentMessage): Promise<void> {
    if (message.type === 'MAP_CURRENT_SITE') {
      const { url } = message.payload;

      await this.logReasoning(
        `Initiating mapping for URL: ${url}`,
        `Calling Browser MCP (parseDOM) to inspect active layout.`,
        `I need a clean semantic structure to build graph nodes and edges. Mapping current coordinates.`,
        `Requesting DOM extraction via Browser MCP...`,
        0.88
      );

      // In production, invoke the Browser MCP parser here.
      // We simulate creating a graph node.
      const simulatedNode = this.buildNode(url);

      this.updateState((state) => {
        if (!state.activeGraph) {
          state.activeGraph = { nodes: {}, edges: [] };
        }
        state.activeGraph.nodes[simulatedNode.id] = simulatedNode;
        state.currentNodeId = simulatedNode.id;
      });

      await this.sendMessage('NavigationPlanningAgent', 'BUILD_NAVIGATION_PLAN', {
        currentNodeId: simulatedNode.id
      });
    }
  }

  private buildNode(url: string): WebGraphNode {
    const pageId = Buffer.from(url).toString('base64').substring(0, 12);
    return {
      id: pageId,
      url,
      title: 'Active Target Portal Page',
      elements: [
        {
          id: 'btn-login',
          tagName: 'BUTTON',
          type: 'submit',
          selector: 'button#login',
          textContext: 'Sign In',
          attributes: { class: 'btn primary' },
          isPIISensitive: false
        },
        {
          id: 'input-user',
          tagName: 'INPUT',
          type: 'text',
          selector: 'input[name="username"]',
          textContext: 'Username Field',
          attributes: { placeholder: 'Enter username' },
          isPIISensitive: false
        },
        {
          id: 'input-pass',
          tagName: 'INPUT',
          type: 'password',
          selector: 'input[name="password"]',
          textContext: 'Password Field',
          attributes: { placeholder: 'Enter password' },
          isPIISensitive: true
        }
      ],
      complexityScore: 42, // Heuristic: 10 * numElements + depth multiplier
      isFormPage: true,
      connections: []
    };
  }
}
