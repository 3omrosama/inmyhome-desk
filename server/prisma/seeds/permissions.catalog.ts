import { PriorityLevel } from '@prisma/client';

export interface PermissionSeedDef {
  code: string;
  resource: string;
  action: string;
  description: string;
}

export const PERMISSIONS_CATALOG: PermissionSeedDef[] = [
  { code: 'dashboard:read', resource: 'dashboard', action: 'read', description: 'View executive dashboard metrics' },
  { code: 'reports:read', resource: 'reports', action: 'read', description: 'View operational trends and SLA reports' },
  { code: 'tickets:read', resource: 'tickets', action: 'read', description: 'Read workspace tickets' },
  { code: 'tickets:read_own', resource: 'tickets', action: 'read_own', description: 'Read own requested tickets' },
  { code: 'tickets:create', resource: 'tickets', action: 'create', description: 'Create new support tickets' },
  { code: 'tickets:update', resource: 'tickets', action: 'update', description: 'Update ticket status, priority, and assignee' },
  { code: 'assets:read', resource: 'assets', action: 'read', description: 'Read workspace IT assets' },
  { code: 'assets:read_assigned', resource: 'assets', action: 'read_assigned', description: 'Read own assigned IT assets' },
  { code: 'assets:create', resource: 'assets', action: 'create', description: 'Register new IT assets' },
  { code: 'assets:update', resource: 'assets', action: 'update', description: 'Update asset status, assignment, and location' },
  { code: 'inventory:read', resource: 'inventory', action: 'read', description: 'View warehouse stock levels' },
  { code: 'inventory:create', resource: 'inventory', action: 'create', description: 'Add new inventory SKU items' },
  { code: 'inventory:update', resource: 'inventory', action: 'update', description: 'Update inventory thresholds and costs' },
  { code: 'inventory:adjust', resource: 'inventory', action: 'adjust', description: 'Adjust stock on-hand quantities (+ / -)' },
  { code: 'requests:read', resource: 'requests', action: 'read', description: 'View procurement item requests' },
  { code: 'requests:read_own', resource: 'requests', action: 'read_own', description: 'View own submitted item requests' },
  { code: 'requests:create', resource: 'requests', action: 'create', description: 'Submit new item requests' },
  { code: 'requests:approve', resource: 'requests', action: 'approve', description: 'Approve or decline pending item requests' },
  { code: 'requests:procure', resource: 'requests', action: 'procure', description: 'Mark approved requests ordered or fulfilled' },
  { code: 'maintenance:read', resource: 'maintenance', action: 'read', description: 'View maintenance calendar' },
  { code: 'maintenance:create', resource: 'maintenance', action: 'create', description: 'Schedule maintenance windows' },
  { code: 'maintenance:update', resource: 'maintenance', action: 'update', description: 'Update maintenance status' },
  { code: 'tasks:read', resource: 'tasks', action: 'read', description: 'View operational tasks checklist' },
  { code: 'tasks:create', resource: 'tasks', action: 'create', description: 'Add operational tasks' },
  { code: 'tasks:update', resource: 'tasks', action: 'update', description: 'Toggle and update operational tasks' },
  { code: 'directory:read', resource: 'directory', action: 'read', description: 'View employees, departments, locations, and vendors' },
  { code: 'directory:write', resource: 'directory', action: 'write', description: 'Create and edit directory records' },
  { code: 'directory:delete', resource: 'directory', action: 'delete', description: 'Soft-delete or remove directory records' },
  { code: 'invitations:manage', resource: 'invitations', action: 'manage', description: 'Create and revoke workspace invitations' },
  { code: 'members:manage', resource: 'members', action: 'manage', description: 'Manage workspace members and role assignments' },
  { code: 'settings:read', resource: 'settings', action: 'read', description: 'Read workspace settings and SLA policies' },
  { code: 'settings:write', resource: 'settings', action: 'write', description: 'Modify workspace settings and SLA policies' },
  { code: 'audit:read', resource: 'audit', action: 'read', description: 'View immutable tenant audit logs' },
];

