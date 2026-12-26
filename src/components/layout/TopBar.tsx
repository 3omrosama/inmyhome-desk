import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Bell, Globe, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../ui/Avatar';
import { NavSection } from '../../types/itsm';

interface SearchHit {
  id: string;
  section: NavSection;
  sectionLabel: string;
  title: string;
  meta: string;
  openTicketId?: string;
  openAssetId?: string;
}

export const TopBar: React.FC = () => {
  const {
    language,
    toggleLanguage,
    theme,
    toggleTheme,
    t,
    activeSection,
    setActiveSection,
    activeWorkspace,
    currentUser,
    globalSearch,
    setGlobalSearch,
    tickets,
    assets,
    inventory,
    maintenance,
    employees,
    departments,
    locations,
    vendors,
    visibleNotifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    setSelectedTicketId,
    setSelectedAssetId,
    setMobileSidebarOpen,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setSearchOpen(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const searchHits = useMemo<SearchHit[]>(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];

    tickets.forEach((item) => {
      const hay = `${item.id} ${item.title.en} ${item.title.ar} ${item.requester.en} ${item.requester.ar} ${item.location.en} ${item.location.ar} ${item.department.en} ${item.department.ar}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `t-${item.id}`,
          section: 'tickets',
          sectionLabel: t.nav.tickets,
          title: item.title[language],
          meta: `${item.id} · ${item.location[language]}`,
          openTicketId: item.id,
        });
      }
    });

    assets.forEach((item) => {
      const hay = `${item.tag} ${item.name.en} ${item.name.ar} ${item.model} ${item.serial} ${item.assignedTo.en} ${item.assignedTo.ar} ${item.location.en} ${item.location.ar}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `a-${item.id}`,
          section: 'assets',
          sectionLabel: t.nav.assets,
          title: item.name[language],
          meta: `${item.tag} · ${item.assignedTo[language]}`,
          openAssetId: item.id,
        });
      }
    });

    inventory.forEach((item) => {
      const hay = `${item.sku} ${item.name.en} ${item.name.ar} ${item.category.en} ${item.category.ar} ${item.location.en} ${item.location.ar}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `i-${item.id}`,
          section: 'inventory',
          sectionLabel: t.nav.inventory,
          title: item.name[language],
          meta: `${item.sku} · ${item.location[language]}`,
        });
      }
    });

    maintenance.forEach((item) => {
      const hay = `${item.id} ${item.title.en} ${item.title.ar} ${item.assetTag} ${item.vendor.en} ${item.vendor.ar} ${item.location.en} ${item.location.ar} ${item.type.en} ${item.type.ar}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `m-${item.id}`,
          section: 'maintenance',
          sectionLabel: t.nav.maintenance,
          title: item.title[language],
          meta: `${item.id} · ${item.assetTag} · ${item.location[language]}`,
        });
      }
    });

    employees.forEach((item) => {
      const hay = `${item.code} ${item.name.en} ${item.name.ar} ${item.role.en} ${item.role.ar} ${item.department.en} ${item.department.ar} ${item.email}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `e-${item.id}`,
          section: 'employees',
          sectionLabel: t.nav.employees,
          title: item.name[language],
          meta: `${item.code} · ${item.role[language]}`,
        });
      }
    });

    departments.forEach((item) => {
      const hay = `${item.name.en} ${item.name.ar} ${item.head.en} ${item.head.ar}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `d-${item.id}`,
          section: 'departments',
          sectionLabel: t.nav.departments,
          title: item.name[language],
          meta: item.head[language],
        });
      }
    });

    locations.forEach((item) => {
      const hay = `${item.name.en} ${item.name.ar} ${item.governorate.en} ${item.governorate.ar} ${item.address.en} ${item.address.ar} ${item.manager.en} ${item.manager.ar}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `l-${item.id}`,
          section: 'locations',
          sectionLabel: t.nav.locations,
          title: item.name[language],
          meta: item.governorate[language],
        });
      }
    });

    vendors.forEach((item) => {
      const hay = `${item.name.en} ${item.name.ar} ${item.category.en} ${item.category.ar} ${item.contactName.en} ${item.contactName.ar} ${item.phone}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `v-${item.id}`,
          section: 'vendors',
          sectionLabel: t.nav.vendors,
          title: item.name[language],
          meta: item.category[language],
        });
      }
    });

    return hits.slice(0, 8);
  }, [
    globalSearch,
    tickets,
    assets,
    inventory,
    maintenance,
    employees,
    departments,
    locations,
    vendors,
    language,
    t.nav,
  ]);

  const handleSelectHit = (hit: SearchHit) => {
    setActiveSection(hit.section);
    if (hit.openTicketId) {
      setSelectedTicketId(hit.openTicketId);
    } else if (hit.openAssetId) {
      setSelectedAssetId(hit.openAssetId);
    }
    setSearchOpen(false);
    setMobileSearchOpen(false);
  };

  const renderSearchDropdown = () => {
    if (!globalSearch.trim()) return null;
    return (
      <div className="absolute end-0 start-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-line-strong bg-surface-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-3.5 py-2 text-[11px] text-ink-muted">
          <span>{t.common.searchScopeHint}</span>
          <button
            type="button"
            onClick={() => {
              setGlobalSearch('');
              setSearchOpen(false);
            }}
            className="font-medium text-accent hover:underline"
          >
            {t.common.searchClear}
          </button>
        </div>
        {searchHits.length === 0 ? (
          <p className="px-4 py-5 text-center text-xs text-ink-muted">
            {t.common.searchNoGlobalMatches}
          </p>
        ) : (
          <div className="max-h-80 divide-y divide-line overflow-y-auto">
            {searchHits.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => handleSelectHit(hit)}
                className="flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-start transition-colors hover:bg-surface-hover"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-ink">{hit.title}</p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-muted">{hit.meta}</p>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-accent">
                  {hit.sectionLabel}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-shell/95 backdrop-blur-sm">
      <div className="flex h-[60px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Start: Mobile Menu + Breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label={t.a11y.openNav}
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
          {/* Desktop Global Search with Cross-Module Results */}
          <div className="relative hidden md:block" ref={searchRef}>
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.8}
            />
            <input
              type="search"
              value={globalSearch}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                setSearchOpen(true);
              }}
              placeholder={t.common.searchPlaceholder}
              aria-label={t.common.searchPlaceholder}
              className="h-9 w-60 rounded-lg border border-line bg-surface-elevated ps-9 pe-8 text-xs text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none xl:w-80"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => {
                  setGlobalSearch('');
                  setSearchOpen(false);
                }}
                aria-label={t.common.searchClear}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {searchOpen && renderSearchDropdown()}
          </div>

          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label={t.common.searchPlaceholder}
            aria-expanded={mobileSearchOpen}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors md:hidden ${
              mobileSearchOpen || globalSearch
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-line bg-surface-elevated text-ink-secondary hover:bg-surface-hover hover:text-ink'
            }`}
          >
            <Search className="h-4 w-4" strokeWidth={1.7} />
          </button>

          {/* Language Toggle (AR / EN with RTL/LTR flip) */}
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-elevated px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink whitespace-nowrap shrink-0"
            aria-label={t.a11y.switchLanguage}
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
                {visibleNotifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-ink-muted">
                    {t.dashboard.emptyNotifications}
                  </p>
                ) : (
                  <div className="max-h-80 divide-y divide-line overflow-y-auto">
                    {visibleNotifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(item.id);
                          setActiveSection(item.targetSection);
                          setNotifOpen(false);
                        }}
                        className={`flex w-full flex-col gap-1 px-4 py-3 text-start transition-colors hover:bg-surface-hover ${
                          item.read ? 'opacity-65' : ''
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
                )}
              </div>
            )}
          </div>

          {/* User Profile Shortcut */}
          <button
            type="button"
            onClick={() => setActiveSection('settings')}
            aria-label={currentUser.name[language]}
            className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-surface-hover"
          >
            <Avatar
              src={currentUser.avatarUrl}
              alt={currentUser.name[language]}
              initials={currentUser.initials}
              size="sm"
            />
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="relative border-t border-line px-4 py-2.5 md:hidden">
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.8}
            />
            <input
              type="search"
              autoFocus
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              aria-label={t.common.searchPlaceholder}
              className="h-9 w-full rounded-lg border border-line bg-surface-elevated ps-9 pe-8 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label={t.common.searchClear}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {renderSearchDropdown()}
        </div>
      )}
    </header>
  );
};
