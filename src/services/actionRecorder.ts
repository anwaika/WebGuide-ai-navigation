const isExtensionEnv = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

export async function logAction(actionText: string): Promise<void> {
  const actions = await getActions();
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const logEntry = `[${timestamp}] ${actionText}`;
  actions.push(logEntry);

  if (isExtensionEnv) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ webguide_actions: actions }, () => {
        resolve();
      });
    });
  } else {
    localStorage.setItem('webguide_actions', JSON.stringify(actions));
  }
}

export async function getActions(): Promise<string[]> {
  if (isExtensionEnv) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['webguide_actions'], (result) => {
        if (result && result.webguide_actions) {
          resolve(result.webguide_actions);
        } else {
          resolve([]);
        }
      });
    });
  } else {
    const saved = localStorage.getItem('webguide_actions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  }
}

export async function clearActions(): Promise<void> {
  if (isExtensionEnv) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(['webguide_actions'], () => {
        resolve();
      });
    });
  } else {
    localStorage.removeItem('webguide_actions');
  }
}
