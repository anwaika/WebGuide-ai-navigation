# WebGuide

### GPS for the Web — An AI-Powered Website Navigation Assistant

WebGuide is a Chrome extension designed to make navigating complex websites easier through AI-assisted guidance.

Instead of making users figure out where to click, WebGuide aims to understand what they want to accomplish, analyze the current webpage, identify relevant elements, and guide them through the process.

**The vision:** Browsing the web should be task-oriented, not navigation-oriented.

---

## Key Features

- **AI-Assisted Navigation:** Helps users understand and navigate unfamiliar websites.
- **DOM Analysis:** Inspects webpage structure, including headings, buttons, links, forms, and other interactive elements.
- **Element Highlighting:** Identifies and highlights potentially relevant elements on a webpage.
- **Multi-Agent Architecture:** Separates navigation, intent analysis, website mapping, safety, and recovery into specialized agents.
- **Website Mapping:** Analyzes webpage elements and their relationships to support navigation.
- **Goal Tracking:** Provides a foundation for breaking tasks into manageable steps.
- **Safety Awareness:** Includes safety checks and basic personally identifiable information detection.
- **AI Integration:** Supports Gemini API integration, with a local heuristic-based fallback.
- **Simple Explanation Mode:** Provides simplified explanations to make unfamiliar interfaces easier to understand.

---

## How It Works

WebGuide follows an agent-based architecture in which different components handle different aspects of the navigation process.

### Architecture

| Component | Responsibility |
|---|---|
| Orchestrator Agent | Coordinates the navigation workflow |
| Intent Agent | Classifies the user's navigation intent |
| Website Mapping Agent | Analyzes webpage structure and interactive elements |
| Navigation Planning Agent | Generates navigation steps |
| Explanation Agent | Explains webpage elements and actions |
| Safety Agent | Performs safety-related checks |
| Recovery Agent | Attempts to recover when navigation targets cannot be found |

### Navigation Workflow

1. The user describes what they want to accomplish.
2. WebGuide analyzes the active webpage.
3. The system identifies potentially relevant interactive elements.
4. The navigation workflow generates guidance.
5. Relevant elements can be highlighted to help the user locate them.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| TypeScript | Application logic |
| React 18 | User interface |
| Tailwind CSS | Styling |
| Vite | Build tooling |
| Chrome Extension Manifest V3 | Browser extension framework |
| Gemini API | AI-powered responses |
| Chrome Storage API | Local extension settings and state |

---

## Project Structure

