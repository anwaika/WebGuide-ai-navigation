import React from 'react';
import { ShieldAlert, X } from 'lucide-react';

interface SafetyShieldProps {
  piiDetected: boolean;
  detectedTypes: string[];
  onDismiss: () => void;
}

export default function SafetyShield({ piiDetected, detectedTypes, onDismiss }: SafetyShieldProps) {
  if (!piiDetected || detectedTypes.length === 0) return null;

  return (
    <div className="bg-amber-50 dark:bg-amber-950/20 border-b border-amber-200 dark:border-amber-900/60 px-4 py-3 animate-in slide-in-from-top duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-amber-500 dark:text-amber-400 mt-0.5 animate-bounce" />
          <div className="space-y-1">
            <h4 className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
              PII Leak Protection Activated
            </h4>
            <p className="text-[9px] text-amber-700 dark:text-amber-400 leading-normal">
              WebGuide detected sensitive information (<strong>{detectedTypes.join(', ')}</strong>) in your active form inputs. Verify page security before submitting.
            </p>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className="text-amber-500 hover:text-amber-700 dark:hover:text-amber-300 p-0.5 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/30 transition"
          title="Dismiss Warning"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
