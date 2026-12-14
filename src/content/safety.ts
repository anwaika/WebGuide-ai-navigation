let activeSafetyOverlay: HTMLDivElement | null = null;
let extraSafetyMode = false;
const riskKeywords = ['submit', 'delete', 'pay', 'purchase', 'confirm', 'agree', 'buy', 'transfer', 'sign', 'acknowledge', 'accept'];

export function setExtraSafetyMode(enabled: boolean): void {
  extraSafetyMode = enabled;
}

export function initSafetyInterceptor(): void {
  // Listen for click events on elements that look like buttons
  document.addEventListener('click', handleElementClick, true);
  
  // Listen for form submissions
  document.addEventListener('submit', handleFormSubmit, true);
}

function handleElementClick(event: MouseEvent): void {
  const target = event.target as HTMLElement;
  const selector = extraSafetyMode
    ? 'button, input[type="button"], input[type="submit"], [role="button"], a[href]'
    : 'button, input[type="button"], input[type="submit"], [role="button"]';
  const button = target.closest(selector) as HTMLElement;
  
  if (!button) return;

  const btnText = (button.textContent || '').trim().toLowerCase();
  const btnVal = button instanceof HTMLInputElement ? button.value.toLowerCase() : '';
  const idAttr = button.id.toLowerCase();
  const classStr = typeof button.className === 'string' ? button.className.toLowerCase() : '';

  const isRisk = riskKeywords.some(keyword => 
    btnText.includes(keyword) || 
    btnVal.includes(keyword) || 
    idAttr.includes(keyword) ||
    classStr.includes(keyword)
  );

  if (isRisk) {
    // Check if we already approved this element in the current event loop
    if (button.getAttribute('data-webguide-safety-approved') === 'true') {
      button.removeAttribute('data-webguide-safety-approved');
      return; // Let click proceed
    }

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    showSafetyModal('Action Confirmation', `You clicked a button that may perform a critical action: "<strong>${button.textContent || (button as HTMLInputElement).value || 'Submit'}</strong>".`, () => {
      // User approved: mark and click again
      button.setAttribute('data-webguide-safety-approved', 'true');
      button.click();
    });
  }
}

function handleFormSubmit(event: SubmitEvent): void {
  const form = event.target as HTMLFormElement;
  
  if (form.getAttribute('data-webguide-safety-approved') === 'true') {
    form.removeAttribute('data-webguide-safety-approved');
    return; // Let submit proceed
  }

  // Intercept the submission
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();

  // Find some details about the form to present to user
  const inputs = Array.from(form.querySelectorAll('input'));
  const textInputs = inputs.filter(i => ['text', 'email', 'tel', 'number'].includes(i.type));
  const inputSummary = textInputs
    .map(i => {
      const label = document.querySelector(`label[for="${i.id}"]`)?.textContent || i.placeholder || i.name || 'Input';
      return `<li><strong>${label}</strong>: ${i.value || '(empty)'}</li>`;
    })
    .slice(0, 5)
    .join('');

  const message = `
    <div>WebGuide detected a form submission. Forms can transmit legal data, registrations, or payments.</div>
    ${inputSummary ? `<div style="margin-top: 8px; background: #f3f4f6; color: #1f2937; padding: 10px; border-radius: 8px; font-size: 13px;"><ul style="margin: 0; padding-left: 16px;">${inputSummary}</ul></div>` : ''}
  `;

  showSafetyModal('Form Submission Check', message, () => {
    // User approved: mark and submit form
    form.setAttribute('data-webguide-safety-approved', 'true');
    form.submit();
  });
}

function showSafetyModal(title: string, htmlMessage: string, onApprove: () => void): void {
  if (activeSafetyOverlay) {
    activeSafetyOverlay.remove();
  }

  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100vw',
    height: '100vh',
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    backdropFilter: 'blur(4px)',
    zIndex: '10000000',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'Inter, system-ui, sans-serif',
  });

  const modal = document.createElement('div');
  Object.assign(modal.style, {
    backgroundColor: '#ffffff',
    color: '#1f2937',
    width: '90%',
    maxWidth: '420px',
    borderRadius: '16px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    border: '1px solid #e5e7eb',
  });

  modal.innerHTML = `
    <!-- Header -->
    <div style="background-color: #fef2f2; border-bottom: 1px solid #fee2e2; padding: 16px; display: flex; align-items: center; gap: 12px;">
      <svg style="color: #dc2626; width: 24px; height: 24px;" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
      </svg>
      <span style="font-weight: 700; font-size: 16px; color: #991b1b;">${title}</span>
    </div>
    <!-- Body -->
    <div style="padding: 20px; font-size: 14px; line-height: 1.5; color: #4b5563;">
      ${htmlMessage}
      <div style="margin-top: 14px; font-size: 12px; color: #9ca3af; font-style: italic;">
        Safety Shield: WebGuide prevents accidental submissions. Verify fields before clicking proceed.
      </div>
    </div>
    <!-- Footer -->
    <div style="background-color: #f9fafb; padding: 12px 16px; display: flex; justify-content: flex-end; gap: 8px; border-top: 1px solid #f3f4f6;">
      <button id="wg-safety-cancel" style="background-color: #ffffff; color: #374151; border: 1px solid #d1d5db; padding: 8px 14px; border-radius: 8px; font-weight: 500; font-size: 13px; cursor: pointer;">Cancel</button>
      <button id="wg-safety-confirm" style="background-color: #dc2626; color: #ffffff; border: none; padding: 8px 14px; border-radius: 8px; font-weight: 500; font-size: 13px; cursor: pointer;">Approve & Proceed</button>
    </div>
  `;

  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  activeSafetyOverlay = overlay;

  modal.querySelector('#wg-safety-cancel')?.addEventListener('click', () => {
    overlay.remove();
    activeSafetyOverlay = null;
  });

  modal.querySelector('#wg-safety-confirm')?.addEventListener('click', () => {
    overlay.remove();
    activeSafetyOverlay = null;
    onApprove();
  });
}
