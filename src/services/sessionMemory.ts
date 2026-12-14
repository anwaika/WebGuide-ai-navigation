import { Goal } from './goalPlanner';
import { WebsiteGraph } from '../content/websiteGraph';

export interface SessionState {
  currentGoal: Goal | null;
  visitedPages: string[];
  websiteGraph: WebsiteGraph;
  previousSearches: string[];
  clickedElements: string[];
  apiKey: string;
  mode: 'normal' | 'simple';
}

const DEFAULT_STATE: SessionState = {
  currentGoal: null,
  visitedPages: [],
  websiteGraph: {},
  previousSearches: [],
  clickedElements: [],
  apiKey: '',
  mode: 'normal',
};

// Check if chrome extension APIs are available
const isExtensionEnv = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

export async function getSessionState(): Promise<SessionState> {
  if (isExtensionEnv) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['webguide_session'], (result) => {
        if (result && result.webguide_session) {
          resolve({ ...DEFAULT_STATE, ...result.webguide_session });
        } else {
          resolve(DEFAULT_STATE);
        }
      });
    });
  } else {
    // Fallback to localStorage for web previews/development
    const saved = localStorage.getItem('webguide_session');
    if (saved) {
      try {
        return { ...DEFAULT_STATE, ...JSON.parse(saved) };
      } catch (e) {
        return DEFAULT_STATE;
      }
    }
    return DEFAULT_STATE;
  }
}

export async function saveSessionState(state: Partial<SessionState>): Promise<void> {
  const currentState = await getSessionState();
  const newState = { ...currentState, ...state };

  if (isExtensionEnv) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ webguide_session: newState }, () => {
        resolve();
      });
    });
  } else {
    localStorage.setItem('webguide_session', JSON.stringify(newState));
  }
}

export async function clearSessionState(): Promise<void> {
  if (isExtensionEnv) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(['webguide_session'], () => {
        resolve();
      });
    });
  } else {
    localStorage.removeItem('webguide_session');
  }
}
