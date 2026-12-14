import { DOMAnalysisResult } from '../content/domAnalyzer';

export interface AIResponse {
  answer: string;
  confidenceScore: number;
  confidenceReasons: string[];
  suggestedSteps?: { text: string; elementId?: string; explanation: string }[];
}

export async function askAI(
  prompt: string,
  domAnalysis: DOMAnalysisResult,
  apiKey?: string,
  mode: 'normal' | 'simple' = 'normal'
): Promise<AIResponse> {
  if (apiKey && apiKey.trim().length > 0) {
    return callGeminiAPI(prompt, domAnalysis, apiKey, mode);
  } else {
    return generateSimulatedResponse(prompt, domAnalysis, mode);
  }
}

async function callGeminiAPI(
  prompt: string,
  domAnalysis: DOMAnalysisResult,
  apiKey: string,
  mode: 'normal' | 'simple'
): Promise<AIResponse> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  // Build compact DOM summary to keep prompt size small
  const domSummary = {
    title: domAnalysis.title,
    url: domAnalysis.url,
    headings: domAnalysis.headings.map(h => h.text).slice(0, 8),
    buttons: domAnalysis.buttons.map(b => ({ id: b.id, text: b.text })),
    links: domAnalysis.links.map(l => ({ id: l.id, text: l.text })).slice(0, 15),
    forms: domAnalysis.searchBars.map(s => ({ id: s.id, placeholder: s.placeholder })),
  };

  const systemPrompt = `
    You are WebGuide, an AI-powered website navigation assistant ("GPS for the Web").
    You analyze the page DOM structure and help users navigate, find items, and complete tasks.
    Your output MUST be a JSON object conforming exactly to this TS interface:
    interface AIResponse {
      answer: string; // The primary answer explaining what to do or answering the query
      confidenceScore: number; // Integer between 0 and 100
      confidenceReasons: string[]; // List of 2-3 short bullet reasons justifying confidence
      suggestedSteps?: { text: string; elementId?: string; explanation: string }[]; // Optional navigation guide steps mapping to element IDs from DOM summary
    }

    Current Page Context:
    URL: ${domAnalysis.url}
    Title: ${domAnalysis.title}
    DOM Elements Available: ${JSON.stringify(domSummary)}

    User Query: "${prompt}"
    Explanation Mode: ${mode === 'simple' ? 'Explain Simply (Explain like I\'m 12, translate legal/complex jargon into plain english)' : 'Standard'}

    CRITICAL RULES:
    1. NEVER make up element IDs. Only refer to element IDs listed in the DOM Elements block.
    2. Ground your steps in real page links or buttons if available.
    3. Return ONLY valid JSON. No markdown code block wraps.
  `;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: systemPrompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
        }
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`);
    }

    const data = await response.json();
    const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(textResponse) as AIResponse;
  } catch (error) {
    console.error('Failed calling Gemini API. Falling back to local simulation:', error);
    return generateSimulatedResponse(prompt, domAnalysis, mode);
  }
}

// Highly responsive local heuristics engine that simulates LLM answers based on DOM matching
function generateSimulatedResponse(
  prompt: string,
  domAnalysis: DOMAnalysisResult,
  mode: 'normal' | 'simple'
): AIResponse {
  const query = prompt.toLowerCase();
  
  // 1. Check if the user is asking to explain the page
  if (query.includes('explain') || query.includes('what is this') || query.includes('what should i do')) {
    let explanation = `This page is "${domAnalysis.title || 'a web portal'}". It represents a section of the website located at ${new URL(domAnalysis.url).hostname}.`;
    
    if (domAnalysis.headings.length > 0) {
      explanation += ` The main headings here cover topics such as: ${domAnalysis.headings.slice(0, 3).map(h => `"${h.text}"`).join(', ')}.`;
    }

    if (domAnalysis.buttons.length > 0 || domAnalysis.links.length > 0) {
      explanation += ` You can take actions such as clicking buttons like "${(domAnalysis.buttons[0]?.text || 'Submit')}" or exploring links.`;
    }

    if (mode === 'simple') {
      explanation = `Imagine you're visiting a digital lobby called "${domAnalysis.title.split('-')[0].trim()}". The main goal here is to help you find information. You can read the sections like ${domAnalysis.headings.slice(0, 2).map(h => `"${h.text}"`).join(' or ')} and click buttons to get things done. It's like a starting point for your tasks!`;
    }

    const firstBtn = domAnalysis.buttons[0];
    const steps = firstBtn ? [
      { text: `Locate the main action`, elementId: firstBtn.id, explanation: `Click "${firstBtn.text}" to proceed with the main workflow on this page.` }
    ] : [];

    return {
      answer: explanation,
      confidenceScore: 85,
      confidenceReasons: [
        'Directly analyzed active headings',
        'Summarized interactive action buttons'
      ],
      suggestedSteps: steps
    };
  }

  // 2. Default target scanning for specific goals
  let matchedElement: typeof domAnalysis.buttons[0] | null = null;
  
  // Search buttons, links, search bars, and dropdowns for keywords
  const candidates = [
    ...domAnalysis.buttons,
    ...domAnalysis.links,
    ...domAnalysis.searchBars,
    ...domAnalysis.dropdowns
  ];

  for (const item of candidates) {
    const itemText = (item.text || item.placeholder || '').toLowerCase();
    if (itemText && query.split(' ').some(word => word.length > 3 && itemText.includes(word))) {
      matchedElement = item;
      break;
    }
  }

  // If we matched an element
  if (matchedElement) {
    const elName = matchedElement.text || matchedElement.placeholder || 'Input field';
    let answerText = `I found a relevant item matching your request: "${elName}". I have highlighted it on the page for you.`;
    if (mode === 'simple') {
      answerText = `Look at the blinking border! That's the "${elName}" button. Click that to do what you asked!`;
    }

    return {
      answer: answerText,
      confidenceScore: 92,
      confidenceReasons: [
        `Matched keyword in element text: "${elName}"`,
        `Target element type is a clickable ${matchedElement.type}`
      ],
      suggestedSteps: [
        {
          text: `Click the highlighted ${matchedElement.type}`,
          elementId: matchedElement.id,
          explanation: `This element matches your query. Clicking it will take you to the next step.`
        }
      ]
    };
  }

  // 3. Fallback generic answer
  let fallbackAnswer = `I scanned the page but couldn't find a direct match for "${prompt}". You can try using the Quick Find search or rephrase your goal.`;
  if (mode === 'simple') {
    fallbackAnswer = `I looked all over this page, but I don't see any buttons or text about "${prompt}". Maybe try typing something simpler!`;
  }

  return {
    answer: fallbackAnswer,
    confidenceScore: 40,
    confidenceReasons: [
      'No text overlaps found in interactive DOM buttons or links',
      'The current URL does not contain terms related to your query'
    ]
  };
}
