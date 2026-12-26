import React, { useState, useRef, useEffect } from 'react';
import { Bell, Globe, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { CURRENT_USER, WORKSPACES } from '../../data/sampleData';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../ui/Avatar';

export const TopBar: React.FC = () => {
  const {
    language,
    toggleLanguage,
    theme,
    toggleTheme,
    t,
    activeSection,
    setActiveSection,
    workspaceId,
    globalSearch,
    setGlobalSearch,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    setMobileSidebarOpen,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const activeWorkspace = WORKSPACES.find((w) => w.id === workspaceId) ?? WORKSPACES[0];

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between gap-4 border-b border-line bg-shell/95 px-4 backdrop-blur-sm sm:px-6">
      {/* Start: Mobile Menu + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-elevated text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden truncate text-ink-muted sm:inline">
            {activeWorkspace.name[language]}
          </span>
          <span className="hidden text-ink-muted/60 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-semibold text-ink">
            {t.nav[activeSection]}
          </span>
        </div>
      </div>

      {/* End: Search, Language, Theme, Notifications, Profile */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        {/* Global Search */}
        <div className="relative hidden md:block">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.8}
          />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            aria-label={t.common.searchPlaceholder}
            className="h-9 w-56 rounded-lg border border-line bg-surface-elevated ps-9 pe-8 text-xs text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none xl:w-72"
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              aria-label="Clear search"
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Language Toggle (AR / EN with RTL/LTR flip) */}
        <button
          type="button"
          onClick={toggleLanguage}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-elevated px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink whitespace-nowrap shrink-0"
          aria-label="Switch language"
        >
          <Globe className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
          <span>{t.common.language}</span>
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? t.common.lightMode : t.common.darkMode}
          aria-label={theme === 'dark' ? t.common.lightMode : t.common.darkMode}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-elevated text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" strokeWidth={1.7} />
          ) : (
            <Moon className="h-4 w-4" strokeWidth={1.7} />
          )}
        </button>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={t.dashboard.notificationsTitle}
            aria-expanded={notifOpen}
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-elevated text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink"
          >
            <Bell className="h-4 w-4" strokeWidth={1.7} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -end-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono text-[10px] font-semibold leading-none text-white tabular-nums">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute end-0 top-full z-40 mt-2 w-[320px] max-w-[calc(100vw-2rem)] rounded-xl border border-line-strong bg-surface-elevated shadow-2xl">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="text-xs font-semibold text-ink">
                  {t.dashboard.notificationsTitle}
                </span>
                {unreadNotificationsCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[11px] font-medium text-accent hover:underline"
                  >
                    {t.common.markAllRead}
                  </button>
                )}
              </div>
              <div className="max-h-80 divide-y divide-line overflow-y-auto">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      setActiveSection(item.targetSection);
                      setNotifOpen(false);
                    }}
                    className={`flex w-full flex-col gap-1 px-4 py-3 text-start transition-colors hover:bg-surface-hover ${
                      item.read ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-ink">
                        {item.title[language]}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-muted tabular-nums">
                        {item.time[language]}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-ink-secondary">
                      {item.detail[language]}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Shortcut */}
        <button
          type="button"
          onClick={() => setActiveSection('settings')}
          aria-label={CURRENT_USER.name[language]}
          className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-surface-hover"
        >
          <Avatar
            src={CURRENT_USER.avatarUrl}
            alt={CURRENT_USER.name[language]}
            initials={CURRENT_USER.initials}
            size="sm"
          />
        </button>
      </div>
    </header>
  );
};
