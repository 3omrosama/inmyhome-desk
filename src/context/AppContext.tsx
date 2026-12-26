import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from 'react';
import {
  AssetCategoryKey,
  AssetRecord,
  AssetStatus,
  DepartmentRecord,
  EmployeeRecord,
  InventoryItem,
  Language,
  LocationRecord,
  MaintenanceRecord,
  MaintenanceStatus,
  MonthlyTrendPoint,
  NavSection,
  NotificationItem,
  PriorityLevel,
  QuickActionType,
  RequestedItemRecord,
  RequestStatus,
  TaskItem,
  TenantWorkspace,
  Theme,
  TicketRecord,
  TicketStatus,
  TimeframeFilter,
  UserProfile,
  VendorRecord,
  WorkspaceDataset,
} from '../types/itsm';
import { sampleItsmRepository } from '../services/itsmRepository';
import { getTranslation } from '../i18n/translations';
import {
  addYearsIso,
  computeStockStatus,
  countRecordsForLocation,
  getTodayIso,
  matchesBilingual,
  nextSequentialId,
} from '../utils/domainUtils';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

export interface AlertPreferences {
  slaAlerts: boolean;
  approvalAlerts: boolean;
  stockAlerts: boolean;
  maintAlerts: boolean;
}

const DEFAULT_ALERT_PREFS: AlertPreferences = {
  slaAlerts: true,
  approvalAlerts: true,
  stockAlerts: true,
  maintAlerts: true,
};

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  isRtl: boolean;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  t: ReturnType<typeof getTranslation>;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  workspaces: TenantWorkspace[];
  activeWorkspace: TenantWorkspace;
  workspaceId: string;
  setWorkspaceId: (id: string) => void;
  currentUser: UserProfile;
  timeframe: TimeframeFilter;
  setTimeframe: (tf: TimeframeFilter) => void;
  locationFilter: string;
  setLocationFilter: (loc: string) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  tickets: TicketRecord[];
  assets: AssetRecord[];
  inventory: InventoryItem[];
  tasks: TaskItem[];
  requests: RequestedItemRecord[];
  notifications: NotificationItem[];
  visibleNotifications: NotificationItem[];
  maintenance: MaintenanceRecord[];
  employees: EmployeeRecord[];
  departments: DepartmentRecord[];
  locations: LocationRecord[];
  vendors: VendorRecord[];
  monthlyTrends: MonthlyTrendPoint[];
  unreadNotificationsCount: number;
  selectedTicketId: string | null;
  setSelectedTicketId: (id: string | null) => void;
  selectedAssetId: string | null;
  setSelectedAssetId: (id: string | null) => void;
  quickActionModal: QuickActionType | null;
  setQuickActionModal: (type: QuickActionType | null) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
  alertPrefs: AlertPreferences;
  toggleAlertPref: (key: keyof AlertPreferences) => void;
  updateTicketStatus: (ticketId: string, status: TicketStatus) => void;
  updateTicketPriority: (ticketId: string, priority: PriorityLevel) => void;
  updateTicketAssignee: (ticketId: string, employeeId: string) => void;
  addTicket: (input: {
    title: string;
    description: string;
    priority: PriorityLevel;
    locationId: string;
    categoryEn: string;
    categoryAr: string;
  }) => void;
  addAsset: (input: {
    name: string;
    model: string;
    categoryKey: AssetCategoryKey;
    locationId: string;
    valueEgp: number;
  }) => void;
  updateAsset: (
    assetId: string,
    patch: { status?: AssetStatus; locationId?: string; assignedEmployeeId?: string }
  ) => void;
  adjustInventoryQuantity: (itemId: string, delta: number) => void;
  addRequest: (input: {
    itemName: string;
    quantity: number;
    estimatedCostEgp: number;
    priority: PriorityLevel;
    locationId: string;
  }) => void;
  addMaintenance: (input: {
    title: string;
    assetTag: string;
    vendor: string;
    scheduledDate: string;
    locationId: string;
  }) => void;
  updateMaintenanceStatus: (maintId: string, status: MaintenanceStatus) => void;
  addTask: (title: string, locationId?: string) => void;
  toggleTaskStatus: (taskId: string) => void;
  updateRequestStatus: (requestId: string, status: RequestStatus) => void;
  upsertEmployee: (input: {
    id?: string;
    name: string;
    role: string;
    department: string;
    locationId: string;
    email: string;
  }) => void;
  deleteEmployee: (id: string) => void;
  upsertDepartment: (input: {
    id?: string;
    name: string;
    head: string;
    employeesCount: number;
    annualBudgetEgp: number;
  }) => void;
  deleteDepartment: (id: string) => void;
  upsertLocation: (input: {
    id?: string;
    name: string;
    governorate: string;
    address: string;
    manager: string;
    staffCount: number;
  }) => void;
  deleteLocation: (id: string) => void;
  upsertVendor: (input: {
    id?: string;
    name: string;
    category: string;
    contactName: string;
    phone: string;
    slaTier: string;
    contractExpiry: string;
    activeContracts: number;
  }) => void;
  deleteVendor: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const STORAGE_THEME_KEY = 'coredesk_theme';
