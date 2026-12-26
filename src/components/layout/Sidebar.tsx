import React, { useState, useRef, useEffect } from 'react';
import {
  BarChart3,
  Boxes,
  Building2,
  Check,
  ChevronsUpDown,
  HardDrive,
  LayoutDashboard,
  MapPin,
  Settings,
  Ticket,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { useApp } from '../../context/AppContext';
import { NavSection } from '../../types/itsm';
import { isActiveTicketStatus } from '../../utils/domainUtils';

interface NavItemConfig {
  id: NavSection;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  group: 'operations' | 'organization' | 'system';
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', icon: LayoutDashboard, group: 'operations' },
  { id: 'tickets', icon: Ticket, group: 'operations' },
  { id: 'assets', icon: HardDrive, group: 'operations' },
  { id: 'inventory', icon: Boxes, group: 'operations' },
  { id: 'maintenance', icon: Wrench, group: 'operations' },
  { id: 'employees', icon: Users, group: 'organization' },
  { id: 'departments', icon: Building2, group: 'organization' },
  { id: 'locations', icon: MapPin, group: 'organization' },
  { id: 'vendors', icon: Truck, group: 'organization' },
  { id: 'reports', icon: BarChart3, group: 'system' },
  { id: 'settings', icon: Settings, group: 'system' },
];

export const Sidebar: React.FC = () => {
  const {
    language,
    t,
    activeSection,
    setActiveSection,
    workspaces,
    activeWorkspace,
    workspaceId,
    setWorkspaceId,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    tickets,
    requests,
  } = useApp();

  const [wsOpen, setWsOpen] = useState(false);
  const wsRef = useRef<HTMLDivElement>(null);

  const openTicketsCount = tickets.filter((item) => isActiveTicketStatus(item.status)).length;
  const pendingRequestsCount = requests.filter((r) => r.status === 'pending_approval').length;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) {
        setWsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWsOpen(false);
        setMobileSidebarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [setMobileSidebarOpen]);

  const handleSelectNav = (id: NavSection) => {
    setActiveSection(id);
    setMobileSidebarOpen(false);
  };

  const groups: Array<{ key: 'operations' | 'organization' | 'system'; label: string }> = [
    { key: 'operations', label: t.navGroups.operations },
    { key: 'organization', label: t.navGroups.organization },
    { key: 'system', label: t.navGroups.system },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-shell">
      {/* Neutral Replaceable Brand Header */}
      <div className="flex h-[60px] items-center justify-between border-b border-line px-5">
        <button
          type="button"
          onClick={() => handleSelectNav('dashboard')}
          className="flex items-center gap-2.5 text-start focus-visible:outline-none"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent text-xs font-bold tracking-tight text-white"
          >
            {language === 'ar' ? 'ك' : 'CD'}
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-ink whitespace-nowrap">
            {BRAND_CONFIG.name[language]}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label={t.common.close}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Multi-Tenant Workspace Switcher */}
      <div className="relative px-3 pt-3.5 pb-2" ref={wsRef}>
        <button
          type="button"
          onClick={() => setWsOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface-elevated px-3 py-2 text-start transition-colors hover:border-line-strong hover:bg-surface-hover"
          aria-expanded={wsOpen}
          aria-haspopup="listbox"
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">
              {activeWorkspace.name[language]}
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {activeWorkspace.city[language]}
            </p>
          </div>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
        </button>

        {wsOpen && (
          <div
            role="listbox"
            aria-label={t.common.switchWorkspace}
            className="absolute inset-x-3 top-full z-40 mt-1.5 rounded-lg border border-line-strong bg-surface-elevated py-1 shadow-xl"
          >
            {workspaces.map((ws) => {
              const selected = ws.id === workspaceId;
              return (
                <button
                  key={ws.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setWorkspaceId(ws.id);
                    setWsOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start transition-colors hover:bg-surface-hover"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-ink">{ws.name[language]}</p>
                    <p className="truncate text-[11px] text-ink-muted">{ws.sector[language]}</p>
                  </div>
                  {selected && <Check className="h-3.5 w-3.5 shrink-0 text-accent" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav aria-label={t.a11y.mainNav} className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {groups.map((group) => (
          <div key={group.key}>
            <p className="mb-1.5 px-2.5 text-[11px] font-medium text-ink-muted">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group.key).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const count =
                  item.id === 'tickets'
                    ? openTicketsCount
                    : item.id === 'inventory'
                      ? pendingRequestsCount
                      : 0;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`group flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors duration-150 whitespace-nowrap ${
                        active
                          ? 'bg-accent-soft font-semibold text-accent'
                          : 'font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                            active ? 'text-accent' : 'text-ink-muted group-hover:text-ink'
                          }`}
                          strokeWidth={1.7}
                        />
                        <span className="truncate">{t.nav[item.id]}</span>
                      </span>
                      {count > 0 && (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            active ? 'text-accent' : 'text-ink-muted'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Transparent Prototype Note Footer */}
      <div className="border-t border-line px-4 py-3">
        <p className="text-[11px] text-ink-muted">{t.common.sampleDataNote}</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:start-0 lg:z-30 lg:block lg:w-[248px] border-e border-line">
        {sidebarContent}
      </aside>

      {/* Mobile & Tablet Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] border-e border-line shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
