import { analyzeDOM } from './domAnalyzer';
import { highlightElement, clearHighlight, drawComplexityHeatmap, clearComplexityHeatmap } from './highlighter';
import { initSafetyInterceptor, setExtraSafetyMode } from './safety';
import { initPageTracker } from './pageTracker';
import { initPiiDetector } from './piiDetector';

let sidebarContainer: HTMLDivElement | null = null;
let sidebarIframe: HTMLIFrameElement | null = null;

function injectSidebar() {
  if (document.getElementById('webguide-sidebar-container')) return;

  sidebarContainer = document.createElement('div');
  sidebarContainer.id = 'webguide-sidebar-container';
  
  Object.assign(sidebarContainer.style, {
    position: 'fixed',
    top: '0',
    right: '-420px',
    width: '400px',
    height: '100vh',
    zIndex: '2147483647',
    boxShadow: '-10px 0 30px rgba(0, 0, 0, 0.15)',
    transition: 'right 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
    backgroundColor: 'transparent',
  });

  sidebarIframe = document.createElement('iframe');
  sidebarIframe.src = chrome.runtime.getURL('sidebar.html');
  
  Object.assign(sidebarIframe.style, {
    width: '100%',
    height: '100%',
    border: 'none',
    borderRadius: '16px 0 0 16px',
    backgroundColor: '#ffffff',
  });

  sidebarContainer.appendChild(sidebarIframe);
  document.body.appendChild(sidebarContainer);

  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'webguide-sidebar-toggle-btn';
  toggleBtn.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
    </svg>
  `;
  
  Object.assign(toggleBtn.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: '#6366f1',
    color: '#ffffff',
    border: 'none',
    boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
    cursor: 'pointer',
    zIndex: '2147483646',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.2s ease, background-color 0.2s ease',
  });

  toggleBtn.addEventListener('mouseenter', () => {
    toggleBtn.style.transform = 'scale(1.08)';
    toggleBtn.style.backgroundColor = '#4f46e5';
  });

  toggleBtn.addEventListener('mouseleave', () => {
    toggleBtn.style.transform = 'scale(1)';
    toggleBtn.style.backgroundColor = '#6366f1';
  });

  let isOpen = false;
  const toggleSidebar = () => {
    isOpen = !isOpen;
    if (isOpen) {
      sidebarContainer!.style.right = '0';
      toggleBtn.style.transform = 'rotate(135deg) scale(0.9)';
      toggleBtn.style.backgroundColor = '#4b5563';
    } else {
      sidebarContainer!.style.right = '-420px';
      toggleBtn.style.transform = 'rotate(0deg) scale(1)';
      toggleBtn.style.backgroundColor = '#6366f1';
    }
  };

  toggleBtn.addEventListener('click', toggleSidebar);
  document.body.appendChild(toggleBtn);
}

// Listen for messages from background/sidebar scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'HIGHLIGHT_ELEMENT') {
    highlightElement(message.elementId, message.explanation);
    sendResponse({ status: 'highlighted' });
  } else if (message.action === 'CLEAR_HIGHLIGHT') {
    clearHighlight();
    sendResponse({ status: 'cleared' });
  } else if (message.action === 'GET_DOM_ANALYSIS') {
    const analysis = analyzeDOM();
    sendResponse({ analysis });
  } else if (message.action === 'TOGGLE_SIDEBAR') {
    const toggleBtn = document.getElementById('webguide-sidebar-toggle-btn');
    if (toggleBtn) {
      toggleBtn.click();
    }
    sendResponse({ status: 'toggled' });
  } else if (message.action === 'DRAW_HEATMAP') {
    drawComplexityHeatmap(message.heatmap);
    sendResponse({ status: 'heatmap_drawn' });
  } else if (message.action === 'CLEAR_HEATMAP') {
    clearComplexityHeatmap();
    sendResponse({ status: 'heatmap_cleared' });
  } else if (message.action === 'SET_SAFETY_PROFILE') {
    setExtraSafetyMode(Boolean(message.extraSafety));
    sendResponse({ status: 'safety_profile_updated' });
  }
  return true;
});

// Initialize everything on page load
function init() {
  injectSidebar();
  initSafetyInterceptor();

  // Initialize PII leak detector scan listeners
  initPiiDetector((detectedTypes) => {
    chrome.runtime.sendMessage({
      action: 'PII_LEAK_ALERTED',
      payload: {
        piiDetected: detectedTypes.length > 0,
        detectedTypes
      }
    }).catch(() => {
      // Ignore broadcast warnings if sidebar is closed
    });
  });
  
  initPageTracker(() => {
    const analysis = analyzeDOM();
    chrome.runtime.sendMessage({
      action: 'PAGE_STATE_UPDATED',
      payload: {
        analysis,
        url: window.location.href,
        title: document.title,
      }
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
