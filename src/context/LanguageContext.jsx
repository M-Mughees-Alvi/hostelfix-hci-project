import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DICTIONARY, UR_PHRASES, VALUE_UR } from '../i18n/translations';

const LanguageContext = createContext(null);
const ForceEnglishContext = createContext(false);

function interpolate(template, vars) {
  if (!vars || typeof template !== 'string') return template;
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : `{${k}}`
  );
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('hostelfix_lang') || 'en');
  const [forcedEnglishCount, setForcedEnglishCount] = useState(0);

  const pushForceEnglish = useCallback(() => {
    setForcedEnglishCount((c) => c + 1);
    return () => setForcedEnglishCount((c) => Math.max(0, c - 1));
  }, []);

  const effectiveLang = forcedEnglishCount > 0 ? 'en' : lang;

  useEffect(() => {
    document.documentElement.setAttribute('data-lang', effectiveLang);
    document.documentElement.setAttribute('lang', effectiveLang);
    document.documentElement.setAttribute('dir', effectiveLang === 'ur' ? 'rtl' : 'ltr');
    document.title = DICTIONARY[effectiveLang]?.appTitle || DICTIONARY.en.appTitle;
  }, [effectiveLang]);

  useEffect(() => {
    localStorage.setItem('hostelfix_lang', lang);
  }, [lang]);

  const makeTranslator = (activeLang) => {
    const t = (key, arg2, arg3) => {
      const vars = typeof arg2 === 'object' && arg2 !== null ? arg2 : arg3;
      const fallback = typeof arg2 === 'string' ? arg2 : key;

      let resolved = DICTIONARY[activeLang]?.[key];
      if (!resolved) {
        if (activeLang === 'ur') {
          resolved = UR_PHRASES[key] || UR_PHRASES[fallback] || fallback;
        } else {
          resolved = fallback;
        }
      }
      return interpolate(resolved, vars);
    };

    const tv = (value) => {
      if (value === undefined || value === null) return '';
      if (activeLang === 'ur') {
        return VALUE_UR[value] || UR_PHRASES[value] || value;
      }
      return value;
    };

    return { t, tv };
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, pushForceEnglish, makeTranslator }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function ForceEnglish({ children }) {
  const ctx = useContext(LanguageContext);
  const pushForceEnglish = ctx?.pushForceEnglish;

  useEffect(() => {
    if (!pushForceEnglish) return undefined;
    return pushForceEnglish();
  }, [pushForceEnglish]);

  return <ForceEnglishContext.Provider value={true}>{children}</ForceEnglishContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  const forceEnglish = useContext(ForceEnglishContext);
  const activeLang = forceEnglish ? 'en' : ctx.lang;
  const { t, tv } = ctx.makeTranslator(activeLang);
  return { lang: activeLang, setLang: ctx.setLang, t, tv };
}
