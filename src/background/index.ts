import { OrchestratorAgent, AgentContext, TimelineEvent } from '../agents/orchestratorAgent';
import { IntentAgent } from '../agents/intentAgent';
import { WebsiteMappingAgent, HeatmapElement } from '../agents/websiteMappingAgent';
import { NavigationPlanningAgent, SimulatedPath } from '../agents/navigationPlanningAgent';
import { ExplanationAgent } from '../agents/explanationAgent';
import { SafetyAgent } from '../agents/safetyAgent';
import { RecoveryAgent } from '../agents/recoveryAgent';

import { getSessionState, saveSessionState } from '../services/sessionMemory';
import { rankRecommendations } from '../services/recommendationEngine';
import { logAction } from '../services/actionRecorder';
import { getProfileForUrl } from '../future/profiles/profileManager';
import { callMcpTool } from '../services/mcpClient';
import { askAI } from '../services/aiProvider';

// Active global agents broker
let orchestrator: OrchestratorAgent | null = null;
const intentAgent = new IntentAgent();
const websiteMappingAgent = new WebsiteMappingAgent();
const navigationPlanningAgent = new NavigationPlanningAgent();
const explanationAgent = new ExplanationAgent();
const safetyAgent = new SafetyAgent();
const recoveryAgent = new RecoveryAgent();

let activeTabAnalysis: any = null;
let currentHeatmap: HeatmapElement[] = [];

chrome.runtime.onInstalled.addListener(() => {
  console.log('WebGuide Multi-Agent System Broker loaded.');
});

chrome.action.onClicked.addListener((tab) => {
  if (tab.id) {
    chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_SIDEBAR' }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  
  // 1. DYNAMIC PAGE STATE UPDATED
  if (message.action === 'PAGE_STATE_UPDATED') {
    const { analysis, url, title } = message.payload;
    activeTabAnalysis = analysis;

    // Lazy load orchestrator workspace context
    if (!orchestrator) {
      orchestrator = new OrchestratorAgent(analysis);
    }

    handleAgentPageStateUpdate(analysis, url, title, sender.tab?.id)
      .then((payload) => {
        // Broadcast synchronization to sidebar React app
        chrome.runtime.sendMessage({
          action: 'SIDEBAR_STATE_SYNCHRONIZED',
          payload
        }).catch(() => {});
      });

    sendResponse({ status: 'broker_updated' });
  }

  // 2. RETRIEVE CURRENT SYSTEM STATE
  else if (message.action === 'GET_CURRENT_STATE') {
    getSessionState().then((state) => {
      sendResponse({
        session: state,
        activeAnalysis: activeTabAnalysis,
        activeProfile: activeTabAnalysis ? getProfileForUrl(activeTabAnalysis.url) : null,
        timeline: orchestrator ? orchestrator.getContext().timeline : [],
        mcpLogs: orchestrator ? orchestrator.getContext().mcpLogs : [],
        heatmap: currentHeatmap
      });
    });
    return true;
  }

  // 3. EXECUTE MULTI-AGENT INSTRUCTION PROMPT
  else if (message.action === 'EXECUTE_AI_PROMPT') {
    const { prompt, mode } = message.payload;
    if (!orchestrator || !activeTabAnalysis) {
      sendResponse({ error: 'Orchestrator workspace not ready.' });
      return;
    }

    // Step A: Run Intent Classification
    const intent = intentAgent.analyzeIntent(prompt, orchestrator);

    getSessionState().then(async (state) => {
      try {
        // Step B: Route instruction depending on intent
        if (intent === 'explain') {
          if (state.apiKey && state.apiKey.trim().length > 0) {
            orchestrator!.logEvent('Explanation Agent', 'Invoking Gemini AI for page explanation...', 'info');
            const aiResponse = await askAI(prompt, activeTabAnalysis, state.apiKey, mode);
            orchestrator!.logEvent('Explanation Agent', 'Page explanation generated.', 'success');
            sendResponse({ response: aiResponse });
          } else {
            const explanation = explanationAgent.generateSummary(activeTabAnalysis, mode, orchestrator!);
            sendResponse({
              response: {
                answer: explanation,
                confidenceScore: 95,
                confidenceReasons: ['Analyzed headings & semantic structure via Explanation Agent', 'Simplified text language translations active'],
                suggestedSteps: []
              }
            });
          }
        } 
        else if (intent === 'goal') {
          const { goal, simulation } = navigationPlanningAgent.planNavigation(prompt, activeTabAnalysis, orchestrator!);
          
          await saveSessionState({ currentGoal: goal });

          sendResponse({
            response: {
              answer: `I have established a step-by-step checklist for your goal: "${prompt}". I simulated a predicted path of ${simulation.pathSegments.length} steps.`,
              confidenceScore: 98,
              confidenceReasons: ['Simulation Mode path pre-calculation complete', 'Subtask decomposition matched template database'],
              suggestedSteps: goal.subtasks.map(s => ({
                text: s.text,
                elementId: s.targetElementId,
                explanation: s.explanation
              }))
            }
          });
        } 
        else {
          // Trigger simulated fetch/pdf tools if query overlaps
          if (prompt.toLowerCase().includes('pdf') || prompt.toLowerCase().includes('document')) {
            await callMcpTool('mcp-server-pdf', 'parsePDFDocument', { fileName: 'passport_guide.pdf' }, orchestrator!);
          }

          if (state.apiKey && state.apiKey.trim().length > 0) {
            orchestrator!.logEvent('Orchestrator Agent', 'Delegating query to Gemini AI provider...', 'info');
            const aiResponse = await askAI(prompt, activeTabAnalysis, state.apiKey, mode);
            orchestrator!.logEvent('Orchestrator Agent', `Gemini AI response ready (Conf: ${aiResponse.confidenceScore}%).`, 'success');
            sendResponse({ response: aiResponse });
          } else {
            // Standard candidate search & recommendation ranking
            orchestrator!.logEvent('Orchestrator Agent', 'Delegated search querying to Recommendation Engine.', 'info');
            const ranked = rankRecommendations(prompt, activeTabAnalysis, state.currentGoal, state.clickedElements);

            if (ranked.length > 0) {
              const top = ranked[0];
              orchestrator!.logEvent('Orchestrator Agent', `Located top match element: "${top.element.text}" (Conf: ${top.confidence}%)`, 'success');
              
              sendResponse({
                response: {
                  answer: `I identified the most relevant item on the page: "${top.element.text || top.element.placeholder}". I have highlighted it for you.`,
                  confidenceScore: top.confidence,
                  confidenceReasons: top.reasons,
                  suggestedSteps: [{
                    text: `Click the highlighted ${top.element.type}`,
                    elementId: top.element.id,
                    explanation: `This element matches your search query.`
                  }]
                }
              });
            } else {
              sendResponse({
                response: {
                  answer: `I searched the page elements but couldn't find a direct match for "${prompt}".`,
                  confidenceScore: 35,
                  confidenceReasons: ['Zero keyword intersections on available interactive items']
                }
              });
            }
          }
        }
      } catch (err: any) {
        sendResponse({ error: err.message });
      }
    });

    return true;
  }

  // 4. PII ALERT FROM CONTENT SCRIPT
  else if (message.action === 'PII_LEAK_ALERTED') {
    const { piiDetected, detectedTypes } = message.payload;
    if (piiDetected && orchestrator) {
      const inputs = detectedTypes.map((type: string) => ({ name: 'field', value: type })); // Mock format to satisfy SafetyAgent scan signature
      safetyAgent.scanInputsForPii(inputs, orchestrator);
    }
    // Broadcast warning to the sidebar React app
    chrome.runtime.sendMessage(message).catch(() => {});
    sendResponse({ status: 'pii_relayed' });
  }

  // 5. HIGHLIGHT ROUTING & CONTROLS
  else if (message.action === 'TRIGGER_ELEMENT_HIGHLIGHT') {
    const { elementId, explanation } = message.payload;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'HIGHLIGHT_ELEMENT',
          elementId,
          explanation
        }, (res) => sendResponse(res));
      }
    });
    return true;
  }

  else if (message.action === 'TRIGGER_CLEAR_HIGHLIGHT') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'CLEAR_HIGHLIGHT' }, (res) => sendResponse(res));
      }
    });
    return true;
  }

  // 6. DRAW COMPLEXITY HEATMAP ON TABS
  else if (message.action === 'TRIGGER_DRAW_HEATMAP') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'DRAW_HEATMAP',
          heatmap: currentHeatmap
        }, (res) => sendResponse(res));
      }
    });
    return true;
  }

  else if (message.action === 'TRIGGER_CLEAR_HEATMAP') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'CLEAR_HEATMAP' }, (res) => sendResponse(res));
      }
    });
    return true;
  }

  // 7. SAVE SETTINGS
  else if (message.action === 'SAVE_API_SETTINGS') {
    saveSessionState(message.payload).then(() => sendResponse({ status: 'saved' }));
    return true;
  }

  return true;
});