```text
WebGuide/
│
├── public/
│   └── icons/
│
├── src/
│   ├── agents/
│   │   ├── explanationAgent.ts
│   │   ├── intentAgent.ts
│   │   ├── navigationPlanningAgent.ts
│   │   ├── orchestratorAgent.ts
│   │   ├── recoveryAgent.ts
│   │   ├── safetyAgent.ts
│   │   └── websiteMappingAgent.ts
│   │
│   ├── background/
│   │   └── index.ts
│   │
│   ├── content/
│   │   ├── domAnalyzer.ts
│   │   ├── highlighter.ts
│   │   ├── index.ts
│   │   ├── pageTracker.ts
│   │   ├── piiDetector.ts
│   │   ├── safety.ts
│   │   └── websiteGraph.ts
│   │
│   ├── services/
│   │   ├── actionRecorder.ts
│   │   ├── aiProvider.ts
│   │   ├── confidence.ts
│   │   ├── goalPlanner.ts
│   │   ├── mcpClient.ts
│   │   ├── recommendationEngine.ts
│   │   ├── searchEngine.ts
│   │   ├── sessionMemory.ts
│   │   └── siteAnalyzer.ts
│   │
│   ├── sidebar/
│   │   ├── components/
│   │   ├── styles/
│   │   ├── App.tsx
│   │   ├── index.html
│   │   └── main.tsx
│   │
│   └── future/
│       ├── automation/
│       ├── profiles/
│       └── vision/
│
├── manifest.json
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites

- Node.js
- npm
- Google Chrome
- A Gemini API key (optional, for AI-powered responses)

### 1. Clone the repository

```bash
git clone https://github.com/anwaika/WebGuide-ai-navigation.git
```

### 2. Navigate to the project directory

```bash
cd WebGuide-ai-navigation
```

### 3. Install dependencies

```bash
npm install
```

### 4. Build the extension

```bash
npm run build
```

### 5. Load the extension into Chrome

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Choose the generated `dist` folder.
5. Pin WebGuide to your Chrome toolbar.

The extension should now be available in Chrome.

---

## Gemini API Configuration

WebGuide supports Gemini API integration.

1. Obtain an API key through Google AI Studio.
2. Open the WebGuide extension.
3. Navigate to its settings.
4. Enter your API key.
5. Save the configuration.

Without an API key, WebGuide uses its local heuristic-based response system.

**Security note:** Keep your API key private. Never commit API keys or other credentials to the repository.

---

## Current Development Status

WebGuide is an actively evolving project. The current version establishes the extension interface, DOM analysis pipeline, agent architecture, and initial AI integration.

| Area | Current Status |
|---|---|
| Chrome Extension Integration | Implemented |
| Sidebar Interface | Implemented |
| DOM Analysis | Implemented |
| Element Highlighting | Implemented |
| Multi-Agent Architecture | Initial implementation |
| Gemini Integration | Implemented, requires API key |
| Local Heuristic Fallback | Implemented |
| Semantic Intent Understanding | Under development |
| Persistent Cross-Page Context | Under development |
| Advanced Navigation Planning | Under development |
| Autonomous Website Interaction | Future development |
| Real MCP Integration | Not yet implemented |

Some components currently use deterministic rules and heuristic matching rather than advanced reasoning. The MCP client is currently a prototype rather than a fully operational MCP transport.

---

## Roadmap

### Phase 1 — Foundation
- [x] Chrome Extension Manifest V3 setup
- [x] React-based sidebar interface
- [x] DOM analysis
- [x] Initial multi-agent architecture
- [x] Gemini API integration
- [x] Local fallback system

### Phase 2 — Intelligence and Context
- [ ] Improve semantic intent understanding
- [ ] Introduce context-aware element identification
- [ ] Maintain conversation context across page navigation
- [ ] Improve navigation planning
- [ ] Add more reliable element matching
- [ ] Improve failure recovery

### Phase 3 — Advanced Navigation
- [ ] Build persistent website navigation graphs
- [ ] Improve multi-step task execution
- [ ] Introduce adaptive navigation strategies
- [ ] Integrate real MCP-based tools
- [ ] Improve interaction reliability

### Phase 4 — Personalization and Automation
- [ ] Website-specific user profiles
- [ ] Adaptive assistance
- [ ] Advanced workflow automation
- [ ] Multimodal webpage understanding

---

## Privacy and Safety

WebGuide is designed with user safety in mind.

Current safety-related components include:
- Basic personally identifiable information detection.
- Navigation safety checks.
- DOM-based element analysis.
- Local extension settings and state storage.

The extension is still under development, and these mechanisms should not be considered a guarantee against unsafe interactions.

---

## Contributing

Contributions, suggestions, bug reports, and ideas are welcome.

If you are interested in AI agents, browser automation, human-computer interaction, or intelligent web navigation, feel free to explore the project and contribute.

---

## Author

**Anwaika Sanvi P T**

B.Tech — Artificial Intelligence and Data Science (Medical Engineering)

GitHub: [@anwaika](https://github.com/anwaika)

---

## The Bigger Idea

The internet has become increasingly powerful, but navigating it is still largely manual.

WebGuide explores a different approach: an intelligent assistant that understands user goals and helps translate them into actions across websites.

**Less searching. Less guessing. More doing.**

*WebGuide — GPS for the Web.*
