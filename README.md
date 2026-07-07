# WebGuide – AI Website Navigation Assistant

WebGuide is a multi-agent Chrome extension that acts as a GPS for the Web.

## Features
- Multi-Agent System
- Website Graph Construction
- Navigation Planning
- Simulation Mode
- PII Detection
- Recovery Agent
- Antigravity-style Dashboard
- MCP Tool Integration

## Architecture

Orchestrator Agent
├── Intent Agent
├── Website Mapping Agent
├── Navigation Planning Agent
├── Explanation Agent
├── Safety Agent
└── Recovery Agent

## Tech Stack
- TypeScript
- React
- Vite
- Chrome Extension (Manifest V3)
- Gemini
- MCP Tools

## Setup

```bash
npm install
npm run build
```

Load the extension in Chrome:

1. Open chrome://extensions
2. Enable Developer Mode
3. Click Load unpacked
4. Select the project folder.
