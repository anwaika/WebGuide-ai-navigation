export interface GraphNode {
  path: string;       // Normalized path, e.g. "/services/passport"
  title: string;      // Label of the section or page
  type: 'home' | 'category' | 'page' | 'action';
  parentPath: string | null;
  childrenPaths: string[];
  elements: { id: string; text: string; type: string }[];
}

export interface WebsiteGraph {
  [path: string]: GraphNode;
}

// Helper to normalize URL paths for graph keys
export function normalizePath(urlStr: string): string {
  try {
    const url = new URL(urlStr);
    let path = url.pathname;
    if (path.endsWith('/') && path.length > 1) {
      path = path.slice(0, -1);
    }
    return path || '/';
  } catch (e) {
    return '/';
  }
}

// Build or update the graph based on the current page's DOM analysis
import { DOMAnalysisResult } from './domAnalyzer';

export function buildPageGraph(
  domAnalysis: DOMAnalysisResult,
  existingGraph: WebsiteGraph = {}
): WebsiteGraph {
  const graph = { ...existingGraph };
  const currentUrl = domAnalysis.url;
  const currentPath = normalizePath(currentUrl);

  // 1. Ensure Home node exists
  if (!graph['/']) {
    graph['/'] = {
      path: '/',
      title: 'Home',
      type: 'home',
      parentPath: null,
      childrenPaths: [],
      elements: [],
    };
  }

  // 2. Derive path hierarchy from URL segments (e.g. /services/passport/renew)
  const segments = currentPath.split('/').filter(Boolean);
  let accumulatedPath = '';
  let lastPath = '/';

  segments.forEach((segment, idx) => {
    accumulatedPath += '/' + segment;
    const isLast = idx === segments.length - 1;
    const segmentTitle = segment
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());

    if (!graph[accumulatedPath]) {
      graph[accumulatedPath] = {
        path: accumulatedPath,
        title: isLast ? domAnalysis.title.split('|')[0].split('-')[0].trim() : segmentTitle,
        type: isLast ? 'page' : 'category',
        parentPath: lastPath,
        childrenPaths: [],
        elements: [],
      };

      // Add as child to parent
      if (!graph[lastPath].childrenPaths.includes(accumulatedPath)) {
        graph[lastPath].childrenPaths.push(accumulatedPath);
      }
    }
    lastPath = accumulatedPath;
  });

  // 3. Extract Hierarchy from Breadcrumbs
  if (domAnalysis.breadcrumbs.length > 0) {
    // Breadcrumbs usually list path segments sequentially
    let prevBreadcrumbPath = '/';
    domAnalysis.breadcrumbs.forEach((bc, idx) => {
      // Clean breadcrumb text
      const cleanBcText = bc.text.trim();
      if (!cleanBcText) return;

      // Guess a path for breadcrumb based on text or parent folder
      const bcPath = idx === 0 ? '/' : `${prevBreadcrumbPath}/${cleanBcText.toLowerCase().replace(/\s+/g, '-')}`;
      
      if (!graph[bcPath] && bcPath !== '/') {
        graph[bcPath] = {
          path: bcPath,
          title: cleanBcText,
          type: 'category',
          parentPath: prevBreadcrumbPath,
          childrenPaths: [],
          elements: [],
        };
        if (!graph[prevBreadcrumbPath].childrenPaths.includes(bcPath)) {
          graph[prevBreadcrumbPath].childrenPaths.push(bcPath);
        }
      }
      prevBreadcrumbPath = bcPath;
    });
  }

  // 4. Map important interactive actions/forms on the current page to the graph node
  const pageNode = graph[currentPath] || {
    path: currentPath,
    title: domAnalysis.title.split('|')[0].split('-')[0].trim() || 'Active Page',
    type: 'page',
    parentPath: '/',
    childrenPaths: [],
    elements: [],
  };

  pageNode.elements = [
    ...domAnalysis.searchBars.map(s => ({ id: s.id, text: s.placeholder || 'Search bar', type: 'search' })),
    ...domAnalysis.buttons.slice(0, 5).map(b => ({ id: b.id, text: b.text, type: 'button' })),
    ...domAnalysis.dropdowns.slice(0, 3).map(d => ({ id: d.id, text: d.text || 'Selection dropdown', type: 'dropdown' })),
    ...domAnalysis.tables.slice(0, 2).map(t => ({ id: t.id, text: 'Data Table', type: 'table' })),
  ];

  graph[currentPath] = pageNode;

  // 5. Gather potential next-page links from current page links
  let currentOrigin = '';
  try {
    currentOrigin = new URL(currentUrl).origin;
  } catch (e) {
    currentOrigin = '';
  }

  domAnalysis.links.forEach((link) => {
    const rawHref = (link.href || '').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
      return;
    }

    let resolvedUrl: URL;
    try {
      resolvedUrl = new URL(rawHref, currentUrl);
    } catch (e) {
      return;
    }

    // Ignore external origins
    if (currentOrigin && resolvedUrl.origin !== currentOrigin) return;

    const normalizedLinkPath = normalizePath(resolvedUrl.href);
    if (normalizedLinkPath === currentPath || normalizedLinkPath === '/') return;

    if (!graph[normalizedLinkPath]) {
      graph[normalizedLinkPath] = {
        path: normalizedLinkPath,
        title: link.text.slice(0, 50) || normalizedLinkPath,
        type: 'page',
        parentPath: currentPath,
        childrenPaths: [],
        elements: [],
      };

      if (!graph[currentPath].childrenPaths.includes(normalizedLinkPath)) {
        graph[currentPath].childrenPaths.push(normalizedLinkPath);
      }
    }
  });

  return graph;
}
