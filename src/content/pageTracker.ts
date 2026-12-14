// Detects and throttles page changes (URL and substantial DOM mutations)
export function initPageTracker(onPageUpdate: () => void): void {
  let lastUrl = window.location.href;
  let throttleTimeout: number | null = null;

  const triggerUpdate = () => {
    if (throttleTimeout) {
      clearTimeout(throttleTimeout);
    }
    throttleTimeout = window.setTimeout(() => {
      onPageUpdate();
    }, 800) as unknown as number; // Debounce changes by 800ms
  };

  // 1. Listen for standard history change events
  window.addEventListener('popstate', () => {
    lastUrl = window.location.href;
    triggerUpdate();
  });

  window.addEventListener('hashchange', () => {
    lastUrl = window.location.href;
    triggerUpdate();
  });

  // 2. Intercept pushState & replaceState to capture programmatic navigation (SPA routers like React Router)
  const originalPushState = history.pushState;
  history.pushState = function (...args) {
    originalPushState.apply(this, args);
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      triggerUpdate();
    }
  };

  const originalReplaceState = history.replaceState;
  history.replaceState = function (...args) {
    originalReplaceState.apply(this, args);
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      triggerUpdate();
    }
  };

  // 3. Monitor DOM mutations (to capture dynamic modals, tab changes, dynamic inputs loaded asynchronously)
  const observer = new MutationObserver((mutations) => {
    let meaningfulMutation = false;
    
    for (const mutation of mutations) {
      // Check if nodes were added/removed or attribute changes occurred on key interactive elements
      if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
        // Ignore mutations within WebGuide's own UI elements (e.g., overlay elements, sidebar)
        const hasExternalAdditions = Array.from(mutation.addedNodes).some(
          node => !(node as HTMLElement).closest?.('.webguide-highlight-overlay, .webguide-highlight-tooltip, #webguide-sidebar-container')
        );
        if (hasExternalAdditions) {
          meaningfulMutation = true;
          break;
        }
      }
    }

    if (meaningfulMutation) {
      triggerUpdate();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'aria-expanded', 'role'],
  });

  // Trigger initial update on load
  triggerUpdate();
}
