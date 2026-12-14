import { OrchestratorAgent } from './orchestratorAgent';

export interface PiiScanResult {
  piiDetected: boolean;
  detectedTypes: string[];
  warningMessage: string | null;
}

export class SafetyAgent {
  // Regex patterns for common sensitive IDs
  private piiPatterns = {
    Aadhaar: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // 12-digit Indian Aadhaar card
    PAN: /\b[A-Z]{5}\d{4}[A-Z]\b/i,           // Permanent Account Number (India)
    Passport: /\b[A-Z]\d{7}\b/i,                // Basic passport format
    CreditCard: /\b(?:\d[ -]*?){13,16}\b/       // 13-16 digit credit card number
  };

  public scanInputsForPii(
    inputs: { name: string; value: string }[],
    orchestrator: OrchestratorAgent
  ): PiiScanResult {
    orchestrator.logEvent('Safety Agent', 'Scanning form fields for PII leaks...', 'info');
    
    const detectedTypes: string[] = [];

    inputs.forEach((input) => {
      const val = input.value.trim();
      if (!val) return;

      Object.entries(this.piiPatterns).forEach(([type, pattern]) => {
        if (pattern.test(val)) {
          if (!detectedTypes.includes(type)) {
            detectedTypes.push(type);
          }
        }
      });
    });

    if (detectedTypes.length > 0) {
      const msg = `PII Leak Warning: Detected potential ${detectedTypes.join(', ')} data in input fields.`;
      orchestrator.logEvent('Safety Agent', msg, 'warning');
      return {
        piiDetected: true,
        detectedTypes,
        warningMessage: `WebGuide detected sensitive information (${detectedTypes.join(' & ')}) in your form inputs. Confirm that this is a secure government or verified portal before submitting.`
      };
    }

    orchestrator.logEvent('Safety Agent', 'PII Scan complete. No sensitive leaks detected.', 'success');
    return {
      piiDetected: false,
      detectedTypes: [],
      warningMessage: null
    };
  }
}