export interface RoleTemplateDef {
  code: string;
  nameEn: string;
  nameAr: string;
  permissions: string[];
}

const ALL_PERMISSION_CODES = PERMISSIONS_CATALOG.map((p) => p.code);

export const SYSTEM_ROLE_TEMPLATES: RoleTemplateDef[] = [
  {
    code: 'tenant_admin',
    nameEn: 'Tenant Administrator',
    nameAr: 'مدير مساحة العمل',
    permissions: ALL_PERMISSION_CODES,
  },
  {
    code: 'it_manager',
    nameEn: 'IT Operations Manager',
    nameAr: 'مدير عمليات تقنية المعلومات',
    permissions: [
      'dashboard:read',
      'reports:read',
      'tickets:read',
      'tickets:create',
      'tickets:update',
      'assets:read',
      'assets:create',
      'assets:update',
      'inventory:read',
      'inventory:create',
      'inventory:update',
      'inventory:adjust',
      'requests:read',
      'requests:create',
      'requests:approve',
      'requests:procure',
      'maintenance:read',
      'maintenance:create',
      'maintenance:update',
      'tasks:read',
      'tasks:create',
      'tasks:update',
      'directory:read',
      'directory:write',
      'directory:delete',
      'settings:read',
      'audit:read',
    ],
  },
  {
    code: 'it_agent',
    nameEn: 'IT Support Engineer',
    nameAr: 'مهندس دعم تقنية المعلومات',
    permissions: [
      'dashboard:read',
      'reports:read',
      'tickets:read',
      'tickets:create',
      'tickets:update',
      'assets:read',
      'assets:create',
      'assets:update',
      'inventory:read',
      'inventory:adjust',
      'requests:read',
      'requests:create',
      'requests:procure',
      'maintenance:read',
      'maintenance:create',
      'maintenance:update',
      'tasks:read',
      'tasks:create',
      'tasks:update',
      'directory:read',
    ],
  },
  {
    code: 'approver',
    nameEn: 'Department Approver',
    nameAr: 'معتمد الطلبات',
    permissions: [
      'dashboard:read',
      'reports:read',
      'tickets:read',
      'tickets:create',
      'assets:read',
      'inventory:read',
      'requests:read',
      'requests:create',
      'requests:approve',
      'maintenance:read',
      'tasks:read',
      'directory:read',
    ],
  },
  {
    code: 'requester',
    nameEn: 'Employee Requester',
    nameAr: 'موظف مقدم طلبات',
    permissions: [
      'tickets:read_own',
      'tickets:create',
      'assets:read_assigned',
      'requests:read_own',
      'requests:create',
    ],
  },
  {
    code: 'viewer',
    nameEn: 'Auditor / Viewer',
    nameAr: 'مراقب / قراءة فقط',
    permissions: [
      'dashboard:read',
      'reports:read',
      'tickets:read',
      'assets:read',
      'inventory:read',
      'requests:read',
      'maintenance:read',
      'tasks:read',
      'directory:read',
      'audit:read',
    ],
  },
];

export interface DefaultSlaPolicyDef {
  priority: PriorityLevel;
  firstResponseTargetMin: number;
  resolutionTargetMin: number;
  targetLabel: string;
  pauseOnPending: boolean;
}

export const DEFAULT_SLA_POLICIES: DefaultSlaPolicyDef[] = [
  { priority: 'critical', firstResponseTargetMin: 15, resolutionTargetMin: 60, targetLabel: '1h', pauseOnPending: true },
  { priority: 'high', firstResponseTargetMin: 30, resolutionTargetMin: 240, targetLabel: '4h', pauseOnPending: true },
  { priority: 'medium', firstResponseTargetMin: 60, resolutionTargetMin: 480, targetLabel: '8h', pauseOnPending: true },
  { priority: 'low', firstResponseTargetMin: 120, resolutionTargetMin: 1440, targetLabel: '24h', pauseOnPending: true },
];