const STORAGE_LANG_KEY = 'coredesk_lang';
const STORAGE_ALERTS_KEY = 'coredesk_alert_prefs';

function loadAlertPrefs(): AlertPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_ALERTS_KEY);
    if (!raw) return DEFAULT_ALERT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AlertPreferences>;
    return {
      slaAlerts: typeof parsed.slaAlerts === 'boolean' ? parsed.slaAlerts : true,
      approvalAlerts: typeof parsed.approvalAlerts === 'boolean' ? parsed.approvalAlerts : true,
      stockAlerts: typeof parsed.stockAlerts === 'boolean' ? parsed.stockAlerts : true,
      maintAlerts: typeof parsed.maintAlerts === 'boolean' ? parsed.maintAlerts : true,
    };
  } catch {
    return DEFAULT_ALERT_PREFS;
  }
}

function isNotificationAllowed(item: NotificationItem, prefs: AlertPreferences): boolean {
  switch (item.type) {
    case 'sla':
      return prefs.slaAlerts;
    case 'approval':
      return prefs.approvalAlerts;
    case 'inventory':
      return prefs.stockAlerts;
    case 'maintenance':
      return prefs.maintAlerts;
    case 'ticket':
      return true;
  }
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const workspaces = useMemo(() => sampleItsmRepository.getWorkspaces(), []);

  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });

  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === 'en' || saved === 'ar') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>(loadAlertPrefs);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [workspaceId, setWorkspaceIdState] = useState<string>(workspaces[0].id);

  // Per-workspace in-session cache so edits persist when switching workspaces
  const [datasetsByWorkspace, setDatasetsByWorkspace] = useState<Record<string, WorkspaceDataset>>(
    () => {
      const initial: Record<string, WorkspaceDataset> = {};
      workspaces.forEach((ws) => {
        initial[ws.id] = sampleItsmRepository.getWorkspaceDataset(ws.id);
      });
      return initial;
    }
  );

  const [timeframe, setTimeframe] = useState<TimeframeFilter>('30d');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [quickActionModal, setQuickActionModal] = useState<QuickActionType | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Monotonic session counter to prevent duplicate IDs even after deletions
  const sessionSeqRef = useRef<number>(100);

  const isRtl = language === 'ar';
  const t = useMemo(() => getTranslation(language), [language]);

  const currentDataset = datasetsByWorkspace[workspaceId] ?? datasetsByWorkspace[workspaces[0].id];

  const updateCurrentDataset = useCallback(
    (updater: (prev: WorkspaceDataset) => WorkspaceDataset) => {
      setDatasetsByWorkspace((prevMap) => {
        const current = prevMap[workspaceId];
        if (!current) return prevMap;
        return { ...prevMap, [workspaceId]: updater(current) };
      });
    },
    [workspaceId]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    root.lang = language;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {
      // ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ALERTS_KEY, JSON.stringify(alertPrefs));
    } catch {
      // ignore storage errors
    }
  }, [alertPrefs]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    sessionSeqRef.current += 1;
    const id = `toast-${sessionSeqRef.current}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const setTheme = useCallback(
    (next: Theme) => {
      if (next === theme) return;
      setThemeState(next);
      pushToast(next === 'dark' ? t.toast.themeDark : t.toast.themeLight, 'info');
    },
    [theme, pushToast, t.toast.themeDark, t.toast.themeLight]
  );

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setThemeState(next);
    pushToast(next === 'dark' ? t.toast.themeDark : t.toast.themeLight, 'info');
  }, [theme, pushToast, t.toast.themeDark, t.toast.themeLight]);

  const setLanguage = useCallback(
    (next: Language) => {
      if (next === language) return;
      setLanguageState(next);
      const nextT = getTranslation(next);
      pushToast(next === 'ar' ? nextT.toast.langArabic : nextT.toast.langEnglish, 'info');
    },
    [language, pushToast]
  );

  const toggleLanguage = useCallback(() => {
    const next: Language = language === 'en' ? 'ar' : 'en';
    setLanguageState(next);
    const nextT = getTranslation(next);
    pushToast(next === 'ar' ? nextT.toast.langArabic : nextT.toast.langEnglish, 'info');
  }, [language, pushToast]);

  const setWorkspaceId = useCallback(
    (nextId: string) => {
      if (nextId === workspaceId) return;
      const target = workspaces.find((w) => w.id === nextId);
      if (!target) return;
      setWorkspaceIdState(nextId);
      setLocationFilter('all');
      setSelectedTicketId(null);
      setSelectedAssetId(null);
      pushToast(`${t.toast.workspaceSwitched} ${target.name[language]}`, 'info');
    },
    [workspaceId, workspaces, pushToast, t.toast.workspaceSwitched, language]
  );

  const visibleNotifications = useMemo(
    () => currentDataset.notifications.filter((n) => isNotificationAllowed(n, alertPrefs)),
    [currentDataset.notifications, alertPrefs]
  );

  const unreadNotificationsCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications]
  );

  const toggleAlertPref = useCallback(
    (key: keyof AlertPreferences) => {
      const nextVal = !alertPrefs[key];
      setAlertPrefs((prev) => ({ ...prev, [key]: nextVal }));
      const labelMap: Record<keyof AlertPreferences, string> = {
        slaAlerts: t.modules.slaAlerts,
        approvalAlerts: t.modules.approvalAlerts,
        stockAlerts: t.modules.stockAlerts,
        maintAlerts: t.modules.maintAlerts,
      };
      const stateLabel = nextVal ? t.common.enabled : t.common.disabled;
      pushToast(`${labelMap[key]}: ${stateLabel}`, 'info');
    },
    [alertPrefs, pushToast, t.common.disabled, t.common.enabled, t.modules]
  );

  const updateTicketStatus = useCallback(
    (ticketId: string, status: TicketStatus) => {
      updateCurrentDataset((prev) => ({
        ...prev,
        tickets: prev.tickets.map((item) => (item.id === ticketId ? { ...item, status } : item)),
      }));
      pushToast(t.toast.statusUpdated, 'success');
    },
    [updateCurrentDataset, pushToast, t.toast.statusUpdated]
  );

  const updateTicketPriority = useCallback(
    (ticketId: string, priority: PriorityLevel) => {
      updateCurrentDataset((prev) => ({
        ...prev,
        tickets: prev.tickets.map((item) => (item.id === ticketId ? { ...item, priority } : item)),
      }));
      pushToast(t.toast.priorityUpdated, 'info');
    },
    [updateCurrentDataset, pushToast, t.toast.priorityUpdated]
  );

  const updateTicketAssignee = useCallback(
    (ticketId: string, employeeId: string) => {
      const emp = currentDataset.employees.find((e) => e.id === employeeId);
      if (!emp) return;
      updateCurrentDataset((prev) => ({
        ...prev,
        tickets: prev.tickets.map((item) =>
          item.id === ticketId
            ? {
                ...item,
                assignee: emp.name,
                assigneeAvatar: emp.avatarUrl,
                assigneeInitials: emp.initials,
              }
            : item
        ),
      }));
      pushToast(t.toast.assigneeUpdated, 'info');
    },
    [currentDataset.employees, updateCurrentDataset, pushToast, t.toast.assigneeUpdated]
  );

  const addTicket = useCallback(
    (input: {
      title: string;
      description: string;
      priority: PriorityLevel;
      locationId: string;
      categoryEn: string;
      categoryAr: string;
    }) => {
      const loc =
        currentDataset.locations.find((l) => l.id === input.locationId) ??
        currentDataset.locations[0];
      const newId = nextSequentialId(
        'INC',
        currentDataset.tickets.map((tk) => tk.id),
        2481
      );
      sessionSeqRef.current += 1;
      const newTicket: TicketRecord = {
        id: newId,
        title: { en: input.title, ar: input.title },
        description: {
          en: input.description || input.title,
          ar: input.description || input.title,
        },
        category: { en: input.categoryEn, ar: input.categoryAr },
        status: 'open',
        priority: input.priority,
        requester: currentDataset.currentUser.name,
        department: currentDataset.currentUser.department,
        locationId: loc.id,
        location: loc.name,
        assignee: currentDataset.currentUser.name,
        assigneeAvatar: currentDataset.currentUser.avatarUrl,
        assigneeInitials: currentDataset.currentUser.initials,
        slaRemainingMinutes:
          input.priority === 'critical'
            ? 60
            : input.priority === 'high'
              ? 240
              : input.priority === 'medium'
                ? 480
                : 1440,
        slaTargetLabel:
          input.priority === 'critical'
            ? '1h'
            : input.priority === 'high'
              ? '4h'
              : input.priority === 'medium'
                ? '8h'
                : '24h',
        firstResponseMinutes: 10,
        resolutionHours: 2.5,
        createdAt: getTodayIso(),
        daysAgo: 0,
        relativeTime: { en: 'Just now', ar: 'الآن' },
      };

      const notif: NotificationItem = {
        id: `ntf-session-${sessionSeqRef.current}`,
        title: {
          en: `New ticket ${newTicket.id}`,
          ar: `تذكرة جديدة ${newTicket.id}`,
        },
        detail: { en: input.title, ar: input.title },
        type: 'ticket',
        time: { en: 'Just now', ar: 'الآن' },
        read: false,
        targetSection: 'tickets',
        locationId: loc.id,
      };

      updateCurrentDataset((prev) => ({
        ...prev,
        tickets: [newTicket, ...prev.tickets],
        notifications: [notif, ...prev.notifications],
      }));
      pushToast(t.quickModal.createdSuccessTicket, 'success');
    },
    [currentDataset, updateCurrentDataset, pushToast, t.quickModal.createdSuccessTicket]
  );

  const addAsset = useCallback(
    (input: {
      name: string;
      model: string;
      categoryKey: AssetCategoryKey;
      locationId: string;
      valueEgp: number;
    }) => {
      const loc =
        currentDataset.locations.find((l) => l.id === input.locationId) ??
        currentDataset.locations[0];
      const catLabels: Record<AssetCategoryKey, { en: string; ar: string }> = {
        laptops: { en: 'Laptops', ar: 'حواسيب محمولة' },
        servers: { en: 'Servers', ar: 'الخوادم' },
        networking: { en: 'Networking', ar: 'الشبكات' },
        monitors: { en: 'Monitors', ar: 'شاشات' },
        mobile: { en: 'Mobile Devices', ar: 'الأجهزة المحمولة' },
      };
      sessionSeqRef.current += 1;
      const prefix = `IT-${input.categoryKey.slice(0, 3).toUpperCase()}`;
      const tag = nextSequentialId(
        prefix,
        currentDataset.assets.map((a) => a.tag),
        920,
        4
      );
      const newAsset: AssetRecord = {
        id: `ast-session-${sessionSeqRef.current}`,
        tag,
        name: { en: input.name, ar: input.name },
        model: input.model || 'Standard Enterprise Spec',
        serial: `SN${String(sessionSeqRef.current).padStart(6, '0')}`,
        categoryKey: input.categoryKey,
        category: catLabels[input.categoryKey],
        status: 'available',
        assignedTo: { en: 'Central IT Pool', ar: 'مخزن تقنية المعلومات' },
        department: currentDataset.currentUser.department,
        locationId: loc.id,
        location: loc.name,
        warrantyUntil: addYearsIso(3),
        valueEgp: input.valueEgp,
      };

      updateCurrentDataset((prev) => ({
        ...prev,
        assets: [newAsset, ...prev.assets],
      }));
      pushToast(t.quickModal.createdSuccessAsset, 'success');
    },
    [currentDataset, updateCurrentDataset, pushToast, t.quickModal.createdSuccessAsset]
  );

  const updateAsset = useCallback(
    (
      assetId: string,
      patch: { status?: AssetStatus; locationId?: string; assignedEmployeeId?: string }
    ) => {
      const loc = patch.locationId
        ? currentDataset.locations.find((l) => l.id === patch.locationId)
        : undefined;
      const emp =
        patch.assignedEmployeeId && patch.assignedEmployeeId !== 'pool'
          ? currentDataset.employees.find((e) => e.id === patch.assignedEmployeeId)
          : undefined;

      updateCurrentDataset((prev) => ({
        ...prev,
        assets: prev.assets.map((asset) => {
          if (asset.id !== assetId) return asset;
          return {
            ...asset,
            status: patch.status ?? asset.status,
            locationId: loc ? loc.id : asset.locationId,
            location: loc ? loc.name : asset.location,
            assignedTo:
              patch.assignedEmployeeId === 'pool'
                ? { en: 'Central IT Pool', ar: 'مخزن تقنية المعلومات' }
                : emp
                  ? emp.name
                  : asset.assignedTo,
            department: emp ? emp.department : asset.department,
          };
        }),
      }));
      pushToast(t.toast.assetUpdated, 'success');
    },
    [currentDataset.employees, currentDataset.locations, updateCurrentDataset, pushToast, t.toast.assetUpdated]
  );

  const adjustInventoryQuantity = useCallback(
    (itemId: string, delta: number) => {
      updateCurrentDataset((prev) => ({
        ...prev,
        inventory: prev.inventory.map((item) => {
          if (item.id !== itemId) return item;
          const nextQty = Math.max(0, item.quantity + delta);
          return {
            ...item,
            quantity: nextQty,
            status: computeStockStatus(nextQty, item.minThreshold),
          };
        }),
      }));
      pushToast(t.toast.stockUpdated, 'info');
    },
    [updateCurrentDataset, pushToast, t.toast.stockUpdated]
  );

  const addRequest = useCallback(
    (input: {
      itemName: string;
      quantity: number;
      estimatedCostEgp: number;
      priority: PriorityLevel;
      locationId: string;
    }) => {
      const newId = nextSequentialId(
        'PR',
        currentDataset.requests.map((r) => r.id),
        412
      );
      sessionSeqRef.current += 1;
      const newReq: RequestedItemRecord = {
        id: newId,
        itemName: { en: input.itemName, ar: input.itemName },
        requester: currentDataset.currentUser.name,
        department: currentDataset.currentUser.department,
        quantity: input.quantity,
        estimatedCostEgp: input.estimatedCostEgp,
        status: 'pending_approval',
        priority: input.priority,
        locationId: input.locationId,
        daysAgo: 0,
        requestedAt: { en: 'Just now', ar: 'الآن' },
      };

      const notif: NotificationItem = {
        id: `ntf-session-${sessionSeqRef.current}`,
        title: {
          en: `Approval needed: ${newReq.id}`,
          ar: `موافقة مطلوبة: ${newReq.id}`,
        },
        detail: { en: input.itemName, ar: input.itemName },
        type: 'approval',
        time: { en: 'Just now', ar: 'الآن' },
        read: false,
        targetSection: 'inventory',
        locationId: input.locationId,
      };

      updateCurrentDataset((prev) => ({
        ...prev,
        requests: [newReq, ...prev.requests],
        notifications: [notif, ...prev.notifications],
      }));
      pushToast(t.quickModal.createdSuccessRequest, 'success');
    },
    [currentDataset, updateCurrentDataset, pushToast, t.quickModal.createdSuccessRequest]
  );

  const addMaintenance = useCallback(
    (input: {
      title: string;
      assetTag: string;
      vendor: string;
      scheduledDate: string;
      locationId: string;
    }) => {
      const loc =
        currentDataset.locations.find((l) => l.id === input.locationId) ??
        currentDataset.locations[0];
      const newId = nextSequentialId(
        'MNT',
        currentDataset.maintenance.map((m) => m.id),
        308
      );
      sessionSeqRef.current += 1;
      const record: MaintenanceRecord = {
        id: newId,
        title: { en: input.title, ar: input.title },
        assetTag: input.assetTag || 'IT-FAC-0099',
        locationId: loc.id,
        location: loc.name,
        vendor: {
          en: input.vendor || 'Internal IT Team',
          ar: input.vendor || 'فريق تقنية المعلومات الداخلي',
        },
        scheduledDate: input.scheduledDate,
        type: { en: 'Preventive', ar: 'وقائية' },
        status: 'scheduled',
      };
      const notif: NotificationItem = {
        id: `ntf-session-${sessionSeqRef.current}`,
        title: {
          en: `Maintenance scheduled: ${record.id}`,
          ar: `صيانة مجدولة: ${record.id}`,
        },
        detail: { en: `${input.title} (${input.scheduledDate})`, ar: `${input.title} (${input.scheduledDate})` },
        type: 'maintenance',
        time: { en: 'Just now', ar: 'الآن' },
        read: false,
        targetSection: 'maintenance',
        locationId: loc.id,
      };
      updateCurrentDataset((prev) => ({
        ...prev,
        maintenance: [record, ...prev.maintenance],
        notifications: [notif, ...prev.notifications],
      }));
      pushToast(t.quickModal.createdSuccessMaint, 'success');
    },
    [currentDataset, updateCurrentDataset, pushToast, t.quickModal.createdSuccessMaint]
  );

  const updateMaintenanceStatus = useCallback(
    (maintId: string, status: MaintenanceStatus) => {
      updateCurrentDataset((prev) => ({
        ...prev,
        maintenance: prev.maintenance.map((m) => (m.id === maintId ? { ...m, status } : m)),
      }));
      pushToast(t.toast.maintUpdated, 'success');
    },
    [updateCurrentDataset, pushToast, t.toast.maintUpdated]
  );

  const addTask = useCallback(
    (title: string, targetLocationId?: string) => {
      const clean = title.trim();
      if (!clean) return;
      sessionSeqRef.current += 1;
      const locId =
        targetLocationId && targetLocationId !== 'all'
          ? targetLocationId
          : currentDataset.locations[0]?.id ?? 'loc-sv';

      const newTask: TaskItem = {
        id: `tsk-session-${sessionSeqRef.current}`,
        title: { en: clean, ar: clean },
        category: { en: 'Operations', ar: 'العمليات' },
        priority: 'medium',
        dueLabel: { en: 'Today', ar: 'اليوم' },
        assignee: currentDataset.currentUser.name,
        status: 'todo',
        locationId: locId,
        daysAgo: 0,
      };
      updateCurrentDataset((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
      pushToast(t.toast.taskAdded, 'success');
    },
    [currentDataset.currentUser.name, currentDataset.locations, updateCurrentDataset, pushToast, t.toast.taskAdded]
  );

  const toggleTaskStatus = useCallback(
    (taskId: string) => {
      const existing = currentDataset.tasks.find((item) => item.id === taskId);
      if (!existing) return;
      const nextStatus: TaskItem['status'] = existing.status === 'done' ? 'todo' : 'done';
      updateCurrentDataset((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === taskId ? { ...task, status: nextStatus } : task
        ),
      }));
      pushToast(nextStatus === 'done' ? t.toast.taskDone : t.toast.taskReopened, 'info');
    },
    [currentDataset.tasks, updateCurrentDataset, pushToast, t.toast.taskDone, t.toast.taskReopened]
  );

  const updateRequestStatus = useCallback(
    (requestId: string, status: RequestStatus) => {
      updateCurrentDataset((prev) => ({
        ...prev,
        requests: prev.requests.map((req) => (req.id === requestId ? { ...req, status } : req)),
      }));
      const toastMap: Record<RequestStatus, string> = {
        pending_approval: t.toast.recordSaved,
        approved: t.toast.approved,
        declined: t.toast.declined,
        ordered: t.toast.ordered,
        fulfilled: t.toast.fulfilled,
      };
      pushToast(toastMap[status], status === 'declined' ? 'info' : 'success');
    },
    [updateCurrentDataset, pushToast, t.toast]
  );

  // Organization Directory CRUD with referential integrity & rename cascades
  const upsertEmployee = useCallback(
    (input: {
      id?: string;
      name: string;
      role: string;
      department: string;
      locationId: string;
      email: string;
    }) => {
      const loc =
        currentDataset.locations.find((l) => l.id === input.locationId) ??
        currentDataset.locations[0];
      if (!loc) return;

      if (input.id) {
        const oldEmp = currentDataset.employees.find((e) => e.id === input.id);
        const newName = { en: input.name, ar: input.name };
        const newInitials = deriveInitials(input.name);
        updateCurrentDataset((prev) => ({
          ...prev,
          employees: prev.employees.map((e) =>
            e.id === input.id
              ? {
                  ...e,
                  name: newName,
                  role: { en: input.role, ar: input.role },
                  department: { en: input.department, ar: input.department },
                  locationId: loc.id,
                  location: loc.name,
                  email: input.email,
                  initials: newInitials,
                }
              : e
          ),
          assets: oldEmp
            ? prev.assets.map((a) =>
                matchesBilingual(a.assignedTo, oldEmp.name)
                  ? { ...a, assignedTo: newName }
                  : a
              )
            : prev.assets,
          tickets: oldEmp
            ? prev.tickets.map((tk) => ({
                ...tk,
                assignee: matchesBilingual(tk.assignee, oldEmp.name) ? newName : tk.assignee,
                assigneeInitials: matchesBilingual(tk.assignee, oldEmp.name)
                  ? newInitials
                  : tk.assigneeInitials,
                requester: matchesBilingual(tk.requester, oldEmp.name) ? newName : tk.requester,
              }))
            : prev.tickets,
          tasks: oldEmp
            ? prev.tasks.map((tsk) =>
                matchesBilingual(tsk.assignee, oldEmp.name)
                  ? { ...tsk, assignee: newName }
                  : tsk
              )
            : prev.tasks,
          requests: oldEmp
            ? prev.requests.map((req) =>
                matchesBilingual(req.requester, oldEmp.name)
                  ? { ...req, requester: newName }
                  : req
              )
            : prev.requests,
          departments: oldEmp
            ? prev.departments.map((dep) =>
                matchesBilingual(dep.head, oldEmp.name) ? { ...dep, head: newName } : dep
              )
            : prev.departments,
          locations: oldEmp
            ? prev.locations.map((l) =>
                matchesBilingual(l.manager, oldEmp.name) ? { ...l, manager: newName } : l
              )
            : prev.locations,
        }));
      } else {
        sessionSeqRef.current += 1;
        const code = nextSequentialId(
          'EMP',
          currentDataset.employees.map((e) => e.code),
          1300
        );
        const created: EmployeeRecord = {
          id: `emp-session-${sessionSeqRef.current}`,
          code,
          name: { en: input.name, ar: input.name },
          role: { en: input.role, ar: input.role },
          department: { en: input.department, ar: input.department },
          locationId: loc.id,
          location: loc.name,
          email: input.email,
          assignedAssets: 0,
          initials: deriveInitials(input.name),
        };
        updateCurrentDataset((prev) => ({
          ...prev,
          employees: [created, ...prev.employees],
        }));
      }
      pushToast(t.toast.recordSaved, 'success');
    },
    [
      currentDataset.employees,
      currentDataset.locations,
      updateCurrentDataset,
      pushToast,
      t.toast.recordSaved,
    ]
  );

  const deleteEmployee = useCallback(
    (id: string) => {
      const target = currentDataset.employees.find((e) => e.id === id);
      if (!target) return;
      const poolLabel = { en: 'Central IT Pool', ar: 'مخزن تقنية المعلومات' };
      const unassignedLabel = { en: 'Unassigned', ar: 'غير مسند' };

      updateCurrentDataset((prev) => ({
        ...prev,
        employees: prev.employees.filter((e) => e.id !== id),
        assets: prev.assets.map((a) =>
          matchesBilingual(a.assignedTo, target.name)
            ? {
                ...a,
                assignedTo: poolLabel,
                status: a.status === 'in_use' ? 'available' : a.status,
              }
            : a
        ),
        tickets: prev.tickets.map((tk) =>
          matchesBilingual(tk.assignee, target.name)
            ? {
                ...tk,
                assignee: unassignedLabel,
                assigneeAvatar: undefined,
                assigneeInitials: '--',
              }
            : tk
        ),
      }));
      pushToast(t.toast.recordDeleted, 'info');
    },
    [currentDataset.employees, updateCurrentDataset, pushToast, t.toast.recordDeleted]
  );

  const upsertDepartment = useCallback(
    (input: {
      id?: string;
      name: string;
      head: string;
      employeesCount: number;
      annualBudgetEgp: number;
    }) => {
      if (input.id) {
        const oldDep = currentDataset.departments.find((d) => d.id === input.id);
        const newName = { en: input.name, ar: input.name };
        updateCurrentDataset((prev) => ({
          ...prev,
          departments: prev.departments.map((d) =>
            d.id === input.id
              ? {
                  ...d,
                  name: newName,
                  head: { en: input.head, ar: input.head },
                  employeesCount: input.employeesCount,
                  annualBudgetEgp: input.annualBudgetEgp,
                }
              : d
          ),
          tickets: oldDep
            ? prev.tickets.map((tk) =>
                matchesBilingual(tk.department, oldDep.name)
                  ? { ...tk, department: newName }
                  : tk
              )
            : prev.tickets,
          assets: oldDep
            ? prev.assets.map((a) =>
                matchesBilingual(a.department, oldDep.name)
                  ? { ...a, department: newName }
                  : a
              )
            : prev.assets,
          employees: oldDep
            ? prev.employees.map((emp) =>
                matchesBilingual(emp.department, oldDep.name)
                  ? { ...emp, department: newName }
                  : emp
              )
            : prev.employees,
          requests: oldDep
            ? prev.requests.map((req) =>
                matchesBilingual(req.department, oldDep.name)
                  ? { ...req, department: newName }
                  : req
              )
            : prev.requests,
        }));
      } else {
        sessionSeqRef.current += 1;
        const created: DepartmentRecord = {
          id: `dep-session-${sessionSeqRef.current}`,
          name: { en: input.name, ar: input.name },
          head: { en: input.head, ar: input.head },
          employeesCount: input.employeesCount,
          activeTickets: 0,
          allocatedAssets: 0,
          annualBudgetEgp: input.annualBudgetEgp,
        };
        updateCurrentDataset((prev) => ({
          ...prev,
          departments: [created, ...prev.departments],
        }));
      }
      pushToast(t.toast.recordSaved, 'success');
    },
    [currentDataset.departments, updateCurrentDataset, pushToast, t.toast.recordSaved]
  );

  const deleteDepartment = useCallback(
    (id: string) => {
      updateCurrentDataset((prev) => ({
        ...prev,
        departments: prev.departments.filter((d) => d.id !== id),
      }));
      pushToast(t.toast.recordDeleted, 'info');
    },
    [updateCurrentDataset, pushToast, t.toast.recordDeleted]
  );

  const upsertLocation = useCallback(
    (input: {
      id?: string;
      name: string;
      governorate: string;
      address: string;
      manager: string;
      staffCount: number;
    }) => {
      if (input.id) {
        const oldLoc = currentDataset.locations.find((l) => l.id === input.id);
        const newName = { en: input.name, ar: input.name };
        updateCurrentDataset((prev) => ({
          ...prev,
          currentUser:
            oldLoc && matchesBilingual(prev.currentUser.location, oldLoc.name)
              ? { ...prev.currentUser, location: newName }
              : prev.currentUser,
          locations: prev.locations.map((l) =>
            l.id === input.id
              ? {
                  ...l,
                  name: newName,
                  governorate: { en: input.governorate, ar: input.governorate },
                  address: { en: input.address, ar: input.address },
                  manager: { en: input.manager, ar: input.manager },
                  staffCount: input.staffCount,
                }
              : l
          ),
          tickets: prev.tickets.map((tk) =>
            tk.locationId === input.id ? { ...tk, location: newName } : tk
          ),
          assets: prev.assets.map((a) =>
            a.locationId === input.id ? { ...a, location: newName } : a
          ),
          inventory: prev.inventory.map((inv) =>
            inv.locationId === input.id ? { ...inv, location: newName } : inv
          ),
          maintenance: prev.maintenance.map((m) =>
            m.locationId === input.id ? { ...m, location: newName } : m
          ),
          employees: prev.employees.map((emp) =>
            emp.locationId === input.id ? { ...emp, location: newName } : emp
          ),
        }));
      } else {
        sessionSeqRef.current += 1;
        const created: LocationRecord = {
          id: `loc-session-${sessionSeqRef.current}`,
          name: { en: input.name, ar: input.name },
          governorate: { en: input.governorate, ar: input.governorate },
          address: { en: input.address, ar: input.address },
          manager: { en: input.manager, ar: input.manager },
          staffCount: input.staffCount,
          assetsCount: 0,
          openTickets: 0,
        };
        updateCurrentDataset((prev) => ({
          ...prev,
          locations: [created, ...prev.locations],
        }));
      }
      pushToast(t.toast.recordSaved, 'success');
    },
    [currentDataset.locations, updateCurrentDataset, pushToast, t.toast.recordSaved]
  );

  const deleteLocation = useCallback(
    (id: string) => {
      if (currentDataset.locations.length <= 1) {
        pushToast(t.toast.locationDeleteLastBlocked, 'warning');
        return;
      }
      const linkedCount = countRecordsForLocation(currentDataset, id);
      if (linkedCount > 0) {
        pushToast(t.toast.locationDeleteBlocked, 'warning');
        return;
      }
      if (locationFilter === id) {
        setLocationFilter('all');
      }
      updateCurrentDataset((prev) => ({
        ...prev,
        locations: prev.locations.filter((l) => l.id !== id),
      }));
      pushToast(t.toast.recordDeleted, 'info');
    },
    [
      currentDataset,
      locationFilter,
      updateCurrentDataset,
      pushToast,
      t.toast.locationDeleteBlocked,
      t.toast.locationDeleteLastBlocked,
      t.toast.recordDeleted,
    ]
  );

  const upsertVendor = useCallback(
    (input: {
      id?: string;
      name: string;
      category: string;
      contactName: string;
      phone: string;
      slaTier: string;
      contractExpiry: string;
      activeContracts: number;
    }) => {
      if (input.id) {
        updateCurrentDataset((prev) => ({
          ...prev,
          vendors: prev.vendors.map((v) =>
            v.id === input.id
              ? {
                  ...v,
                  name: { en: input.name, ar: input.name },
                  category: { en: input.category, ar: input.category },
                  contactName: { en: input.contactName, ar: input.contactName },
                  phone: input.phone,
                  slaTier: { en: input.slaTier, ar: input.slaTier },
                  contractExpiry: input.contractExpiry,
                  activeContracts: input.activeContracts,
                }
              : v
          ),
        }));
      } else {
        sessionSeqRef.current += 1;
        const created: VendorRecord = {
          id: `vnd-session-${sessionSeqRef.current}`,
          name: { en: input.name, ar: input.name },
          category: { en: input.category, ar: input.category },
          contactName: { en: input.contactName, ar: input.contactName },
          phone: input.phone,
          slaTier: { en: input.slaTier, ar: input.slaTier },
          contractExpiry: input.contractExpiry,
          activeContracts: input.activeContracts,
        };
        updateCurrentDataset((prev) => ({
          ...prev,
          vendors: [created, ...prev.vendors],
        }));
      }
      pushToast(t.toast.recordSaved, 'success');
    },
    [updateCurrentDataset, pushToast, t.toast.recordSaved]
  );

  const deleteVendor = useCallback(
    (id: string) => {
      updateCurrentDataset((prev) => ({
        ...prev,
        vendors: prev.vendors.filter((v) => v.id !== id),
      }));
      pushToast(t.toast.recordDeleted, 'info');
    },
    [updateCurrentDataset, pushToast, t.toast.recordDeleted]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      updateCurrentDataset((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [updateCurrentDataset]
  );

  const markAllNotificationsRead = useCallback(() => {
    updateCurrentDataset((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast(t.toast.notificationsCleared, 'info');
  }, [updateCurrentDataset, pushToast, t.toast.notificationsCleared]);

  const value = useMemo<AppContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      isRtl,
      theme,
      setTheme,
      toggleTheme,
      t,
      activeSection,
      setActiveSection,
      workspaces,
      activeWorkspace: currentDataset.workspace,
      workspaceId,
      setWorkspaceId,
      currentUser: currentDataset.currentUser,
      timeframe,
      setTimeframe,
      locationFilter,
      setLocationFilter,
      globalSearch,
      setGlobalSearch,
      tickets: currentDataset.tickets,
      assets: currentDataset.assets,
      inventory: currentDataset.inventory,
      tasks: currentDataset.tasks,
      requests: currentDataset.requests,
      notifications: currentDataset.notifications,
      visibleNotifications,
      maintenance: currentDataset.maintenance,
      employees: currentDataset.employees,
      departments: currentDataset.departments,
      locations: currentDataset.locations,
      vendors: currentDataset.vendors,
      monthlyTrends: currentDataset.monthlyTrends,
      unreadNotificationsCount,
      selectedTicketId,
      setSelectedTicketId,
      selectedAssetId,
      setSelectedAssetId,
      quickActionModal,
      setQuickActionModal,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      alertPrefs,
      toggleAlertPref,
      updateTicketStatus,
      updateTicketPriority,
      updateTicketAssignee,
      addTicket,
      addAsset,
      updateAsset,
      adjustInventoryQuantity,
      addRequest,
      addMaintenance,
      updateMaintenanceStatus,
      addTask,
      toggleTaskStatus,
      updateRequestStatus,
      upsertEmployee,
      deleteEmployee,
      upsertDepartment,
      deleteDepartment,
      upsertLocation,
      deleteLocation,
      upsertVendor,
      deleteVendor,
      markNotificationRead,
      markAllNotificationsRead,
      toasts,
      dismissToast,
      pushToast,
    }),
    [
      language,
      setLanguage,
      toggleLanguage,
      isRtl,
      theme,
      setTheme,
      toggleTheme,
      t,
      activeSection,
      workspaces,
      currentDataset,
      workspaceId,
      setWorkspaceId,
      timeframe,
      locationFilter,
      globalSearch,
      visibleNotifications,
      unreadNotificationsCount,
      selectedTicketId,
      selectedAssetId,
      quickActionModal,
      mobileSidebarOpen,
      alertPrefs,
      toggleAlertPref,
      updateTicketStatus,
      updateTicketPriority,
      updateTicketAssignee,
      addTicket,
      addAsset,
      updateAsset,
      adjustInventoryQuantity,
      addRequest,
      addMaintenance,
      updateMaintenanceStatus,
      addTask,
      toggleTaskStatus,
      updateRequestStatus,
      upsertEmployee,
      deleteEmployee,
      upsertDepartment,
      deleteDepartment,
      upsertLocation,
      deleteLocation,
      upsertVendor,
      deleteVendor,
      markNotificationRead,
      markAllNotificationsRead,
      toasts,
      dismissToast,
      pushToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
