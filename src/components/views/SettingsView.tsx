import React from 'react';
import { BRAND_CONFIG } from '../../config/brand';
import { useApp, AlertPreferences } from '../../context/AppContext';
import { Card, CardHeader } from '../ui/Card';

export const SettingsView: React.FC = () => {
  const { language, setLanguage, theme, setTheme, t, alertPrefs, toggleAlertPref } = useApp();

  const toggles: Array<{ key: keyof AlertPreferences; label: string }> = [
    { key: 'slaAlerts', label: t.modules.slaAlerts },
    { key: 'approvalAlerts', label: t.modules.approvalAlerts },
    { key: 'stockAlerts', label: t.modules.stockAlerts },
    { key: 'maintAlerts', label: t.modules.maintAlerts },
  ];

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink">{t.nav.settings}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">{t.modules.settingsSubtitle}</p>
      </div>

      {/* Appearance & Localization */}
      <Card>
        <CardHeader title={t.modules.appearanceSection} />
        <div className="divide-y divide-line border-t border-line">
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">{t.modules.themeLabel}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{t.modules.themeDesc}</p>
            </div>
            <div className="inline-flex rounded-lg border border-line bg-surface-elevated p-0.5">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  theme === 'dark' ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {t.common.darkMode}
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  theme === 'light' ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {t.common.lightMode}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-ink">{t.modules.langLabel}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{t.modules.langDesc}</p>
            </div>
            <div className="inline-flex rounded-lg border border-line bg-surface-elevated p-0.5">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  language === 'en' ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                English (LTR)
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  language === 'ar' ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                العربية (RTL)
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Neutral Product Identity */}
      <Card>
        <CardHeader title={t.modules.brandSection} subtitle={t.modules.brandDesc} />
        <div className="flex items-center justify-between border-t border-line px-5 py-4 text-xs">
          <span className="text-ink-secondary">{t.modules.activeBrand}</span>
          <span className="font-semibold text-ink">
            {BRAND_CONFIG.name[language]} · <span className="font-normal text-ink-muted">{BRAND_CONFIG.shortTag[language]}</span>
          </span>
        </div>
      </Card>

      {/* Alerts Preferences */}
      <Card>
        <CardHeader title={t.modules.alertsSection} />
        <div className="divide-y divide-line border-t border-line">
          {toggles.map((item) => {
            const enabled = alertPrefs[item.key];
            return (
              <div key={item.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <span className="text-xs font-medium text-ink">{item.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={item.label}
                  onClick={() => toggleAlertPref(item.key)}
                  className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                    enabled ? 'bg-accent' : 'bg-line-strong'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                      enabled ? 'start-4' : 'start-0.5'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Transparent Prototype Notice */}
      <Card className="p-5">
        <h3 className="text-xs font-semibold text-ink">{t.modules.prototypeNoticeTitle}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
          {t.modules.prototypeNoticeBody}
        </p>
      </Card>
    </div>
  );
};
