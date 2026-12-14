const piiPatterns = {
  Aadhaar: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
  PAN: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
  Passport: /\b[A-Z]\d{7}\b/i,
  CreditCard: /\b(?:\d[ -]*?){13,16}\b/
};

export function initPiiDetector(onPiiAlert: (detectedTypes: string[]) => void): void {
  const scanInput = (inputEl: HTMLInputElement) => {
    const val = inputEl.value.trim();
    const detected: string[] = [];

    if (val) {
      Object.entries(piiPatterns).forEach(([type, pattern]) => {
        if (pattern.test(val)) {
          detected.push(type);
        }
      });
    }

    if (detected.length > 0) {
      // Apply highly visible warning outline style
      inputEl.style.outline = '3px dashed #f59e0b'; // Amber outline
      inputEl.style.outlineOffset = '2px';
      inputEl.setAttribute('data-webguide-pii-alert', 'true');
      onPiiAlert(detected);
    } else {
      // Clear alert style if resolved
      if (inputEl.getAttribute('data-webguide-pii-alert') === 'true') {
        inputEl.style.outline = '';
        inputEl.style.outlineOffset = '';
        inputEl.removeAttribute('data-webguide-pii-alert');
        onPiiAlert([]); // Notify clear
      }
    }
  };

  // Listen to input changes in the DOM
  document.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      const type = target.type || 'text';
      if (['text', 'tel', 'number', 'search', 'email'].includes(type)) {
        scanInput(target);
      }
    }
  });
}
