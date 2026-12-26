export type Language = 'en' | 'ar';
export type Theme = 'dark' | 'light';

export type NavSection =
  | 'dashboard'
  | 'tickets'
  | 'assets'
  | 'inventory'
  | 'maintenance'
  | 'employees'
  | 'departments'
  | 'locations'
  | 'vendors'
  | 'reports'
  | 'settings';

export type TimeframeFilter = '7d' | '30d' | '90d';

export type TicketStatus = 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed';
export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';
export type AssetStatus = 'in_use' | 'available' | 'maintenance' | 'retired';
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type RequestStatus =
  | 'pending_approval'
  | 'approved'
  | 'declined'
  | 'ordered'
  | 'fulfilled';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed';

export type InventoryCategoryKey =
  | 'laptops'
  | 'monitors'
  | 'networking'
  | 'peripherals'
  | 'spare_parts'
  | 'licenses';

export type AssetCategoryKey = 'laptops' | 'servers' | 'networking' | 'monitors' | 'mobile';

export interface BilingualText {
  en: string;
  ar: string;
}

export interface TenantWorkspace {
  id: string;
  name: BilingualText;
  sector: BilingualText;
  city: BilingualText;
}

export interface UserProfile {
  name: BilingualText;
  role: BilingualText;
  department: BilingualText;
  location: BilingualText;
  email: string;
  employeeCode: string;
  avatarUrl: string;
  initials: string;
}

export interface TicketRecord {
  id: string;
  title: BilingualText;
  description: BilingualText;
  category: BilingualText;
  status: TicketStatus;
  priority: PriorityLevel;
  requester: BilingualText;
  department: BilingualText;
  locationId: string;
  location: BilingualText;
  assignee: BilingualText;
  assigneeAvatar?: string;
  assigneeInitials: string;
  slaRemainingMinutes: number; // negative means breached
  slaTargetLabel: string;
  firstResponseMinutes: number;
  resolutionHours: number;
  createdAt: string; // ISO date string YYYY-MM-DD
  daysAgo: number;
  relativeTime: BilingualText;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: BilingualText;
  categoryKey: InventoryCategoryKey;
  category: BilingualText;
  locationId: string;
  location: BilingualText;
  quantity: number;
  minThreshold: number;
  unitCostEgp: number;
  status: StockStatus;
}

export interface AssetRecord {
  id: string;
  tag: string;
  name: BilingualText;
  model: string;
  serial: string;
  categoryKey: AssetCategoryKey;
  category: BilingualText;
  status: AssetStatus;
  assignedTo: BilingualText;
  department: BilingualText;
  locationId: string;
  location: BilingualText;
  warrantyUntil: string;
  valueEgp: number;
}

export interface TaskItem {
  id: string;
  title: BilingualText;
  category: BilingualText;
  priority: PriorityLevel;
  dueLabel: BilingualText;
  assignee: BilingualText;
  status: TaskStatus;
  locationId: string;
  daysAgo: number;
}

export interface RequestedItemRecord {
  id: string;
  itemName: BilingualText;
  requester: BilingualText;
  department: BilingualText;
  quantity: number;
  estimatedCostEgp: number;
  status: RequestStatus;
  priority: PriorityLevel;
  locationId: string;
  daysAgo: number;
  requestedAt: BilingualText;
}

export interface NotificationItem {
  id: string;
  title: BilingualText;
  detail: BilingualText;
  type: 'sla' | 'approval' | 'inventory' | 'maintenance' | 'ticket';
  time: BilingualText;
  read: boolean;
  targetSection: NavSection;
  locationId?: string;
}

export interface MaintenanceRecord {
  id: string;
  title: BilingualText;
  assetTag: string;
  locationId: string;
  location: BilingualText;
  vendor: BilingualText;
  scheduledDate: string;
  type: BilingualText;
  status: MaintenanceStatus;
}

export interface EmployeeRecord {
  id: string;
  code: string;
  name: BilingualText;
  role: BilingualText;
  department: BilingualText;
  locationId: string;
  location: BilingualText;
  email: string;
  assignedAssets: number;
  avatarUrl?: string;
  initials: string;
}

export interface DepartmentRecord {
  id: string;
  name: BilingualText;
  head: BilingualText;
  employeesCount: number;
  activeTickets: number;
  allocatedAssets: number;
  annualBudgetEgp: number;
}

export interface LocationRecord {
  id: string;
  name: BilingualText;
  governorate: BilingualText;
  address: BilingualText;
  manager: BilingualText;
  staffCount: number;
  assetsCount: number;
  openTickets: number;
}

export interface VendorRecord {
  id: string;
  name: BilingualText;
  category: BilingualText;
  contactName: BilingualText;
  phone: string;
  slaTier: BilingualText;
  contractExpiry: string;
  activeContracts: number;
}

export interface MonthlyTrendPoint {
  month: BilingualText;
  created: number;
  resolved: number;
  sla: number;
}

export interface WorkspaceDataset {
  workspace: TenantWorkspace;
  currentUser: UserProfile;
  locations: LocationRecord[];
  tickets: TicketRecord[];
  assets: AssetRecord[];
  inventory: InventoryItem[];
  tasks: TaskItem[];
  requests: RequestedItemRecord[];
  notifications: NotificationItem[];
  maintenance: MaintenanceRecord[];
  employees: EmployeeRecord[];
  departments: DepartmentRecord[];
  vendors: VendorRecord[];
  monthlyTrends: MonthlyTrendPoint[];
}

export interface ItsmRepository {
  getWorkspaces(): TenantWorkspace[];
  getWorkspaceDataset(workspaceId: string): WorkspaceDataset;
}

export type QuickActionType = 'ticket' | 'asset' | 'request' | 'maintenance';

export type DirectoryEntityType = 'employees' | 'departments' | 'locations' | 'vendors';