// Handles page state changes recursively among agents
async function handleAgentPageStateUpdate(analysis: any, url: string, title: string, tabId?: number) {
  const session = await getSessionState();
  const activeProfile = getProfileForUrl(url);
  if (tabId) {
    chrome.tabs.sendMessage(tabId, {
      action: 'SET_SAFETY_PROFILE',
      extraSafety: activeProfile.extraSafety
    }).catch(() => {});
  }
  const visited = [...session.visitedPages];
  if (!visited.includes(url)) {
    visited.push(url);
    await logAction(`Navigated to: ${title}`);
  }

  // 1. Map Website Agent logic
  const { graph, complexity, heatmap } = websiteMappingAgent.mapWebsite(analysis, session.websiteGraph, orchestrator!);
  currentHeatmap = heatmap;

  // 2. Goal Progress & Self-Correction Recovery Agent checks
  let updatedGoal = session.currentGoal;
  if (updatedGoal) {
    // Step A: Run Recovery checks (Verify if step targets exists on page)
    const recoveryReport = recoveryAgent.verifyAndRecoverGoalStep(updatedGoal, analysis, orchestrator!);
    if (recoveryReport.recovered) {
      updatedGoal = recoveryReport.updatedGoal;
    }

    // Step B: Run Navigation Planner to update checkpoints progress
    updatedGoal = navigationPlanningAgent.updateProgress(updatedGoal, url, analysis, orchestrator!);
    if (updatedGoal.completed && !session.currentGoal?.completed) {
      await logAction(`Goal "${updatedGoal.title}" completed!`);
    }
  }

  // Save updated session state
  const stateUpdate = {
    visitedPages: visited,
    websiteGraph: graph,
    currentGoal: updatedGoal
  };
  await saveSessionState(stateUpdate);

  return {
    session: { ...session, ...stateUpdate },
    activeAnalysis: analysis,
    activeProfile,
    timeline: orchestrator!.getContext().timeline,
    mcpLogs: orchestrator!.getContext().mcpLogs,
    heatmap: currentHeatmap
  };
}
