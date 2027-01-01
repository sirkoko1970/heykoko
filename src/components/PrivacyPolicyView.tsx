import React from 'react';
import {ArrowLeft} from 'lucide-react';
import {AppLocale, TRANSLATIONS} from '../lib/i18n';

interface PrivacyPolicyViewProps {
  onBack: () => void;
  locale: AppLocale;
}

export const PrivacyPolicyView: React.FC<PrivacyPolicyViewProps> = ({onBack, locale}) => {
  const t = TRANSLATIONS[locale].privacy;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#9AA0AD] hover:text-[#F2F0EC] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.back}</span>
      </button>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F2F0EC]">
          {t.title}
        </h1>
        <p className="mt-2 text-xs text-[#6F7685] font-mono">{t.updated}</p>
      </div>

      <div className="space-y-5 text-sm text-[#C7CCD6] leading-relaxed">
        {t.sections.map((section) => (
          <section key={section.heading} className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-[#F2F0EC]">
              {section.heading}
            </h2>
            <p>{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
};
