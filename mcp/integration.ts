/**
 * WebGuide - MCP Tool Integration Layer
 * Defines tool bindings, input/output schemas, and error handling wrappers.
 */

import { InteractiveElement, GoalHistoryEntry } from '../types';

// ==========================================
// 1. Browser MCP (parseDOM)
// Called by: WebsiteMappingAgent / RecoveryAgent
// ==========================================
export const ParseDOMSchema = {
  name: 'parseDOM',
  description: 'Parses the active browser DOM to extract structure and interactive targets',
  input: {
    type: 'object',
    properties: {
      url: { type: 'string', description: 'The absolute URL of the page' },
      filterInteractiveOnly: { type: 'boolean', description: 'If true, returns only interactive elements' }
    },
    required: ['url']
  },
  output: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      url: { type: 'string' },
      interactiveElements: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            tagName: { type: 'string' },
            selector: { type: 'string' },
            textContext: { type: 'string' },
            isPIISensitive: { type: 'boolean' }
          }
        }
      },
      plainText: { type: 'string' }
    }
  }
};

export async function invokeBrowserMCP(url: string): Promise<any> {
  try {
    console.log(`[Browser MCP] Invoking parseDOM on ${url}`);
    
    // Simulation of MCP call response
    const mockResult = {
      title: 'Sign In Page',
      url: url,
      interactiveElements: [
        { id: 'usr', tagName: 'INPUT', selector: '#username', textContext: '', isPIISensitive: false }
      ],
      plainText: 'Please enter details to log in.'
    };

    return { success: true, result: mockResult };
  } catch (error: any) {
    console.error(`[Browser MCP Error]: Failed to parse DOM. Reason: ${error.message}`);
    return {
      success: false,
      error: { code: 'DOM_PARSING_FAILED', message: error.message || 'Unknown network error' }
    };
  }
}

// ==========================================
// 2. Filesystem MCP (saveGoalHistory)
// Called by: OrchestratorAgent
// ==========================================
export const SaveGoalHistorySchema = {
  name: 'saveGoalHistory',
  description: 'Persists session activity log to user workspace directory',
  input: {
    type: 'object',
    properties: {
      sessionId: { type: 'string' },
      history: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            timestamp: { type: 'number' },
            actionTaken: { type: 'string' },
            success: { type: 'boolean' }
          }
        }
      }
    },
    required: ['sessionId', 'history']
  },
  output: {
    type: 'object',
    properties: {
      filePath: { type: 'string' },
      bytesWritten: { type: 'number' }
    }
  }
};

export async function invokeFilesystemMCP(sessionId: string, history: GoalHistoryEntry[]): Promise<any> {
  try {
    console.log(`[Filesystem MCP] Saving history for session: ${sessionId}`);
    
    return {
      success: true,
      result: { filePath: `/var/log/webguide/${sessionId}.json`, bytesWritten: 1024 }
    };
  } catch (error: any) {
    console.error(`[Filesystem MCP Error]: Disk write failure. Details: ${error.message}`);
    return {
      success: false,
      error: { code: 'WRITE_FAILED', message: 'Read-only access or path does not exist' }
    };
  }
}

// ==========================================
// 3. Fetch MCP (fetchExternalPolicy)
// Called by: SafetyAgent / IntentAgent
// ==========================================
export const FetchExternalPolicySchema = {
  name: 'fetchExternalPolicy',
  description: 'Fetches external security guidelines and regulatory policies',
  input: {
    type: 'object',
    properties: {
      policyUrl: { type: 'string', description: 'URL pointing to policy rules' }
    },
    required: ['policyUrl']
  },
  output: {
    type: 'object',
    properties: {
      policies: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            domain: { type: 'string' },
            forbiddenActions: { type: 'array', items: { type: 'string' } }
          }
        }
      }
    }
  }
};

export async function invokeFetchMCP(policyUrl: string): Promise<any> {
  try {
    console.log(`[Fetch MCP] Pulling security guidelines: ${policyUrl}`);
    
    return {
      success: true,
      result: {
        policies: [
          { domain: '*', forbiddenActions: ['inputPasswordWithoutHTTPS', 'bypassCAPTCHA'] }
        ]
      }
    };
  } catch (error: any) {
    return {
      success: false,
      error: { code: 'FETCH_TIMEOUT', message: 'Failed to access remote policy manifest' }
    };
  }
}

// ==========================================
// 4. PDF MCP (parsePDFDocument)
// Called by: ExplanationAgent / IntentAgent
// ==========================================
export const ParsePDFDocumentSchema = {
  name: 'parsePDFDocument',
  description: 'Parses local or web PDF files (e.g. government guidelines, forms instructions) to extract text contents',
  input: {
    type: 'object',
    properties: {
      pdfUrlOrPath: { type: 'string' }
    },
    required: ['pdfUrlOrPath']
  },
  output: {
    type: 'object',
    properties: {
      textContent: { type: 'string' },
      pagesCount: { type: 'number' }
    }
  }
};

export async function invokePDFMCP(pdfUrlOrPath: string): Promise<any> {
  try {
    console.log(`[PDF MCP] Reading document at path: ${pdfUrlOrPath}`);
    
    return {
      success: true,
      result: { textContent: 'Form 1040 instructions: Page 1 ...', pagesCount: 12 }
    };
  } catch (error: any) {
    return {
      success: false,
      error: { code: 'PDF_DECRYPTION_ERROR', message: 'Document password-protected or corrupt' }
    };
  }
}
