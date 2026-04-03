'use client';

import { useState, useCallback, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie, ChevronDown, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

interface CookiePreferences {
  necessary: boolean;
  functional: boolean;
  analytics: boolean;
}

const CONSENT_KEY = 'cookie-consent';
const PREFS_KEY = 'cookie-preferences';

const defaultPreferences: CookiePreferences = {
  necessary: true,
  functional: true,
  analytics: false,
};

const categories = [
  {
    id: 'necessary' as const,
    label: 'Необходимые',
    description: 'Обеспечивают работу сайта. Не могут быть отключены.',
    locked: true,
  },
  {
    id: 'functional' as const,
    label: 'Функциональные',
    description: 'Сохранение темы оформления, корзины и избранного между визитами.',
    locked: false,
  },
  {
    id: 'analytics' as const,
    label: 'Аналитические',
    description: 'Помогают понять, как посетители используют сайт.',
    locked: false,
  },
];

// External store for consent status
let consentListeners: Array<() => void> = [];

function emitConsentChange() {
  for (const l of consentListeners) l();
}

function subscribeConsent(listener: () => void) {
  consentListeners = [...consentListeners, listener];
  return () => { consentListeners = consentListeners.filter((l) => l !== listener); };
}

function getConsentSnapshot(): boolean {
  if (typeof window === 'undefined') return true; // hide on server
  return !!localStorage.getItem(CONSENT_KEY);
}

function getConsentServerSnapshot(): boolean {
  return true; // hide on server
}

export function getCookiePreferences(): CookiePreferences {
  if (typeof window === 'undefined') return defaultPreferences;
  try {
    const stored = localStorage.getItem(PREFS_KEY);
    if (stored) return { ...defaultPreferences, ...JSON.parse(stored), necessary: true };
  } catch { /* empty */ }
  return defaultPreferences;
}

export function CookieConsent() {
  const hasConsented = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);
  const [showDetails, setShowDetails] = useState(false);
  const [prefs, setPrefs] = useState<CookiePreferences>(defaultPreferences);

  const saveConsent = useCallback((preferences: CookiePreferences) => {
    localStorage.setItem(CONSENT_KEY, new Date().toISOString());
    localStorage.setItem(PREFS_KEY, JSON.stringify(preferences));
    emitConsentChange();

    if (!preferences.functional) {
      localStorage.removeItem('theme');
      localStorage.removeItem('cart');
      localStorage.removeItem('favorites');
    }
  }, []);

  const acceptAll = useCallback(() => {
    saveConsent({ necessary: true, functional: true, analytics: true });
  }, [saveConsent]);

  const acceptSelected = useCallback(() => {
    saveConsent(prefs);
  }, [saveConsent, prefs]);

  const rejectOptional = useCallback(() => {
    saveConsent({ necessary: true, functional: false, analytics: false });
  }, [saveConsent]);

  if (hasConsented) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed bottom-0 left-0 right-0 z-[70] p-4 sm:p-6"
      >
        <div className="max-w-2xl mx-auto rounded-2xl bg-card border border-border shadow-2xl overflow-hidden">
          <div className="p-5">
            {/* Header */}
            <div className="flex items-start gap-3 mb-3">
              <Cookie className="w-5 h-5 text-brand-red shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">Мы используем куки</h3>
                <p className="text-xs text-foreground-muted mt-1 leading-relaxed">
                  Для работы сайта необходимы технические куки. Функциональные куки сохраняют ваши настройки
                  (тема, корзина, избранное). Вы можете настроить их использование.
                </p>
              </div>
            </div>

            {/* Details toggle */}
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="flex items-center gap-1 text-xs font-medium text-brand-red hover:text-brand-red-dark transition-colors mb-3"
            >
              Настроить
              <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', showDetails && 'rotate-180')} />
            </button>

            {/* Categories detail */}
            <AnimatePresence>
              {showDetails && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-3"
                >
                  <div className="space-y-2 py-2 border-t border-border">
                    {categories.map((cat) => (
                      <label
                        key={cat.id}
                        className={cn(
                          'flex items-start gap-3 p-2.5 rounded-lg transition-colors',
                          cat.locked ? 'opacity-70' : 'cursor-pointer hover:bg-background-secondary',
                        )}
                      >
                        <div className={cn(
                          'mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors',
                          prefs[cat.id]
                            ? 'bg-brand-red border-brand-red'
                            : 'border-border',
                        )}>
                          {prefs[cat.id] && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={prefs[cat.id]}
                          disabled={cat.locked}
                          onChange={() => {
                            if (cat.locked) return;
                            setPrefs((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }));
                          }}
                        />
                        <div>
                          <span className="text-xs font-medium text-foreground">{cat.label}</span>
                          <p className="text-[11px] text-foreground-muted mt-0.5">{cat.description}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Buttons */}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={acceptAll}>
                Принять все
              </Button>
              {showDetails && (
                <Button size="sm" variant="secondary" onClick={acceptSelected}>
                  Сохранить выбранное
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={rejectOptional}>
                Только необходимые
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
