let currentHighlightOverlay: HTMLDivElement | null = null;
let currentTooltip: HTMLDivElement | null = null;
let resizeListener: (() => void) | null = null;
let scrollListener: (() => void) | null = null;
let activeHeatmapOverlays: HTMLDivElement[] = [];

export function clearHighlight(): void {
  if (currentHighlightOverlay) {
    currentHighlightOverlay.remove();
    currentHighlightOverlay = null;
  }
  if (currentTooltip) {
    currentTooltip.remove();
    currentTooltip = null;
  }
  if (resizeListener) {
    window.removeEventListener('resize', resizeListener);
    resizeListener = null;
  }
  if (scrollListener) {
    window.removeEventListener('scroll', scrollListener);
    scrollListener = null;
  }
}

export function highlightElement(elementId: string, explanation: string): void {
  clearHighlight();

  const targetEl = document.querySelector(`[data-webguide-id="${elementId}"]`) as HTMLElement;
  if (!targetEl) return;

  targetEl.scrollIntoView({
    behavior: 'smooth',
    block: 'center',
    inline: 'nearest',
  });

  const overlay = document.createElement('div');
  overlay.className = 'webguide-highlight-overlay';
  
  Object.assign(overlay.style, {
    position: 'absolute',
    border: '3px solid #6366f1',
    borderRadius: '8px',
    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.4), 0 0 15px #6366f1',
    pointerEvents: 'none',
    zIndex: '9999998',
    transition: 'all 0.3s ease',
  });

  const tooltip = document.createElement('div');
  tooltip.className = 'webguide-highlight-tooltip';
  
  Object.assign(tooltip.style, {
    position: 'absolute',
    backgroundColor: '#1f2937',
    color: '#ffffff',
    padding: '12px 16px',
    borderRadius: '12px',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
    zIndex: '9999999',
    fontSize: '14px',
    lineHeight: '1.4',
    fontFamily: 'Inter, system-ui, sans-serif',
    maxWidth: '280px',
    border: '1px solid #374151',
    pointerEvents: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  });

  tooltip.innerHTML = `
    <div style="font-weight: 600; color: #a5b4fc; display: flex; align-items: center; justify-content: space-between;">
      <span>WebGuide Action</span>
      <button id="wg-close-tooltip" style="background: none; border: none; color: #9ca3af; cursor: pointer; font-size: 16px; padding: 0 4px;">&times;</button>
    </div>
    <div style="color: #e5e7eb;">${explanation}</div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(tooltip);

  currentHighlightOverlay = overlay;
  currentTooltip = tooltip;

  const closeBtn = tooltip.querySelector('#wg-close-tooltip');
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      clearHighlight();
    });
  }

  const updatePosition = () => {
    if (!targetEl || !overlay || !tooltip) return;
    const rect = targetEl.getBoundingClientRect();
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

    Object.assign(overlay.style, {
      top: `${rect.top + scrollTop - 4}px`,
      left: `${rect.left + scrollLeft - 4}px`,
      width: `${rect.width + 8}px`,
      height: `${rect.height + 8}px`,
    });

    let tooltipTop = rect.bottom + scrollTop + 12;
    let tooltipLeft = rect.left + scrollLeft;

    const tooltipWidth = 280;
    if (rect.left + tooltipWidth > window.innerWidth) {
      tooltipLeft = window.innerWidth - tooltipWidth - 20 + scrollLeft;
    }
    if (tooltipLeft < 10) tooltipLeft = 10;

    if (rect.bottom + 150 > window.innerHeight) {
      tooltipTop = rect.top + scrollTop - tooltip.offsetHeight - 12;
    }

    Object.assign(tooltip.style, {
      top: `${tooltipTop}px`,
      left: `${tooltipLeft}px`,
    });
  };

  setTimeout(updatePosition, 100);
  resizeListener = updatePosition;
  scrollListener = updatePosition;
  window.addEventListener('resize', resizeListener);
  window.addEventListener('scroll', scrollListener);
}

// 2. WEBSITE COMPLEXITY HEATMAP OVERLAYS
export function drawComplexityHeatmap(heatmap: { id: string; complexity: 'easy' | 'medium' | 'complex' }[]): void {
  clearComplexityHeatmap();

  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

  heatmap.forEach((item) => {
    const el = document.querySelector(`[data-webguide-id="${item.id}"]`) as HTMLElement;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const overlay = document.createElement('div');
    overlay.className = 'webguide-heatmap-overlay';

    let color = '#10b981'; // Green (easy)
    if (item.complexity === 'medium') color = '#f59e0b'; // Yellow
    if (item.complexity === 'complex') color = '#ef4444'; // Red

    Object.assign(overlay.style, {
      position: 'absolute',
      top: `${rect.top + scrollTop - 2}px`,
      left: `${rect.left + scrollLeft - 2}px`,
      width: `${rect.width + 4}px`,
      height: `${rect.height + 4}px`,
      border: `2px solid ${color}`,
      borderRadius: '6px',
      backgroundColor: `${color}1A`, // 10% opacity color fill
      boxShadow: `0 0 8px ${color}33`,
      pointerEvents: 'none',
      zIndex: '9999997',
      transition: 'opacity 0.2s ease',
    });

    document.body.appendChild(overlay);
    activeHeatmapOverlays.push(overlay);
  });
}

export function clearComplexityHeatmap(): void {
  activeHeatmapOverlays.forEach(overlay => overlay.remove());
  activeHeatmapOverlays = [];
}
