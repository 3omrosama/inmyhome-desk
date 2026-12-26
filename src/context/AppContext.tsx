import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  AssetRecord,
  Language,
  MaintenanceRecord,
  NavSection,
  NotificationItem,
  PriorityLevel,
  QuickActionType,
  RequestedItemRecord,
  RequestStatus,
  TaskItem,
  Theme,
  TicketRecord,
  TicketStatus,
  TimeframeFilter,
} from '../types/itsm';
import {
  CURRENT_USER,
  INITIAL_ASSETS,
  INITIAL_INVENTORY,
  INITIAL_NOTIFICATIONS,
  INITIAL_REQUESTS,
  INITIAL_TASKS,
  INITIAL_TICKETS,
  LOCATIONS_DATA,
  MAINTENANCE_DATA,
  WORKSPACES,
} from '../data/sampleData';
import { getTranslation } from '../i18n/translations';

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
  workspaceId: string;
  setWorkspaceId: (id: string) => void;
  timeframe: TimeframeFilter;
  setTimeframe: (tf: TimeframeFilter) => void;
  locationFilter: string; // 'all' or location id
  setLocationFilter: (loc: string) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  tickets: TicketRecord[];
  assets: AssetRecord[];
  inventory: typeof INITIAL_INVENTORY;
  tasks: TaskItem[];
  requests: RequestedItemRecord[];
  notifications: NotificationItem[];
  maintenance: MaintenanceRecord[];
  unreadNotificationsCount: number;
  selectedTicketId: string | null;
  setSelectedTicketId: (id: string | null) => void;
  quickActionModal: QuickActionType | null;
  setQuickActionModal: (type: QuickActionType | null) => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
  alertPrefs: AlertPreferences;
  toggleAlertPref: (key: keyof AlertPreferences) => void;
  updateTicketStatus: (ticketId: string, status: TicketStatus) => void;
  updateTicketPriority: (ticketId: string, priority: PriorityLevel) => void;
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
    categoryKey: AssetRecord['categoryKey'];
    locationId: string;
    valueEgp: number;
  }) => void;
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
  toggleTaskStatus: (taskId: string) => void;
  updateRequestStatus: (requestId: string, status: RequestStatus) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const STORAGE_THEME_KEY = 'coredesk_theme';
