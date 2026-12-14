export interface AnalyzedElement {
  id: string;
  type: 'heading' | 'breadcrumb' | 'dropdown' | 'tab' | 'accordion' | 'card' | 'search' | 'pagination' | 'modal' | 'table' | 'button' | 'link' | 'general';
  text: string;
  selector: string;
  tag: string;
  placeholder?: string;
  value?: string;
  ariaLabel?: string;
  href?: string;
}

export interface DOMAnalysisResult {
  title: string;
  url: string;
  headings: AnalyzedElement[];
  breadcrumbs: AnalyzedElement[];
  dropdowns: AnalyzedElement[];
  tabs: AnalyzedElement[];
  accordions: AnalyzedElement[];
  cards: AnalyzedElement[];
  searchBars: AnalyzedElement[];
  pagination: AnalyzedElement[];
  modals: AnalyzedElement[];
  tables: AnalyzedElement[];
  buttons: AnalyzedElement[];
  links: AnalyzedElement[];
}

// Generate or retrieve unique WebGuide ID for DOM targeting
export function getOrSetElementId(el: HTMLElement): string {
  let id = el.getAttribute('data-webguide-id');
  if (!id) {
    id = `wg-${Math.random().toString(36).substring(2, 11)}`;
    el.setAttribute('data-webguide-id', id);
  }
  return id;
}

// Compute a basic CSS selector for debugging/reference
function getCssSelector(el: HTMLElement): string {
  if (el.id) return `#${el.id}`;
  if (el.className) {
    const firstClass = el.className.split(/\s+/)[0];
    if (firstClass && !firstClass.includes(':') && !firstClass.startsWith('wg-')) {
      return `${el.tagName.toLowerCase()}.${firstClass}`;
    }
  }
  return el.tagName.toLowerCase();
}

function isVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return (
    style.display !== 'none' &&
    style.visibility !== 'hidden' &&
    style.opacity !== '0' &&
    rect.width > 0 &&
    rect.height > 0
  );
}

export function analyzeDOM(): DOMAnalysisResult {
  const result: DOMAnalysisResult = {
    title: document.title,
    url: window.location.href,
    headings: [],
    breadcrumbs: [],
    dropdowns: [],
    tabs: [],
    accordions: [],
    cards: [],
    searchBars: [],
    pagination: [],
    modals: [],
    tables: [],
    buttons: [],
    links: [],
  };

  const allElements = Array.from(document.body.getElementsByTagName('*')) as HTMLElement[];

  allElements.forEach((el) => {
    if (!isVisible(el)) return;

    const tagName = el.tagName.toLowerCase();
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').substring(0, 150);
    const classes = el.className || '';
    const classStr = typeof classes === 'string' ? classes.toLowerCase() : '';
    const ariaLabel = el.getAttribute('aria-label') || '';
    const role = el.getAttribute('role') || '';

    // Helper to create basic node object
    const createNode = (type: AnalyzedElement['type']): AnalyzedElement => ({
      id: getOrSetElementId(el),
      type,
      text,
      selector: getCssSelector(el),
      tag: tagName,
      ariaLabel: ariaLabel || undefined,
    });

    // 1. HEADINGS
    if (/^h[1-6]$/.test(tagName)) {
      if (text.length > 0) {
        result.headings.push(createNode('heading'));
      }
      return;
    }

    // 2. SEARCH BARS
    if (
      (tagName === 'input' && (el as HTMLInputElement).type === 'search') ||
      (tagName === 'input' &&
        ((el as HTMLInputElement).placeholder || '').toLowerCase().includes('search')) ||
      (tagName === 'input' && (el.id.toLowerCase().includes('search') || (el.getAttribute('name') || '').toLowerCase().includes('search')))
    ) {
      const node = createNode('search');
      node.placeholder = (el as HTMLInputElement).placeholder || undefined;
      node.value = (el as HTMLInputElement).value || undefined;
      result.searchBars.push(node);
      return;
    }

    // 3. DROPDOWNS
    if (
      tagName === 'select' ||
      role === 'listbox' ||
      role === 'combobox' ||
      classStr.includes('dropdown-menu') ||
      classStr.includes('select-menu')
    ) {
      result.dropdowns.push(createNode('dropdown'));
      return;
    }

    // 4. BREADCRUMBS
    if (
      role === 'navigation' && classStr.includes('breadcrumb') ||
      classStr.includes('breadcrumbs') ||
      tagName === 'nav' && ariaLabel.toLowerCase().includes('breadcrumb')
    ) {
      result.breadcrumbs.push(createNode('breadcrumb'));
      return;
    }

    // 5. TABS
    if (
      role === 'tab' ||
      role === 'tablist' ||
      classStr.includes('tab-link') ||
      (classStr.includes('tab') && (tagName === 'button' || tagName === 'a') && classStr.includes('active'))
    ) {
      result.tabs.push(createNode('tab'));
      return;
    }

    // 6. ACCORDIONS
    if (
      tagName === 'details' ||
      tagName === 'summary' ||
      el.getAttribute('aria-expanded') !== null ||
      classStr.includes('accordion-header') ||
      classStr.includes('accordion-trigger') ||
      classStr.includes('collapse-toggle')
    ) {
      result.accordions.push(createNode('accordion'));
      return;
    }

    // 7. CARDS
    if (
      classStr.includes('card') ||
      classStr.includes('panel-card') ||
      classStr.includes('product-item') ||
      role === 'article' && (classStr.includes('box') || classStr.includes('tile'))
    ) {
      // Avoid duplicate listing of card components if nested card matches are found
      const parentCard = el.parentElement?.closest('.card, [class*="card"]');
      if (!parentCard) {
        result.cards.push(createNode('card'));
      }
      return;
    }

    // 8. PAGINATION
    if (
      classStr.includes('pagination') ||
      (role === 'navigation' && ariaLabel.toLowerCase().includes('page'))
    ) {
      result.pagination.push(createNode('pagination'));
      return;
    }

    // 9. MODALS
    if (
      role === 'dialog' ||
      role === 'alertdialog' ||
      classStr.includes('modal') ||
      classStr.includes('popup-dialog')
    ) {
      result.modals.push(createNode('modal'));
      return;
    }

    // 10. TABLES
    if (tagName === 'table' || role === 'grid' || classStr.includes('data-table')) {
      result.tables.push(createNode('table'));
      return;
    }

    // 11. BUTTONS
    if (
      tagName === 'button' ||
      role === 'button' ||
      (tagName === 'input' && ['button', 'submit', 'reset'].includes((el as HTMLInputElement).type))
    ) {
      if (text.length > 0 || ariaLabel.length > 0) {
        result.buttons.push(createNode('button'));
      }
      return;
    }

    // 12. LINKS
    if (tagName === 'a' && el.getAttribute('href')) {
      // Filter out links that perform javascript:void(0) or act as buttons
      const href = el.getAttribute('href') || '';
      if (!href.startsWith('javascript:') && text.length > 0) {
        const node = createNode('link');
        node.href = href;
        result.links.push(node);
      }
    }
  });

  return result;
}