const STORAGE_LANG_KEY = 'coredesk_lang';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [workspaceId, setWorkspaceId] = useState<string>(WORKSPACES[0].id);
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('30d');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [tickets, setTickets] = useState<TicketRecord[]>(INITIAL_TICKETS);
  const [assets, setAssets] = useState<AssetRecord[]>(INITIAL_ASSETS);
  const [inventory] = useState(INITIAL_INVENTORY);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [requests, setRequests] = useState<RequestedItemRecord[]>(INITIAL_REQUESTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>(MAINTENANCE_DATA);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [quickActionModal, setQuickActionModal] = useState<QuickActionType | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>({
    slaAlerts: true,
    approvalAlerts: true,
    stockAlerts: true,
    maintAlerts: true,
  });

  const isRtl = language === 'ar';
  const t = useMemo(() => getTranslation(language), [language]);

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

  const setTheme = useCallback((next: Theme) => setThemeState(next), []);
  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setLanguage = useCallback((next: Language) => setLanguageState(next), []);
  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const toggleAlertPref = useCallback(
    (key: keyof AlertPreferences) => {
      setAlertPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
      pushToast(t.toast.preferencesSaved, 'info');
    },
    [pushToast, t.toast.preferencesSaved]
  );

  const updateTicketStatus = useCallback(
    (ticketId: string, status: TicketStatus) => {
      setTickets((prev) =>
        prev.map((item) => (item.id === ticketId ? { ...item, status } : item))
      );
      pushToast(t.toast.statusUpdated, 'success');
    },
    [pushToast, t.toast.statusUpdated]
  );

  const updateTicketPriority = useCallback(
    (ticketId: string, priority: PriorityLevel) => {
      setTickets((prev) =>
        prev.map((item) => (item.id === ticketId ? { ...item, priority } : item))
      );
      pushToast(t.toast.statusUpdated, 'info');
    },
    [pushToast, t.toast.statusUpdated]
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
      const loc = LOCATIONS_DATA.find((l) => l.id === input.locationId) ?? LOCATIONS_DATA[0];
      const nextNum = 2482 + tickets.length;
      const newTicket: TicketRecord = {
        id: `INC-${nextNum}`,
        title: { en: input.title, ar: input.title },
        description: {
          en: input.description || input.title,
          ar: input.description || input.title,
        },
        category: { en: input.categoryEn, ar: input.categoryAr },
        status: 'open',
        priority: input.priority,
        requester: CURRENT_USER.name,
        department: CURRENT_USER.department,
        locationId: loc.id,
        location: loc.name,
        assignee: CURRENT_USER.name,
        assigneeAvatar: CURRENT_USER.avatarUrl,
        assigneeInitials: CURRENT_USER.initials,
        slaRemainingMinutes:
          input.priority === 'critical' ? 60 : input.priority === 'high' ? 240 : 480,
        slaTargetLabel:
          input.priority === 'critical' ? '1h' : input.priority === 'high' ? '4h' : '8h',
        createdAt: '2026-12-25',
        daysAgo: 0,
        relativeTime: { en: 'Just now', ar: 'الآن' },
      };
      setTickets((prev) => [newTicket, ...prev]);
      setNotifications((prev) => [
        {
          id: `ntf-${Date.now()}`,
          title: {
            en: `New ticket ${newTicket.id}`,
            ar: `تذكرة جديدة ${newTicket.id}`,
          },
          detail: { en: input.title, ar: input.title },
          type: 'ticket',
          time: { en: 'Just now', ar: 'الآن' },
          read: false,
          targetSection: 'tickets',
        },
        ...prev,
      ]);
      pushToast(t.quickModal.createdSuccessTicket, 'success');
    },
    [pushToast, t.quickModal.createdSuccessTicket, tickets.length]
  );

  const addAsset = useCallback(
    (input: {
      name: string;
      model: string;
      categoryKey: AssetRecord['categoryKey'];
      locationId: string;
      valueEgp: number;
    }) => {
      const loc = LOCATIONS_DATA.find((l) => l.id === input.locationId) ?? LOCATIONS_DATA[0];
      const catLabels: Record<AssetRecord['categoryKey'], { en: string; ar: string }> = {
        laptops: { en: 'Laptops', ar: 'حواسيب محمولة' },
        servers: { en: 'Servers', ar: 'الخوادم' },
        networking: { en: 'Networking', ar: 'الشبكات' },
        monitors: { en: 'Monitors', ar: 'شاشات' },
        mobile: { en: 'Mobile Devices', ar: 'الأجهزة المحمولة' },
      };
      const tagSuffix = String(920 + assets.length).padStart(4, '0');
      const newAsset: AssetRecord = {
        id: `ast-${Date.now()}`,
        tag: `IT-${input.categoryKey.slice(0, 3).toUpperCase()}-${tagSuffix}`,
        name: { en: input.name, ar: input.name },
        model: input.model || 'Standard Enterprise Spec',
        serial: `SN${Date.now().toString().slice(-8)}`,
        categoryKey: input.categoryKey,
        category: catLabels[input.categoryKey],
        status: 'available',
        assignedTo: { en: 'Central IT Pool', ar: 'مخزن تقنية المعلومات' },
        department: CURRENT_USER.department,
        locationId: loc.id,
        location: loc.name,
        warrantyUntil: '2029-12-25',
        valueEgp: input.valueEgp || 45000,
      };
      setAssets((prev) => [newAsset, ...prev]);
      pushToast(t.quickModal.createdSuccessAsset, 'success');
    },
    [assets.length, pushToast, t.quickModal.createdSuccessAsset]
  );

  const addRequest = useCallback(
    (input: {
      itemName: string;
      quantity: number;
      estimatedCostEgp: number;
      priority: PriorityLevel;
      locationId: string;
    }) => {
      const newReq: RequestedItemRecord = {
        id: `PR-${413 + requests.length}`,
        itemName: { en: input.itemName, ar: input.itemName },
        requester: CURRENT_USER.name,
        department: CURRENT_USER.department,
        quantity: input.quantity,
        estimatedCostEgp: input.estimatedCostEgp,
        status: 'pending_approval',
        priority: input.priority,
        locationId: input.locationId,
        requestedAt: { en: 'Just now', ar: 'الآن' },
      };
      setRequests((prev) => [newReq, ...prev]);
      pushToast(t.quickModal.createdSuccessRequest, 'success');
    },
    [pushToast, requests.length, t.quickModal.createdSuccessRequest]
  );

  const addMaintenance = useCallback(
    (input: {
      title: string;
      assetTag: string;
      vendor: string;
      scheduledDate: string;
      locationId: string;
    }) => {
      const loc = LOCATIONS_DATA.find((l) => l.id === input.locationId) ?? LOCATIONS_DATA[0];
      const record: MaintenanceRecord = {
        id: `MNT-${309 + maintenance.length}`,
        title: { en: input.title, ar: input.title },
        assetTag: input.assetTag || 'IT-FAC-0099',
        location: loc.name,
        vendor: { en: input.vendor || 'Internal IT Team', ar: input.vendor || 'فريق تقنية المعلومات الداخلي' },
        scheduledDate: input.scheduledDate || '2026-12-30',
        type: { en: 'Preventive', ar: 'وقائية' },
        status: 'scheduled',
      };
      setMaintenance((prev) => [record, ...prev]);
      pushToast(t.quickModal.createdSuccessMaint, 'success');
    },
    [maintenance.length, pushToast, t.quickModal.createdSuccessMaint]
  );

  const toggleTaskStatus = useCallback(
    (taskId: string) => {
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== taskId) return task;
          const next = task.status === 'done' ? 'todo' : 'done';
          pushToast(next === 'done' ? t.toast.taskDone : t.toast.taskReopened, 'info');
          return { ...task, status: next };
        })
      );
    },
    [pushToast, t.toast.taskDone, t.toast.taskReopened]
  );

  const updateRequestStatus = useCallback(
    (requestId: string, status: RequestStatus) => {
      setRequests((prev) =>
        prev.map((req) => (req.id === requestId ? { ...req, status } : req))
      );
      pushToast(status === 'approved' ? t.toast.approved : t.toast.declined, status === 'approved' ? 'success' : 'info');
    },
    [pushToast, t.toast.approved, t.toast.declined]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    pushToast(t.toast.notificationsCleared, 'info');
  }, [pushToast, t.toast.notificationsCleared]);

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
      workspaceId,
      setWorkspaceId,
      timeframe,
      setTimeframe,
      locationFilter,
      setLocationFilter,
      globalSearch,
      setGlobalSearch,
      tickets,
      assets,
      inventory,
      tasks,
      requests,
      notifications,
      maintenance,
      unreadNotificationsCount,
      selectedTicketId,
      setSelectedTicketId,
      quickActionModal,
      setQuickActionModal,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      alertPrefs,
      toggleAlertPref,
      updateTicketStatus,
      updateTicketPriority,
      addTicket,
      addAsset,
      addRequest,
      addMaintenance,
      toggleTaskStatus,
      updateRequestStatus,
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
      workspaceId,
      timeframe,
      locationFilter,
      globalSearch,
      tickets,
      assets,
      inventory,
      tasks,
      requests,
      notifications,
      maintenance,
      unreadNotificationsCount,
      selectedTicketId,
      quickActionModal,
      mobileSidebarOpen,
      alertPrefs,
      toggleAlertPref,
      updateTicketStatus,
      updateTicketPriority,
      addTicket,
      addAsset,
      addRequest,
      addMaintenance,
      toggleTaskStatus,
      updateRequestStatus,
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
