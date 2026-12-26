import 'dotenv/config';
import argon2 from 'argon2';
import {
  AssetCategoryKey,
  AssetStatus,
  InventoryCategoryKey,
  MaintenanceStatus,
  NavSection,
  NotificationType,
  PriorityLevel,
  Prisma,
  PrismaClient,
  RequestStatus,
  TaskStatus,
  TicketStatus,
} from '@prisma/client';
import {
  DEFAULT_SLA_POLICIES,
  SYSTEM_ROLE_TEMPLATES,
} from './permissions.catalog';
import { seedProduction } from './production.seed';

export function assertDemoSeedAllowed(
  env: NodeJS.ProcessEnv = process.env,
): void {
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'REFUSED: demo.seed.ts must NEVER run when NODE_ENV=production. Use production.seed.ts instead.',
    );
  }
  if (env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error(
      'REFUSED: demo.seed.ts requires explicit ALLOW_DEMO_SEED=true in a non-production environment.',
    );
  }
}

export function resolveDemoUserPassword(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const password = env.DEMO_USER_PASSWORD?.trim();
  if (!password) {
    throw new Error(
      'REFUSED: DEMO_USER_PASSWORD must be explicitly provided when demo seeding is enabled.',
    );
  }
  if (password.length < 12) {
    throw new Error(
      'REFUSED: DEMO_USER_PASSWORD must be at least 12 characters long.',
    );
  }
  return password;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function yearsFromNow(years: number): Date {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d;
}

function addMinutes(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60_000);
}

interface DemoTenantSpec {
  slug: string;
  nameEn: string;
  nameAr: string;
  sectorEn: string;
  sectorAr: string;
  cityEn: string;
  cityAr: string;
  locations: Array<{
    key: string;
    nameEn: string;
    nameAr: string;
    governorateEn: string;
    governorateAr: string;
    addressEn: string;
    addressAr: string;
    managerLabelEn: string;
    managerLabelAr: string;
    staffCount: number;
  }>;
  departments: Array<{
    nameEn: string;
    nameAr: string;
    headLabelEn: string;
    headLabelAr: string;
    employeesCount: number;
    annualBudgetEgp: number;
  }>;
  employees: Array<{
    code: string;
    nameEn: string;
    nameAr: string;
    roleEn: string;
    roleAr: string;
    departmentNameEn: string;
    departmentNameAr: string;
    locationKey: string;
    email: string;
    avatarKey?: string;
    initials: string;
  }>;
  vendors: Array<{
    nameEn: string;
    nameAr: string;
    categoryEn: string;
    categoryAr: string;
    contactNameEn: string;
    contactNameAr: string;
    phone: string;
    slaTierEn: string;
    slaTierAr: string;
    expiryYears: number;
    activeContracts: number;
  }>;
  tickets: Array<{
    ticketCode: string;
    titleEn: string;
    titleAr: string;
    descriptionEn: string;
    descriptionAr: string;
    categoryEn: string;
    categoryAr: string;
    status: TicketStatus;
    priority: PriorityLevel;
    requesterEn: string;
    requesterAr: string;
    departmentEn: string;
    departmentAr: string;
    locationKey: string;
    assigneeEn: string;
    assigneeAr: string;
    slaRemainingMinutes: number;
    slaTargetMinutes: number;
    slaTargetLabel: string;
    firstResponseMinutes: number;
    resolutionHours: number;
    daysAgo: number;
  }>;
  assets: Array<{
    tag: string;
    nameEn: string;
    nameAr: string;
    model: string;
    serial: string;
    categoryKey: AssetCategoryKey;
    status: AssetStatus;
    assignedToEn: string;
    assignedToAr: string;
    departmentEn: string;
    departmentAr: string;
    locationKey: string;
    warrantyYears: number;
    valueEgp: number;
  }>;
  inventory: Array<{
    sku: string;
    nameEn: string;
    nameAr: string;
    categoryKey: InventoryCategoryKey;
    locationKey: string;
    quantity: number;
    minThreshold: number;
    unitCostEgp: number;
  }>;
  tasks: Array<{
    titleEn: string;
    titleAr: string;
    categoryEn: string;
    categoryAr: string;
    priority: PriorityLevel;
    dueLabelEn: string;
    dueLabelAr: string;
    assigneeEn: string;
    assigneeAr: string;
    status: TaskStatus;
    locationKey: string;
    daysAgo: number;
  }>;
  requests: Array<{
    requestCode: string;
    itemNameEn: string;
    itemNameAr: string;
    requesterEn: string;
    requesterAr: string;
    departmentEn: string;
    departmentAr: string;
    quantity: number;
    estimatedCostEgp: number;
    status: RequestStatus;
    priority: PriorityLevel;
    locationKey: string;
    daysAgo: number;
  }>;
  maintenance: Array<{
    maintenanceCode: string;
    titleEn: string;
    titleAr: string;
    assetTag: string;
    locationKey: string;
    vendorEn: string;
    vendorAr: string;
    scheduledDaysOffset: number;
    typeEn: string;
    typeAr: string;
    status: MaintenanceStatus;
  }>;
  notifications: Array<{
    dedupKey: string;
    titleEn: string;
    titleAr: string;
    detailEn: string;
    detailAr: string;
    type: NotificationType;
    isRead: boolean;
    targetSection: NavSection;
    locationKey: string;
  }>;
  monthlyTrends: Array<{
    yearMonth: string;
    monthEn: string;
    monthAr: string;
    created: number;
    resolved: number;
    sla: number;
  }>;
  sequences: Record<string, number>;
  memberships: Array<{
    userEmail: string;
    roleCode: string;
    employeeCode?: string;
    defaultLocationKey: string;
  }>;
}

const AVATAR_DIRECTOR = '/src/assets/images/avatar_it_director_1798259983203.jpg';
const AVATAR_ENG_FEMALE = '/src/assets/images/avatar_engineer_female_1798259983370.jpg';
const AVATAR_ENG_MALE = '/src/assets/images/avatar_engineer_male_1798259983670.jpg';

const DEMO_USERS = [
  {
    email: 'karim.elmasry@company.example',
    fullNameEn: 'Karim El-Masry',
    fullNameAr: 'كريم المصري',
    initials: 'KM',
    avatarKey: AVATAR_DIRECTOR,
  },
  {
    email: 'noha.hassan@company.example',
    fullNameEn: 'Noha Hassan',
    fullNameAr: 'نهى حسن',
    initials: 'NH',
    avatarKey: AVATAR_ENG_FEMALE,
  },
  {
    email: 'youssef.a@company.example',
    fullNameEn: 'Youssef Abdelrahman',
    fullNameAr: 'يوسف عبدالرحمن',
    initials: 'YA',
    avatarKey: AVATAR_ENG_MALE,
  },
];

const DEMO_TENANTS: DemoTenantSpec[] = [
  // ==========================================================================
  // Workspace 1: ws-nile — Delta Enterprise Group
  // ==========================================================================
  {
    slug: 'ws-nile',
    nameEn: 'Delta Enterprise Group',
    nameAr: 'مجموعة دلتا القابضة',
    sectorEn: 'Financial & Industrial Holding',
    sectorAr: 'قابضة مالية وصناعية',
    cityEn: 'Smart Village, Giza',
    cityAr: 'القرية الذكية، الجيزة',
    locations: [
      {
        key: 'loc-sv',
        nameEn: 'Smart Village HQ',
        nameAr: 'المقر الرئيسي - القرية الذكية',
        governorateEn: 'Giza',
        governorateAr: 'الجيزة',
        addressEn: 'Building B142, Cairo–Alexandria Desert Rd',
        addressAr: 'مبنى B142، طريق القاهرة الإسكندرية الصحراوي',
        managerLabelEn: 'Karim El-Masry',
        managerLabelAr: 'كريم المصري',
        staffCount: 285,
      },
      {
        key: 'loc-nc',
        nameEn: 'New Cairo Office',
        nameAr: 'مكتب القاهرة الجديدة',
        governorateEn: 'Cairo',
        governorateAr: 'القاهرة',
        addressEn: '90th Street North, Fifth Settlement',
        addressAr: 'شارع التسعين الشمالي، التجمع الخامس',
        managerLabelEn: 'Noha Hassan',
        managerLabelAr: 'نهى حسن',
        staffCount: 164,
      },
      {
        key: 'loc-alex',
        nameEn: 'Alexandria Branch',
        nameAr: 'فرع الإسكندرية',
        governorateEn: 'Alexandria',
        governorateAr: 'الإسكندرية',
        addressEn: 'Smouha Business Park, Floor 6',
        addressAr: 'مجمع سموحة للأعمال، الدور السادس',
        managerLabelEn: 'Tarek Mansour',
        managerLabelAr: 'طارق منصور',
        staffCount: 92,
      },
      {
        key: 'loc-oct',
        nameEn: '6th of October Plant',
        nameAr: 'مصنع السادس من أكتوبر',
        governorateEn: 'Giza',
        governorateAr: 'الجيزة',
        addressEn: 'Industrial Zone 3, Plot 48',
        addressAr: 'المنطقة الصناعية الثالثة، قطعة 48',
        managerLabelEn: 'Youssef Abdelrahman',
        managerLabelAr: 'يوسف عبدالرحمن',
        staffCount: 140,
      },
      {
        key: 'loc-maadi',
        nameEn: 'Maadi Tech Hub',
        nameAr: 'مركز المعادي التقني',
        governorateEn: 'Cairo',
        governorateAr: 'القاهرة',
        addressEn: 'Ring Road, Technology Park C4',
        addressAr: 'الطريق الدائري، المنطقة التكنولوجية C4',
        managerLabelEn: 'Salma Farid',
        managerLabelAr: 'سلمى فريد',
        staffCount: 118,
      },
    ],
    departments: [
      { nameEn: 'Information Technology', nameAr: 'تقنية المعلومات', headLabelEn: 'Karim El-Masry', headLabelAr: 'كريم المصري', employeesCount: 28, annualBudgetEgp: 14800000 },
      { nameEn: 'Finance', nameAr: 'المالية', headLabelEn: 'Mona El-Shafei', headLabelAr: 'منى الشافعي', employeesCount: 64, annualBudgetEgp: 4200000 },
      { nameEn: 'Operations', nameAr: 'العمليات', headLabelEn: 'Tarek Mansour', headLabelAr: 'طارق منصور', employeesCount: 215, annualBudgetEgp: 6900000 },
      { nameEn: 'Human Resources', nameAr: 'الموارد البشرية', headLabelEn: 'Heba Nabil', headLabelAr: 'هبة نبيل', employeesCount: 38, annualBudgetEgp: 2150000 },
      { nameEn: 'Marketing', nameAr: 'التسويق', headLabelEn: 'Rana Adel', headLabelAr: 'رنا عادل', employeesCount: 44, annualBudgetEgp: 3650000 },
    ],
    employees: [
      { code: 'EMP-1042', nameEn: 'Karim El-Masry', nameAr: 'كريم المصري', roleEn: 'Head of IT Operations', roleAr: 'رئيس عمليات تقنية المعلومات', departmentNameEn: 'Information Technology', departmentNameAr: 'تقنية المعلومات', locationKey: 'loc-sv', email: 'karim.elmasry@company.example', avatarKey: AVATAR_DIRECTOR, initials: 'KM' },
      { code: 'EMP-1108', nameEn: 'Noha Hassan', nameAr: 'نهى حسن', roleEn: 'Senior Systems Engineer', roleAr: 'مهندسة أنظمة أولى', departmentNameEn: 'Information Technology', departmentNameAr: 'تقنية المعلومات', locationKey: 'loc-nc', email: 'noha.hassan@company.example', avatarKey: AVATAR_ENG_FEMALE, initials: 'NH' },
      { code: 'EMP-1184', nameEn: 'Youssef Abdelrahman', nameAr: 'يوسف عبدالرحمن', roleEn: 'Network & Security Engineer', roleAr: 'مهندس شبكات وأمن سيبراني', departmentNameEn: 'Information Technology', departmentNameAr: 'تقنية المعلومات', locationKey: 'loc-oct', email: 'youssef.a@company.example', avatarKey: AVATAR_ENG_MALE, initials: 'YA' },
      { code: 'EMP-1201', nameEn: 'Mona El-Shafei', nameAr: 'منى الشافعي', roleEn: 'Finance Controller', roleAr: 'مراقب مالي', departmentNameEn: 'Finance', departmentNameAr: 'المالية', locationKey: 'loc-sv', email: 'mona.shafei@company.example', initials: 'MS' },
      { code: 'EMP-1244', nameEn: 'Tarek Mansour', nameAr: 'طارق منصور', roleEn: 'Branch Operations Manager', roleAr: 'مدير عمليات الفرع', departmentNameEn: 'Operations', departmentNameAr: 'العمليات', locationKey: 'loc-alex', email: 'tarek.mansour@company.example', initials: 'TM' },
      { code: 'EMP-1290', nameEn: 'Rana Adel', nameAr: 'رنا عادل', roleEn: 'Brand Design Lead', roleAr: 'قائدة تصميم الهوية البصرية', departmentNameEn: 'Marketing', departmentNameAr: 'التسويق', locationKey: 'loc-maadi', email: 'rana.adel@company.example', initials: 'RA' },
    ],
    vendors: [
      { nameEn: 'NileNet Solutions', nameAr: 'نايل نت للحلول', categoryEn: 'Networking & Security', categoryAr: 'الشبكات والأمن السيبراني', contactNameEn: 'Omar El-Khatib', contactNameAr: 'عمر الخطيب', phone: '+20 2 3535 4810', slaTierEn: '24/7 Gold (4h)', slaTierAr: 'ذهبي 24/7 (4 س)', expiryYears: 1, activeContracts: 3 },
      { nameEn: 'Telecom Egypt Enterprise', nameAr: 'المصرية للاتصالات للأعمال', categoryEn: 'ISP & Fiber Leased Lines', categoryAr: 'الإنترنت وخطوط الألياف الضوئية', contactNameEn: 'Shady Magdy', contactNameAr: 'شادي مجدي', phone: '+20 2 2577 9102', slaTierEn: 'Enterprise (2h)', slaTierAr: 'مؤسسي (2 س)', expiryYears: 2, activeContracts: 5 },
      { nameEn: 'Raya Corporate Systems', nameAr: 'راية لأنظمة الشركات', categoryEn: 'Hardware Supply & Warranty', categoryAr: 'توريد الأجهزة والضمان', contactNameEn: 'Dalia Samir', contactNameAr: 'داليا سمير', phone: '+20 2 3827 6000', slaTierEn: 'Next Business Day', slaTierAr: 'يوم العمل التالي', expiryYears: 1, activeContracts: 2 },
      { nameEn: 'Delta Power Systems', nameAr: 'دلتا لأنظمة الطاقة', categoryEn: 'UPS & Data Center Cooling', categoryAr: 'أنظمة UPS وتبريد غرف الخوادم', contactNameEn: 'Ibrahim Lotfy', contactNameAr: 'إبراهيم لطفي', phone: '+20 2 3833 2190', slaTierEn: '24/7 Silver (6h)', slaTierAr: 'فضي 24/7 (6 س)', expiryYears: 1, activeContracts: 2 },
    ],
    tickets: [
      { ticketCode: 'INC-2481', titleEn: 'Core switch packet loss on 3rd floor wing B', titleAr: 'فقدان حزم بيانات في المبدل الرئيسي بالدور الثالث', descriptionEn: 'Finance and Procurement workstations report intermittent ERP timeouts since 08:40 EET. Redundant uplink failover verified, investigating SFP transceiver.', descriptionAr: 'أبلغت محطات عمل المالية والمشتريات عن انقطاعات متقطعة في نظام ERP منذ الساعة 08:40 صباحاً. جارٍ فحص وحدة الألياف الضوئية SFP.', categoryEn: 'Networking', categoryAr: 'الشبكات', status: 'in_progress', priority: 'critical', requesterEn: 'Mona El-Shafei', requesterAr: 'منى الشافعي', departmentEn: 'Finance', departmentAr: 'المالية', locationKey: 'loc-sv', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', slaRemainingMinutes: -28, slaTargetMinutes: 60, slaTargetLabel: '1h', firstResponseMinutes: 11, resolutionHours: 2.2, daysAgo: 1 },
      { ticketCode: 'INC-2480', titleEn: 'SSO login loop for remote VPN users in Alexandria', titleAr: 'مشكلة تكرار تسجيل الدخول عبر VPN لمستخدمي الإسكندرية', descriptionEn: 'Six branch employees cannot complete MFA token verification when connecting through the Cairo gateway.', descriptionAr: 'يواجه ستة موظفين في الفرع تعثراً في إتمام المصادقة الثنائية عند الاتصال ببوابة القاهرة.', categoryEn: 'Identity & Access', categoryAr: 'الهوية والصلاحيات', status: 'open', priority: 'high', requesterEn: 'Tarek Mansour', requesterAr: 'طارق منصور', departmentEn: 'Operations', departmentAr: 'العمليات', locationKey: 'loc-alex', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', slaRemainingMinutes: 74, slaTargetMinutes: 240, slaTargetLabel: '4h', firstResponseMinutes: 16, resolutionHours: 3.1, daysAgo: 1 },
      { ticketCode: 'REQ-2479', titleEn: 'Provision SAP access & laptop for new financial analyst', titleAr: 'تجهيز صلاحيات SAP وحاسوب محمول لمحلل مالي جديد', descriptionEn: 'Onboarding ticket starting Sunday. Needs standard Latitude 5540 profile, corporate email, and read/post access for cost centers.', descriptionAr: 'طلب تهيئة موظف جديد يبدأ الأحد. يتطلب جهاز Latitude 5540 وبريد الشركة وصلاحيات مراكز التكلفة.', categoryEn: 'Onboarding', categoryAr: 'تهيئة الموظفين', status: 'pending', priority: 'medium', requesterEn: 'Heba Nabil', requesterAr: 'هبة نبيل', departmentEn: 'Human Resources', departmentAr: 'الموارد البشرية', locationKey: 'loc-nc', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', slaRemainingMinutes: 640, slaTargetMinutes: 1440, slaTargetLabel: '24h', firstResponseMinutes: 22, resolutionHours: 4.5, daysAgo: 2 },
      { ticketCode: 'INC-2478', titleEn: 'Thermal printer queue stalled in Warehouse Gate 2', titleAr: 'توقف طابور الطابعة الحرارية ببوابة المخزن 2', descriptionEn: 'Barcode dispatch labels are not printing from the shipping terminal after firmware update.', descriptionAr: 'ملصقات الشحن بالباركود لا تطبع من محطة الإرسال بعد تحديث البرنامج الثابت.', categoryEn: 'Hardware', categoryAr: 'الأجهزة', status: 'in_progress', priority: 'high', requesterEn: 'Mostafa Kamel', requesterAr: 'مصطفى كامل', departmentEn: 'Supply Chain', departmentAr: 'سلاسل الإمداد', locationKey: 'loc-oct', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', slaRemainingMinutes: 95, slaTargetMinutes: 240, slaTargetLabel: '4h', firstResponseMinutes: 14, resolutionHours: 2.8, daysAgo: 2 },
      { ticketCode: 'INC-2477', titleEn: 'Outlook shared mailbox sync delay for Legal team', titleAr: 'تأخر مزامنة صندوق البريد المشترك لفريق الشؤون القانونية', descriptionEn: 'Inbound contract notifications take up to 20 minutes to appear in the shared archive folder.', descriptionAr: 'تستغرق إشعارات العقود الواردة ما يصل إلى 20 دقيقة للظهور في مجلد الأرشيف المشترك.', categoryEn: 'Collaboration', categoryAr: 'التواصل والعمل', status: 'resolved', priority: 'medium', requesterEn: 'Dina Shawky', requesterAr: 'دينا شوقي', departmentEn: 'Legal', departmentAr: 'الشؤون القانونية', locationKey: 'loc-nc', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', slaRemainingMinutes: 180, slaTargetMinutes: 480, slaTargetLabel: '8h', firstResponseMinutes: 18, resolutionHours: 3.6, daysAgo: 3 },
      { ticketCode: 'REQ-2476', titleEn: 'Upgrade Adobe Creative Cloud seat for Brand team', titleAr: 'ترقية رخصة Adobe Creative Cloud لفريق الهوية البصرية', descriptionEn: 'Requesting upgrade from Photography plan to full All Apps license for Q1 campaign production.', descriptionAr: 'طلب ترقية الاشتراك إلى باقة جميع التطبيقات لتنفيذ حملات الربع الأول.', categoryEn: 'Software License', categoryAr: 'تراخيص البرامج', status: 'resolved', priority: 'low', requesterEn: 'Rana Adel', requesterAr: 'رنا عادل', departmentEn: 'Marketing', departmentAr: 'التسويق', locationKey: 'loc-maadi', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', slaRemainingMinutes: 1200, slaTargetMinutes: 2880, slaTargetLabel: '48h', firstResponseMinutes: 25, resolutionHours: 6.0, daysAgo: 5 },
      { ticketCode: 'INC-2475', titleEn: 'Backup job warning on Hyper-V node SRV-CAI-04', titleAr: 'تحذير في عملية النسخ الاحتياطي للخادم SRV-CAI-04', descriptionEn: 'Nightly incremental snapshot exceeded retention threshold by 42 GB; cleared expired checkpoints.', descriptionAr: 'تجاوزت النسخة التزايدية الليلية السعة المحددة بمقدار 42 جيجابايت؛ تم حذف نقاط الاستعادة المنتهية.', categoryEn: 'Infrastructure', categoryAr: 'البنية التحتية', status: 'closed', priority: 'high', requesterEn: 'System Monitor', requesterAr: 'مراقبة الأنظمة', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', locationKey: 'loc-sv', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', slaRemainingMinutes: 240, slaTargetMinutes: 240, slaTargetLabel: '4h', firstResponseMinutes: 9, resolutionHours: 2.1, daysAgo: 8 },
      { ticketCode: 'INC-2474', titleEn: 'Boardroom HDMI matrix switcher audio drop', titleAr: 'انقطاع الصوت في محول شاشات قاعة الاجتماعات الرئيسية', descriptionEn: 'No sound routed to ceiling speakers during hybrid executive meeting.', descriptionAr: 'عدم انتقال الصوت إلى مكبرات السقف أثناء الاجتماع التنفيذي الهجين.', categoryEn: 'AV & Meeting Rooms', categoryAr: 'قاعات الاجتماعات', status: 'open', priority: 'medium', requesterEn: 'Amr Soliman', requesterAr: 'عمرو سليمان', departmentEn: 'Executive Office', departmentAr: 'المكتب التنفيذي', locationKey: 'loc-sv', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', slaRemainingMinutes: 210, slaTargetMinutes: 480, slaTargetLabel: '8h', firstResponseMinutes: 12, resolutionHours: 3.0, daysAgo: 12 },
      { ticketCode: 'REQ-2473', titleEn: 'Replace degraded battery on ThinkPad T14 Gen 3', titleAr: 'استبدال بطارية تالفة لجهاز ThinkPad T14 Gen 3', descriptionEn: 'Battery health dropped to 41% under warranty. Spare battery requested from central depot.', descriptionAr: 'انخفضت كفاءة البطارية إلى 41% ضمن فترة الضمان. تم طلب بطارية بديلة من المخزن المركزي.', categoryEn: 'Hardware', categoryAr: 'الأجهزة', status: 'resolved', priority: 'low', requesterEn: 'Ahmed Saber', requesterAr: 'أحمد صابر', departmentEn: 'Sales', departmentAr: 'المبيعات', locationKey: 'loc-maadi', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', slaRemainingMinutes: 900, slaTargetMinutes: 2880, slaTargetLabel: '48h', firstResponseMinutes: 19, resolutionHours: 5.2, daysAgo: 17 },
      { ticketCode: 'INC-2472', titleEn: 'Wi-Fi roaming drop near production assembly line 4', titleAr: 'انقطاع شبكة Wi-Fi بالقرب من خط الإنتاج الرابع', descriptionEn: 'Handheld scanners reconnect every 4 minutes between AP-OCT-11 and AP-OCT-12.', descriptionAr: 'تعاني الماسحات المحمولة من إعادة اتصال كل 4 دقائق بين نقطتي الوصول.', categoryEn: 'Networking', categoryAr: 'الشبكات', status: 'closed', priority: 'medium', requesterEn: 'Khaled Rashad', requesterAr: 'خالد رشاد', departmentEn: 'Operations', departmentAr: 'العمليات', locationKey: 'loc-oct', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', slaRemainingMinutes: 310, slaTargetMinutes: 480, slaTargetLabel: '8h', firstResponseMinutes: 15, resolutionHours: 3.4, daysAgo: 28 },
      { ticketCode: 'REQ-2471', titleEn: 'Configure dedicated VLAN for guest conference kiosk', titleAr: 'إعداد شبكة VLAN مخصصة لجهاز تسجيل الزوار', descriptionEn: 'Isolated internet-only segment required before upcoming investor day event.', descriptionAr: 'مطلوب شبكة معزولة للإنترنت فقط قبل فعالية يوم المستثمرين القادمة.', categoryEn: 'Security', categoryAr: 'الأمن السيبراني', status: 'closed', priority: 'medium', requesterEn: 'Salma Farid', requesterAr: 'سلمى فريد', departmentEn: 'Administration', departmentAr: 'الشؤون الإدارية', locationKey: 'loc-maadi', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', slaRemainingMinutes: 400, slaTargetMinutes: 1440, slaTargetLabel: '24h', firstResponseMinutes: 17, resolutionHours: 4.1, daysAgo: 45 },
      { ticketCode: 'INC-2470', titleEn: 'SQL reporting replica lag during month-end close', titleAr: 'بطء نسخة تقارير SQL أثناء إقفال نهاية الشهر', descriptionEn: 'Added missing composite index and shifted ETL window by 45 minutes.', descriptionAr: 'تمت إضافة الفهرس المطلوب وتعديل وقت مزامنة البيانات بمقدار 45 دقيقة.', categoryEn: 'Databases', categoryAr: 'قواعد البيانات', status: 'resolved', priority: 'critical', requesterEn: 'Hany Fouad', requesterAr: 'هاني فؤاد', departmentEn: 'Finance', departmentAr: 'المالية', locationKey: 'loc-sv', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', slaRemainingMinutes: 145, slaTargetMinutes: 60, slaTargetLabel: '1h', firstResponseMinutes: 8, resolutionHours: 1.9, daysAgo: 57 },
    ],
    assets: [
      { tag: 'IT-LPT-0842', nameEn: 'Dell Latitude 7440', nameAr: 'ديل لاتيتيود 7440', model: 'Core i7-1365U / 32GB / 1TB', serial: 'DL7440EG912', categoryKey: 'laptops', status: 'in_use', assignedToEn: 'Mona El-Shafei', assignedToAr: 'منى الشافعي', departmentEn: 'Finance', departmentAr: 'المالية', locationKey: 'loc-sv', warrantyYears: 2, valueEgp: 68500 },
      { tag: 'IT-SRV-0014', nameEn: 'Dell PowerEdge R750', nameAr: 'خادم Dell PowerEdge R750', model: 'Dual Xeon / 256GB / 12TB', serial: 'PE750SV014', categoryKey: 'servers', status: 'in_use', assignedToEn: 'Infrastructure Team', assignedToAr: 'فريق البنية التحتية', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', locationKey: 'loc-sv', warrantyYears: 3, valueEgp: 645000 },
      { tag: 'IT-NET-0109', nameEn: 'Cisco Catalyst 9300-48P', nameAr: 'مبدل شبكة Cisco Catalyst 9300-48P', model: '48-Port PoE+ Managed', serial: 'CS9300EG409', categoryKey: 'networking', status: 'maintenance', assignedToEn: 'Youssef Abdelrahman', assignedToAr: 'يوسف عبدالرحمن', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', locationKey: 'loc-sv', warrantyYears: 2, valueEgp: 215000 },
      { tag: 'IT-LPT-0911', nameEn: 'MacBook Pro 14" M3 Pro', nameAr: 'ماك بوك برو 14 بوصة M3 Pro', model: '18GB / 512GB Space Black', serial: 'MBP14EG881', categoryKey: 'laptops', status: 'in_use', assignedToEn: 'Rana Adel', assignedToAr: 'رنا عادل', departmentEn: 'Marketing', departmentAr: 'التسويق', locationKey: 'loc-maadi', warrantyYears: 1, valueEgp: 108000 },
      { tag: 'IT-MON-0455', nameEn: 'Dell UltraSharp U2723QE', nameAr: 'شاشة Dell UltraSharp U2723QE', model: '27" 4K IPS USB-C Hub', serial: 'U2723EG455', categoryKey: 'monitors', status: 'available', assignedToEn: 'Central IT Pool', assignedToAr: 'مخزن تقنية المعلومات', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', locationKey: 'loc-nc', warrantyYears: 2, valueEgp: 24200 },
      { tag: 'IT-MOB-0238', nameEn: 'Zebra TC26 Barcode Scanner', nameAr: 'ماسح باركود Zebra TC26', model: 'Rugged Android / 4G', serial: 'ZB26OCT238', categoryKey: 'mobile', status: 'in_use', assignedToEn: 'Mostafa Kamel', assignedToAr: 'مصطفى كامل', departmentEn: 'Supply Chain', departmentAr: 'سلاسل الإمداد', locationKey: 'loc-oct', warrantyYears: 1, valueEgp: 28900 },
      { tag: 'IT-LPT-0502', nameEn: 'HP EliteBook 840 G7', nameAr: 'HP EliteBook 840 G7', model: 'Core i5-10310U / 16GB', serial: 'HP840EG502', categoryKey: 'laptops', status: 'retired', assignedToEn: 'Decommissioned Vault', assignedToAr: 'مخزن الأجهزة المستبعدة', departmentEn: 'Administration', departmentAr: 'الشؤون الإدارية', locationKey: 'loc-alex', warrantyYears: -2, valueEgp: 19500 },
      { tag: 'IT-MON-0490', nameEn: 'LG 32UN880 Ergo 4K', nameAr: 'شاشة LG 32UN880 4K', model: '32" 4K IPS Ergonomic Stand', serial: 'LG32SV490', categoryKey: 'monitors', status: 'in_use', assignedToEn: 'Karim El-Masry', assignedToAr: 'كريم المصري', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', locationKey: 'loc-sv', warrantyYears: 2, valueEgp: 29400 },
      { tag: 'IT-NET-0144', nameEn: 'Fortinet FortiGate 100F', nameAr: 'جدار حماية Fortinet FortiGate 100F', model: 'NGFW Enterprise Appliance', serial: 'FG100FNC144', categoryKey: 'networking', status: 'in_use', assignedToEn: 'Noha Hassan', assignedToAr: 'نهى حسن', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', locationKey: 'loc-nc', warrantyYears: 3, valueEgp: 198000 },
      { tag: 'IT-SRV-0021', nameEn: 'HPE ProLiant DL380 Gen11', nameAr: 'خادم HPE ProLiant DL380 Gen11', model: 'Xeon Silver / 128GB / 8TB', serial: 'HPE380OCT021', categoryKey: 'servers', status: 'in_use', assignedToEn: 'Infrastructure Team', assignedToAr: 'فريق البنية التحتية', departmentEn: 'Operations', departmentAr: 'العمليات', locationKey: 'loc-oct', warrantyYears: 3, valueEgp: 510000 },
      { tag: 'IT-LPT-0918', nameEn: 'Lenovo ThinkPad X1 Carbon', nameAr: 'لينوفو ثينك باد X1 Carbon', model: 'Core i7 / 16GB / 1TB NVMe', serial: 'LNX1ALX918', categoryKey: 'laptops', status: 'in_use', assignedToEn: 'Tarek Mansour', assignedToAr: 'طارق منصور', departmentEn: 'Operations', departmentAr: 'العمليات', locationKey: 'loc-alex', warrantyYears: 2, valueEgp: 84000 },
      { tag: 'IT-MOB-0251', nameEn: 'iPad Pro 12.9" M2 Cellular', nameAr: 'آيباد برو 12.9 بوصة خلوي', model: '256GB / 5G Enterprise MDM', serial: 'IPADMD251', categoryKey: 'mobile', status: 'in_use', assignedToEn: 'Salma Farid', assignedToAr: 'سلمى فريد', departmentEn: 'Administration', departmentAr: 'الشؤون الإدارية', locationKey: 'loc-maadi', warrantyYears: 1, valueEgp: 54000 },
    ],
    inventory: [
      { sku: 'LAP-DL-5540', nameEn: 'Dell Latitude 5540 (i7/16GB)', nameAr: 'ديل لاتيتيود 5540 (i7/16GB)', categoryKey: 'laptops', locationKey: 'loc-sv', quantity: 14, minThreshold: 8, unitCostEgp: 54500 },
      { sku: 'LAP-LN-T14', nameEn: 'Lenovo ThinkPad T14 Gen 4', nameAr: 'لينوفو ثينك باد T14 الجيل 4', categoryKey: 'laptops', locationKey: 'loc-nc', quantity: 4, minThreshold: 6, unitCostEgp: 58900 },
      { sku: 'MON-DL-2723', nameEn: 'Dell UltraSharp 27" QHD', nameAr: 'شاشة ديل ألترا شارب 27 بوصة QHD', categoryKey: 'monitors', locationKey: 'loc-sv', quantity: 22, minThreshold: 10, unitCostEgp: 19800 },
      { sku: 'NET-CS-SFP', nameEn: 'Cisco 10G SFP+ Transceiver', nameAr: 'وحدة ألياف ضوئية Cisco 10G SFP+', categoryKey: 'networking', locationKey: 'loc-sv', quantity: 0, minThreshold: 4, unitCostEgp: 9400 },
      { sku: 'NET-AR-AP5', nameEn: 'Aruba Wi-Fi 6 Access Point', nameAr: 'نقطة وصول Aruba Wi-Fi 6', categoryKey: 'networking', locationKey: 'loc-oct', quantity: 3, minThreshold: 5, unitCostEgp: 16200 },
      { sku: 'PER-LG-MK', nameEn: 'Logitech MK850 Wireless Kit', nameAr: 'طقم لوحة مفاتيح وفأرة لاسلكي لوجيتيك', categoryKey: 'peripherals', locationKey: 'loc-maadi', quantity: 38, minThreshold: 15, unitCostEgp: 3650 },
      { sku: 'PER-JB-E2', nameEn: 'Jabra Evolve2 65 Headset', nameAr: 'سماعة Jabra Evolve2 65 الاحترافية', categoryKey: 'peripherals', locationKey: 'loc-alex', quantity: 5, minThreshold: 8, unitCostEgp: 7900 },
      { sku: 'SPR-NV-1TB', nameEn: 'Samsung 1TB NVMe M.2 SSD', nameAr: 'قرص Samsung 1TB NVMe M.2 SSD', categoryKey: 'spare_parts', locationKey: 'loc-sv', quantity: 19, minThreshold: 10, unitCostEgp: 4850 },
      { sku: 'SPR-BT-T14', nameEn: 'ThinkPad T14 OEM Battery', nameAr: 'بطارية أصلية لجهاز ThinkPad T14', categoryKey: 'spare_parts', locationKey: 'loc-maadi', quantity: 0, minThreshold: 4, unitCostEgp: 4200 },
      { sku: 'LIC-MS-E3', nameEn: 'Microsoft 365 E3 Seat', nameAr: 'رخصة Microsoft 365 E3 سنوية', categoryKey: 'licenses', locationKey: 'loc-sv', quantity: 44, minThreshold: 20, unitCostEgp: 17400 },
      { sku: 'MON-LG-34W', nameEn: 'LG 34" Curved Ultrawide', nameAr: 'شاشة LG 34 بوصة منحنية', categoryKey: 'monitors', locationKey: 'loc-nc', quantity: 2, minThreshold: 3, unitCostEgp: 26500 },
      { sku: 'LIC-AD-CC', nameEn: 'Adobe Creative Cloud Teams', nameAr: 'رخصة Adobe Creative Cloud للفرق', categoryKey: 'licenses', locationKey: 'loc-maadi', quantity: 6, minThreshold: 5, unitCostEgp: 39200 },
    ],
    tasks: [
      { titleEn: 'Verify UPS battery load test in Server Room A', titleAr: 'التحقق من اختبار حمل بطاريات UPS بغرفة الخوادم', categoryEn: 'Infrastructure', categoryAr: 'البنية التحتية', priority: 'high', dueLabelEn: 'Today, 16:00', dueLabelAr: 'اليوم، 16:00', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', status: 'in_progress', locationKey: 'loc-sv', daysAgo: 1 },
      { titleEn: 'Approve Q1 laptop replenishment quote from supplier', titleAr: 'اعتماد عرض سعر توريد أجهزة الربع الأول', categoryEn: 'Procurement', categoryAr: 'المشتريات', priority: 'medium', dueLabelEn: 'Tomorrow', dueLabelAr: 'غداً', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', status: 'todo', locationKey: 'loc-sv', daysAgo: 2 },
      { titleEn: 'Audit Alexandria VPN firewall access rules', titleAr: 'مراجعة قواعد جدار الحماية لـ VPN فرع الإسكندرية', categoryEn: 'Security', categoryAr: 'الأمن السيبراني', priority: 'high', dueLabelEn: 'In 2 days', dueLabelAr: 'خلال يومين', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', status: 'todo', locationKey: 'loc-alex', daysAgo: 3 },
      { titleEn: 'Decommission 12 retired laptops in New Cairo', titleAr: 'استبعاد ومسح بيانات 12 حاسوباً منتهي الصلاحية', categoryEn: 'Assets', categoryAr: 'الأصول', priority: 'low', dueLabelEn: 'In 4 days', dueLabelAr: 'خلال 4 أيام', assigneeEn: 'Salma Farid', assigneeAr: 'سلمى فريد', status: 'done', locationKey: 'loc-nc', daysAgo: 5 },
      { titleEn: 'Rotate TLS certificates for internal ERP portal', titleAr: 'تحديث شهادات TLS لبوابة ERP الداخلية', categoryEn: 'Security', categoryAr: 'الأمن السيبراني', priority: 'medium', dueLabelEn: 'Next week', dueLabelAr: 'الأسبوع القادم', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', status: 'done', locationKey: 'loc-maadi', daysAgo: 9 },
    ],
    requests: [
      { requestCode: 'PR-412', itemNameEn: 'Cisco 10G SFP+ Transceiver (x4)', itemNameAr: 'وحدات ألياف ضوئية Cisco 10G SFP+ (×4)', requesterEn: 'Youssef Abdelrahman', requesterAr: 'يوسف عبدالرحمن', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', quantity: 4, estimatedCostEgp: 37600, status: 'pending_approval', priority: 'critical', locationKey: 'loc-sv', daysAgo: 1 },
      { requestCode: 'PR-411', itemNameEn: 'Dell Latitude 5540 Workstations (x5)', itemNameAr: 'أجهزة Dell Latitude 5540 (×5)', requesterEn: 'Heba Nabil', requesterAr: 'هبة نبيل', departmentEn: 'Human Resources', departmentAr: 'الموارد البشرية', quantity: 5, estimatedCostEgp: 272500, status: 'pending_approval', priority: 'high', locationKey: 'loc-nc', daysAgo: 1 },
      { requestCode: 'PR-410', itemNameEn: 'Microsoft 365 E3 License Renewal (x15)', itemNameAr: 'تجديد تراخيص Microsoft 365 E3 (×15)', requesterEn: 'Mona El-Shafei', requesterAr: 'منى الشافعي', departmentEn: 'Finance', departmentAr: 'المالية', quantity: 15, estimatedCostEgp: 261000, status: 'approved', priority: 'medium', locationKey: 'loc-sv', daysAgo: 3 },
      { requestCode: 'PR-409', itemNameEn: 'Aruba Wi-Fi 6 Outdoor AP (x3)', itemNameAr: 'نقاط وصول Aruba Wi-Fi 6 خارجية (×3)', requesterEn: 'Khaled Rashad', requesterAr: 'خالد رشاد', departmentEn: 'Operations', departmentAr: 'العمليات', quantity: 3, estimatedCostEgp: 48600, status: 'ordered', priority: 'medium', locationKey: 'loc-oct', daysAgo: 6 },
    ],
    maintenance: [
      { maintenanceCode: 'MNT-308', titleEn: 'UPS & Cooling Preventive Check', titleAr: 'فحص وقائي لأنظمة UPS والتبريد', assetTag: 'IT-FAC-0041', locationKey: 'loc-oct', vendorEn: 'Delta Power Systems', vendorAr: 'دلتا لأنظمة الطاقة', scheduledDaysOffset: 1, typeEn: 'Preventive', typeAr: 'وقائية', status: 'scheduled' },
      { maintenanceCode: 'MNT-307', titleEn: 'Catalyst 9300 Firmware Patching', titleAr: 'تحديث نظام التشغيل لمبدل Catalyst 9300', assetTag: 'IT-NET-0109', locationKey: 'loc-sv', vendorEn: 'NileNet Solutions', vendorAr: 'نايل نت للحلول', scheduledDaysOffset: 0, typeEn: 'Corrective', typeAr: 'تصحيحية', status: 'in_progress' },
      { maintenanceCode: 'MNT-306', titleEn: 'Fiber Link Failover Drill', titleAr: 'اختبار التحويل التلقائي لخط الألياف الضوئية', assetTag: 'IT-NET-0082', locationKey: 'loc-nc', vendorEn: 'Telecom Egypt Enterprise', vendorAr: 'المصرية للاتصالات للأعمال', scheduledDaysOffset: 4, typeEn: 'Quarterly Drill', typeAr: 'اختبار ربع سنوي', status: 'scheduled' },
      { maintenanceCode: 'MNT-305', titleEn: 'Bi-annual Printer Calibration', titleAr: 'معايرة نصف سنوية للطابعات الحرارية', assetTag: 'IT-PRT-0124', locationKey: 'loc-alex', vendorEn: 'Cairo Office Tech', vendorAr: 'كايرو أوفيس تك', scheduledDaysOffset: -6, typeEn: 'Preventive', typeAr: 'وقائية', status: 'completed' },
    ],
    notifications: [
      { dedupKey: 'seed-ntf-1', titleEn: 'SLA breached on INC-2481', titleAr: 'تجاوز مهلة SLA للتذكرة INC-2481', detailEn: 'Core switch packet loss at Smart Village HQ is 28 min past P1 target.', detailAr: 'مشكلة فقدان الحزم في المقر الرئيسي تجاوزت الهدف الزمني بـ 28 دقيقة.', type: 'sla', isRead: false, targetSection: 'tickets', locationKey: 'loc-sv' },
      { dedupKey: 'seed-ntf-2', titleEn: 'Stock depleted: Cisco 10G SFP+', titleAr: 'نفاد المخزون: وحدة Cisco 10G SFP+', detailEn: 'On-hand balance reached 0 units (minimum threshold: 4).', detailAr: 'وصل الرصيد المتاح إلى 0 وحدة (الحد الأدنى المطلوب: 4).', type: 'inventory', isRead: false, targetSection: 'inventory', locationKey: 'loc-sv' },
      { dedupKey: 'seed-ntf-3', titleEn: 'Approval needed: PR-411', titleAr: 'موافقة مطلوبة: طلب شراء PR-411', detailEn: '5 Dell Latitude 5540 laptops requested for New Cairo onboarding.', detailAr: 'طلب 5 أجهزة محمولة لتعيينات فرع القاهرة الجديدة.', type: 'approval', isRead: false, targetSection: 'inventory', locationKey: 'loc-nc' },
      { dedupKey: 'seed-ntf-4', titleEn: 'Scheduled maintenance tomorrow', titleAr: 'صيانة مجدولة غداً', detailEn: 'Preventive cooling & UPS inspection at 6th of October Plant.', detailAr: 'فحص وقائي لأنظمة التبريد والـ UPS في مصنع السادس من أكتوبر.', type: 'maintenance', isRead: true, targetSection: 'maintenance', locationKey: 'loc-oct' },
    ],
    monthlyTrends: [
      { yearMonth: '2026-07', monthEn: 'Jul', monthAr: 'يوليو', created: 184, resolved: 176, sla: 92.8 },
      { yearMonth: '2026-08', monthEn: 'Aug', monthAr: 'أغسطس', created: 205, resolved: 194, sla: 91.5 },
      { yearMonth: '2026-09', monthEn: 'Sep', monthAr: 'سبتمبر', created: 192, resolved: 189, sla: 94.1 },
      { yearMonth: '2026-10', monthEn: 'Oct', monthAr: 'أكتوبر', created: 218, resolved: 210, sla: 94.8 },
      { yearMonth: '2026-11', monthEn: 'Nov', monthAr: 'نوفمبر', created: 196, resolved: 193, sla: 95.6 },
      { yearMonth: '2026-12', monthEn: 'Dec', monthAr: 'ديسمبر', created: 178, resolved: 171, sla: 94.4 },
    ],
    sequences: {
      ticket_inc: 2481,
      request_pr: 412,
      maint_mnt: 308,
      emp: 1290,
      asset_lpt: 918,
      asset_srv: 21,
      asset_net: 144,
      asset_mon: 490,
      asset_mob: 251,
    },
    memberships: [
      { userEmail: 'karim.elmasry@company.example', roleCode: 'tenant_admin', employeeCode: 'EMP-1042', defaultLocationKey: 'loc-sv' },
      { userEmail: 'noha.hassan@company.example', roleCode: 'it_agent', employeeCode: 'EMP-1108', defaultLocationKey: 'loc-nc' },
      { userEmail: 'youssef.a@company.example', roleCode: 'it_agent', employeeCode: 'EMP-1184', defaultLocationKey: 'loc-oct' },
    ],
  },

  // ==========================================================================
  // Workspace 2: ws-med — Alexandria Logistics Co.
  // ==========================================================================
  {
    slug: 'ws-med',
    nameEn: 'Alexandria Logistics Co.',
    nameAr: 'الإسكندرية للخدمات اللوجستية',
    sectorEn: 'Supply Chain & Maritime',
    sectorAr: 'سلاسل الإمداد والشحن',
    cityEn: 'Alexandria',
    cityAr: 'الإسكندرية',
    locations: [
      { key: 'med-port', nameEn: 'Alexandria Port Terminal', nameAr: 'محطة ميناء الإسكندرية', governorateEn: 'Alexandria', governorateAr: 'الإسكندرية', addressEn: 'Gate 27, Customs Logistics Zone', addressAr: 'بوابة 27، المنطقة اللوجستية الجمركية', managerLabelEn: 'Tarek Mansour', managerLabelAr: 'طارق منصور', staffCount: 180 },
      { key: 'med-borg', nameEn: 'Borg El Arab Depot', nameAr: 'مستودع برج العرب', governorateEn: 'Alexandria', governorateAr: 'الإسكندرية', addressEn: 'Industrial Zone 2, Logistics Plot 19', addressAr: 'المنطقة الصناعية الثانية، قطعة 19', managerLabelEn: 'Sherif Gamal', managerLabelAr: 'شريف جمال', staffCount: 115 },
      { key: 'med-damietta', nameEn: 'Damietta Freight Office', nameAr: 'مكتب شحن دمياط', governorateEn: 'Damietta', governorateAr: 'دمياط', addressEn: 'Port Authority Complex, Block C', addressAr: 'مجمع هيئة الميناء، مبنى C', managerLabelEn: 'Ayman Reda', managerLabelAr: 'أيمن رضا', staffCount: 54 },
    ],
    departments: [
      { nameEn: 'Customs Operations', nameAr: 'عمليات الجمارك', headLabelEn: 'Tarek Mansour', headLabelAr: 'طارق منصور', employeesCount: 84, annualBudgetEgp: 5400000 },
      { nameEn: 'Fleet & Yard', nameAr: 'الأسطول والساحة', headLabelEn: 'Sherif Gamal', headLabelAr: 'شريف جمال', employeesCount: 112, annualBudgetEgp: 4100000 },
      { nameEn: 'Dispatch', nameAr: 'التوزيع والشحن', headLabelEn: 'Ayman Reda', headLabelAr: 'أيمن رضا', employeesCount: 68, annualBudgetEgp: 2900000 },
    ],
    employees: [
      { code: 'ALX-201', nameEn: 'Tarek Mansour', nameAr: 'طارق منصور', roleEn: 'Port IT & Operations Lead', roleAr: 'مدير عمليات وتقنية الميناء', departmentNameEn: 'Customs Operations', departmentNameAr: 'عمليات الجمارك', locationKey: 'med-port', email: 'tarek.m@alexlogistics.example', initials: 'TM' },
      { code: 'ALX-214', nameEn: 'Sherif Gamal', nameAr: 'شريف جمال', roleEn: 'Depot Operations Supervisor', roleAr: 'مشرف عمليات المستودع', departmentNameEn: 'Fleet & Yard', departmentNameAr: 'الأسطول والساحة', locationKey: 'med-borg', email: 'sherif.g@alexlogistics.example', initials: 'SG' },
      { code: 'ALX-229', nameEn: 'Ayman Reda', nameAr: 'أيمن رضا', roleEn: 'Freight Systems Coordinator', roleAr: 'منسق أنظمة الشحن', departmentNameEn: 'Dispatch', departmentNameAr: 'التوزيع والشحن', locationKey: 'med-damietta', email: 'ayman.r@alexlogistics.example', initials: 'AR' },
    ],
    vendors: [
      { nameEn: 'Alexandria Automation Co.', nameAr: 'الإسكندرية للأتمتة', categoryEn: 'RFID & Industrial Telemetry', categoryAr: 'أنظمة RFID والاستشعار الصناعي', contactNameEn: 'Wael Fathy', contactNameAr: 'وائل فتحي', phone: '+20 3 428 7710', slaTierEn: '24/7 Gold (4h)', slaTierAr: 'ذهبي 24/7 (4 س)', expiryYears: 1, activeContracts: 2 },
      { nameEn: 'Telecom Egypt Enterprise', nameAr: 'المصرية للاتصالات للأعمال', categoryEn: 'Port Leased Fiber Circuits', categoryAr: 'خطوط الألياف المؤجرة بالميناء', contactNameEn: 'Shady Magdy', contactNameAr: 'شادي مجدي', phone: '+20 2 2577 9102', slaTierEn: 'Enterprise (2h)', slaTierAr: 'مؤسسي (2 س)', expiryYears: 2, activeContracts: 3 },
    ],
    tickets: [
      { ticketCode: 'INC-3104', titleEn: 'Customs EDI gateway timeout on Manifest Queue', titleAr: 'انتهاء مهلة بوابة EDI الجمركية لطابور البيانات', descriptionEn: 'Container clearance messages are retrying every 90 seconds on Port Terminal node 2.', descriptionAr: 'تعاني رسائل التخليص الجمركي للحاويات من إعادة المحاولة كل 90 ثانية في العقدة الثانية.', categoryEn: 'EDI & Integrations', categoryAr: 'التكامل الجمركي', status: 'in_progress', priority: 'critical', requesterEn: 'Sherif Gamal', requesterAr: 'شريف جمال', departmentEn: 'Customs Operations', departmentAr: 'عمليات الجمارك', locationKey: 'med-port', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', slaRemainingMinutes: 38, slaTargetMinutes: 60, slaTargetLabel: '1h', firstResponseMinutes: 9, resolutionHours: 1.8, daysAgo: 0 },
      { ticketCode: 'INC-3103', titleEn: 'RFID dock gate reader offline at Bay 6', titleAr: 'توقف قارئ RFID ببوابة الرصيف 6', descriptionEn: 'Truck entry tags are not scanning automatically; manual barcode fallback active.', descriptionAr: 'لا يتم مسح بطاقات دخول الشاحنات تلقائياً؛ تم تفعيل المسح اليدوي بالباركود.', categoryEn: 'Warehouse Hardware', categoryAr: 'أجهزة المستودعات', status: 'open', priority: 'high', requesterEn: 'Ayman Reda', requesterAr: 'أيمن رضا', departmentEn: 'Fleet & Yard', departmentAr: 'الأسطول والساحة', locationKey: 'med-borg', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', slaRemainingMinutes: 112, slaTargetMinutes: 240, slaTargetLabel: '4h', firstResponseMinutes: 14, resolutionHours: 2.9, daysAgo: 1 },
      { ticketCode: 'REQ-3102', titleEn: 'Provision GPS tablet for Damietta dispatcher', titleAr: 'تجهيز جهاز لوحي GPS لمنسق شحن دمياط', descriptionEn: 'Install fleet tracking app, SIM profile, and rugged vehicle cradle.', descriptionAr: 'تثبيت تطبيق تتبع الأسطول وشريحة البيانات وحامل السيارة المقاوم للصدمات.', categoryEn: 'Mobile Devices', categoryAr: 'الأجهزة المحمولة', status: 'pending', priority: 'medium', requesterEn: 'Tarek Mansour', requesterAr: 'طارق منصور', departmentEn: 'Dispatch', departmentAr: 'التوزيع والشحن', locationKey: 'med-damietta', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', slaRemainingMinutes: 420, slaTargetMinutes: 1440, slaTargetLabel: '24h', firstResponseMinutes: 20, resolutionHours: 4.0, daysAgo: 4 },
      { ticketCode: 'INC-3101', titleEn: 'Cold-storage sensor alert relay recalibrated', titleAr: 'إعادة معايرة مستشعر الحرارة لمخزن التبريد', descriptionEn: 'Replaced PoE injector on telemetry gateway and verified continuous polling.', descriptionAr: 'تم استبدال وحدة PoE لبوابة الاستشعار والتأكد من استقرار القراءات.', categoryEn: 'IoT & Telemetry', categoryAr: 'إنترنت الأشياء', status: 'resolved', priority: 'high', requesterEn: 'Sherif Gamal', requesterAr: 'شريف جمال', departmentEn: 'Cold Chain', departmentAr: 'سلسلة التبريد', locationKey: 'med-borg', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', slaRemainingMinutes: 190, slaTargetMinutes: 240, slaTargetLabel: '4h', firstResponseMinutes: 12, resolutionHours: 2.4, daysAgo: 11 },
      { ticketCode: 'REQ-3100', titleEn: 'Expand WMS concurrent license pool by 20 seats', titleAr: 'توسيع تراخيص نظام إدارة المستودعات بمقدار 20 مقعداً', descriptionEn: 'Seasonal import surge requires additional shift operator licenses.', descriptionAr: 'يتطلب موسم الاستيراد تراخيص إضافية لمشغلي الورديات.', categoryEn: 'Software License', categoryAr: 'تراخيص البرامج', status: 'closed', priority: 'low', requesterEn: 'Tarek Mansour', requesterAr: 'طارق منصور', departmentEn: 'Customs Operations', departmentAr: 'عمليات الجمارك', locationKey: 'med-port', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', slaRemainingMinutes: 980, slaTargetMinutes: 2880, slaTargetLabel: '48h', firstResponseMinutes: 18, resolutionHours: 5.5, daysAgo: 22 },
    ],
    assets: [
      { tag: 'ALX-MOB-0412', nameEn: 'Zebra MC9300 Warehouse Handheld', nameAr: 'جهاز جرد لاسلكي Zebra MC9300', model: 'Ultra-Rugged Android / Long-Range', serial: 'ZB9300ALX412', categoryKey: 'mobile', status: 'in_use', assignedToEn: 'Sherif Gamal', assignedToAr: 'شريف جمال', departmentEn: 'Fleet & Yard', departmentAr: 'الأسطول والساحة', locationKey: 'med-borg', warrantyYears: 2, valueEgp: 72000 },
      { tag: 'ALX-SRV-0008', nameEn: 'Dell PowerEdge R650xs', nameAr: 'خادم Dell PowerEdge R650xs', model: 'Dual Xeon / 128GB / RAID-10', serial: 'PE650ALX008', categoryKey: 'servers', status: 'in_use', assignedToEn: 'Port Systems Team', assignedToAr: 'فريق أنظمة الميناء', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', locationKey: 'med-port', warrantyYears: 3, valueEgp: 485000 },
      { tag: 'ALX-NET-0039', nameEn: 'Cisco Industrial IE-3300 Switch', nameAr: 'مبدل شبكة صناعي Cisco IE-3300', model: 'DIN-Rail 10-Port PoE+', serial: 'CS3300ALX039', categoryKey: 'networking', status: 'maintenance', assignedToEn: 'Youssef Abdelrahman', assignedToAr: 'يوسف عبدالرحمن', departmentEn: 'Information Technology', departmentAr: 'تقنية المعلومات', locationKey: 'med-borg', warrantyYears: 2, valueEgp: 134000 },
      { tag: 'ALX-LPT-0194', nameEn: 'Dell Latitude 5440 Rugged', nameAr: 'ديل لاتيتيود 5440 للعمليات الميدانية', model: 'Core i7 / 16GB / LTE', serial: 'DL5440ALX194', categoryKey: 'laptops', status: 'in_use', assignedToEn: 'Tarek Mansour', assignedToAr: 'طارق منصور', departmentEn: 'Customs Operations', departmentAr: 'عمليات الجمارك', locationKey: 'med-port', warrantyYears: 2, valueEgp: 79000 },
      { tag: 'ALX-MON-0102', nameEn: 'HP Z27k G3 4K Display', nameAr: 'شاشة HP Z27k G3 4K', model: '27" 4K USB-C Dispatch', serial: 'HPZ27DM102', categoryKey: 'monitors', status: 'available', assignedToEn: 'Damietta IT Pool', assignedToAr: 'مخزن تقنية دمياط', departmentEn: 'Dispatch', departmentAr: 'التوزيع والشحن', locationKey: 'med-damietta', warrantyYears: 2, valueEgp: 22500 },
    ],
    inventory: [
      { sku: 'ALX-ZEB-BAT', nameEn: 'Zebra MC9300 Spare Battery Pack', nameAr: 'بطارية احتياطية لجهاز Zebra MC9300', categoryKey: 'spare_parts', locationKey: 'med-borg', quantity: 12, minThreshold: 6, unitCostEgp: 5400 },
      { sku: 'ALX-NET-POE', nameEn: 'Industrial PoE+ Injector 60W', nameAr: 'محقن طاقة صناعي PoE+ 60W', categoryKey: 'networking', locationKey: 'med-port', quantity: 2, minThreshold: 4, unitCostEgp: 4100 },
      { sku: 'ALX-PER-SCN', nameEn: 'Honeywell Voyager Barcode Gun', nameAr: 'ماسح باركود Honeywell Voyager', categoryKey: 'peripherals', locationKey: 'med-port', quantity: 0, minThreshold: 3, unitCostEgp: 6800 },
      { sku: 'ALX-LAP-5440', nameEn: 'Dell Latitude 5440 Field Unit', nameAr: 'حاسوب محمول Dell Latitude 5440', categoryKey: 'laptops', locationKey: 'med-damietta', quantity: 5, minThreshold: 3, unitCostEgp: 62000 },
      { sku: 'ALX-LIC-WMS', nameEn: 'WMS Operator Seat License', nameAr: 'رخصة مشغل نظام المستودعات WMS', categoryKey: 'licenses', locationKey: 'med-port', quantity: 18, minThreshold: 10, unitCostEgp: 12500 },
    ],
    tasks: [
      { titleEn: 'Test customs EDI failover to secondary ISP circuit', titleAr: 'اختبار التحويل الاحتياطي لبوابة EDI الجمركية', categoryEn: 'Networking', categoryAr: 'الشبكات', priority: 'high', dueLabelEn: 'Today, 17:30', dueLabelAr: 'اليوم، 17:30', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', status: 'in_progress', locationKey: 'med-port', daysAgo: 0 },
      { titleEn: 'Calibrate yard RFID antennas at Borg El Arab', titleAr: 'معايرة هوائيات RFID بساحة برج العرب', categoryEn: 'Hardware', categoryAr: 'الأجهزة', priority: 'medium', dueLabelEn: 'Tomorrow', dueLabelAr: 'غداً', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', status: 'todo', locationKey: 'med-borg', daysAgo: 1 },
      { titleEn: 'Verify Damietta branch nightly NAS backup', titleAr: 'مراجعة النسخ الاحتياطي الليلي لفرع دمياط', categoryEn: 'Infrastructure', categoryAr: 'البنية التحتية', priority: 'low', dueLabelEn: 'In 3 days', dueLabelAr: 'خلال 3 أيام', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', status: 'done', locationKey: 'med-damietta', daysAgo: 3 },
    ],
    requests: [
      { requestCode: 'PR-608', itemNameEn: 'Honeywell Voyager Barcode Scanners (x6)', itemNameAr: 'ماسحات باركود Honeywell Voyager (×6)', requesterEn: 'Sherif Gamal', requesterAr: 'شريف جمال', departmentEn: 'Fleet & Yard', departmentAr: 'الأسطول والساحة', quantity: 6, estimatedCostEgp: 40800, status: 'pending_approval', priority: 'high', locationKey: 'med-port', daysAgo: 1 },
      { requestCode: 'PR-607', itemNameEn: 'Industrial PoE+ Injectors 60W (x8)', itemNameAr: 'محقنات طاقة صناعية PoE+ 60W (×8)', requesterEn: 'Ayman Reda', requesterAr: 'أيمن رضا', departmentEn: 'Cold Chain', departmentAr: 'سلسلة التبريد', quantity: 8, estimatedCostEgp: 32800, status: 'approved', priority: 'medium', locationKey: 'med-borg', daysAgo: 3 },
    ],
    maintenance: [
      { maintenanceCode: 'MNT-512', titleEn: 'RFID Gate Controller Firmware Upgrade', titleAr: 'تحديث وحدة تحكم بوابات RFID', assetTag: 'ALX-NET-0039', locationKey: 'med-borg', vendorEn: 'Alexandria Automation Co.', vendorAr: 'الإسكندرية للأتمتة', scheduledDaysOffset: 2, typeEn: 'Corrective', typeAr: 'تصحيحية', status: 'in_progress' },
      { maintenanceCode: 'MNT-511', titleEn: 'Port Fiber Redundancy Audit', titleAr: 'فحص خطوط الألياف الاحتياطية بالميناء', assetTag: 'ALX-SRV-0008', locationKey: 'med-port', vendorEn: 'Telecom Egypt Enterprise', vendorAr: 'المصرية للاتصالات للأعمال', scheduledDaysOffset: 5, typeEn: 'Preventive', typeAr: 'وقائية', status: 'scheduled' },
    ],
    notifications: [
      { dedupKey: 'seed-med-ntf-1', titleEn: 'P1 active: EDI gateway INC-3104', titleAr: 'بلاغ حرج: بوابة EDI الجمركية INC-3104', detailEn: '38 minutes remaining in P1 SLA window at Alexandria Port Terminal.', detailAr: 'متبقي 38 دقيقة ضمن مهلة SLA في محطة ميناء الإسكندرية.', type: 'sla', isRead: false, targetSection: 'tickets', locationKey: 'med-port' },
      { dedupKey: 'seed-med-ntf-2', titleEn: 'Out of stock: Honeywell Barcode Gun', titleAr: 'نفاد المخزون: ماسح باركود Honeywell', detailEn: '0 units available at Alexandria Port Terminal depot.', detailAr: 'الرصيد المتاح 0 وحدة في مخزن ميناء الإسكندرية.', type: 'inventory', isRead: false, targetSection: 'inventory', locationKey: 'med-port' },
    ],
    monthlyTrends: [
      { yearMonth: '2026-07', monthEn: 'Jul', monthAr: 'يوليو', created: 94, resolved: 91, sla: 94.2 },
      { yearMonth: '2026-08', monthEn: 'Aug', monthAr: 'أغسطس', created: 108, resolved: 102, sla: 93.1 },
      { yearMonth: '2026-09', monthEn: 'Sep', monthAr: 'سبتمبر', created: 102, resolved: 100, sla: 96.0 },
      { yearMonth: '2026-10', monthEn: 'Oct', monthAr: 'أكتوبر', created: 116, resolved: 113, sla: 95.4 },
      { yearMonth: '2026-11', monthEn: 'Nov', monthAr: 'نوفمبر', created: 99, resolved: 97, sla: 96.8 },
      { yearMonth: '2026-12', monthEn: 'Dec', monthAr: 'ديسمبر', created: 88, resolved: 85, sla: 95.9 },
    ],
    sequences: {
      ticket_inc: 3104,
      request_pr: 608,
      maint_mnt: 512,
      emp: 229,
      asset_lpt: 194,
      asset_srv: 8,
      asset_net: 39,
      asset_mon: 102,
      asset_mob: 412,
    },
    memberships: [
      { userEmail: 'karim.elmasry@company.example', roleCode: 'it_manager', defaultLocationKey: 'med-port' },
      { userEmail: 'youssef.a@company.example', roleCode: 'it_agent', defaultLocationKey: 'med-borg' },
    ],
  },

  // ==========================================================================
  // Workspace 3: ws-msp — Pyramids Managed IT
  // ==========================================================================
  {
    slug: 'ws-msp',
    nameEn: 'Pyramids Managed IT',
    nameAr: 'بيراميدز لخدمات التقنية',
    sectorEn: 'Managed Service Provider',
    sectorAr: 'مزود خدمات تقنية مدارة',
    cityEn: 'New Cairo',
    cityAr: 'القاهرة الجديدة',
    locations: [
      { key: 'msp-nc', nameEn: 'New Cairo NOC', nameAr: 'مركز عمليات الشبكة - القاهرة الجديدة', governorateEn: 'Cairo', governorateAr: 'القاهرة', addressEn: 'CFC Business Park, Tower 4', addressAr: 'كايرو فيستيفال للأعمال، برج 4', managerLabelEn: 'Noha Hassan', managerLabelAr: 'نهى حسن', staffCount: 72 },
      { key: 'msp-heliopolis', nameEn: 'Heliopolis Service Desk', nameAr: 'مكتب خدمة مصر الجديدة', governorateEn: 'Cairo', governorateAr: 'القاهرة', addressEn: 'El-Thawra St, Building 108', addressAr: 'شارع الثورة، مبنى 108', managerLabelEn: 'Youssef Abdelrahman', managerLabelAr: 'يوسف عبدالرحمن', staffCount: 46 },
    ],
    departments: [
      { nameEn: 'Managed Cloud', nameAr: 'السحابة المدارة', headLabelEn: 'Noha Hassan', headLabelAr: 'نهى حسن', employeesCount: 42, annualBudgetEgp: 9200000 },
      { nameEn: 'Cybersecurity', nameAr: 'الأمن السيبراني', headLabelEn: 'Youssef Abdelrahman', headLabelAr: 'يوسف عبدالرحمن', employeesCount: 28, annualBudgetEgp: 7600000 },
      { nameEn: 'Service Delivery', nameAr: 'تسليم الخدمات', headLabelEn: 'Salma Farid', headLabelAr: 'سلمى فريد', employeesCount: 18, annualBudgetEgp: 4800000 },
    ],
    employees: [
      { code: 'MSP-101', nameEn: 'Noha Hassan', nameAr: 'نهى حسن', roleEn: 'NOC & Cloud Operations Lead', roleAr: 'قائدة عمليات الشبكة والسحابة', departmentNameEn: 'Managed Cloud', departmentNameAr: 'السحابة المدارة', locationKey: 'msp-nc', email: 'noha.h@pyramidsit.example', avatarKey: AVATAR_ENG_FEMALE, initials: 'NH' },
      { code: 'MSP-109', nameEn: 'Youssef Abdelrahman', nameAr: 'يوسف عبدالرحمن', roleEn: 'SOC & SD-WAN Specialist', roleAr: 'أخصائي الأمن السيبراني و SD-WAN', departmentNameEn: 'Cybersecurity', departmentNameAr: 'الأمن السيبراني', locationKey: 'msp-heliopolis', email: 'youssef.a@pyramidsit.example', avatarKey: AVATAR_ENG_MALE, initials: 'YA' },
    ],
    vendors: [
      { nameEn: 'NileNet Solutions', nameAr: 'نايل نت للحلول', categoryEn: 'Cisco & SIEM Distribution', categoryAr: 'توزيع حلول Cisco و SIEM', contactNameEn: 'Omar El-Khatib', contactNameAr: 'عمر الخطيب', phone: '+20 2 3535 4810', slaTierEn: '24/7 Gold (4h)', slaTierAr: 'ذهبي 24/7 (4 س)', expiryYears: 1, activeContracts: 4 },
    ],
    tickets: [
      { ticketCode: 'INC-4210', titleEn: 'Client tenant Exchange Online mailflow latency', titleAr: 'بطء تدفق البريد في Exchange Online لعميل القطاع الطبي', descriptionEn: 'Outbound connector throttling observed for MedCare Egypt tenant; ticket escalated with Microsoft premier.', descriptionAr: 'تم رصد تباطؤ في موصل البريد الصادر لعميل MedCare؛ جارٍ المتابعة مع دعم مايكروسوفت.', categoryEn: 'Cloud & M365', categoryAr: 'الحوسبة السحابية و M365', status: 'open', priority: 'high', requesterEn: 'MedCare IT Desk', requesterAr: 'دعم MedCare', departmentEn: 'Managed Cloud', departmentAr: 'السحابة المدارة', locationKey: 'msp-nc', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', slaRemainingMinutes: 65, slaTargetMinutes: 240, slaTargetLabel: '4h', firstResponseMinutes: 7, resolutionHours: 2.0, daysAgo: 0 },
      { ticketCode: 'INC-4209', titleEn: 'EDR quarantine alert on retail POS workstation', titleAr: 'تنبيه عزل EDR على نقطة بيع لعميل التجزئة', descriptionEn: 'Unsigned macro script blocked automatically by CrowdStrike; endpoint isolated for forensic triage.', descriptionAr: 'تم حظر سكربت غير موثق تلقائياً عبر نظام الحماية وعزل الجهاز للفحص.', categoryEn: 'SOC & Security', categoryAr: 'مركز العمليات الأمنية', status: 'in_progress', priority: 'critical', requesterEn: 'SOC Automation', requesterAr: 'أتمتة العمليات الأمنية', departmentEn: 'Cybersecurity', departmentAr: 'الأمن السيبراني', locationKey: 'msp-nc', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', slaRemainingMinutes: 25, slaTargetMinutes: 60, slaTargetLabel: '1h', firstResponseMinutes: 5, resolutionHours: 1.4, daysAgo: 0 },
      { ticketCode: 'REQ-4208', titleEn: 'Deploy 10 pre-imaged laptops for client branch rollout', titleAr: 'تجهيز 10 حواسيب محمولة لافتتاح فرع عميل جديد', descriptionEn: 'Apply Autopilot profile, BitLocker escrow, and VPN client before dispatch.', descriptionAr: 'تطبيق ملف Autopilot وتشفير BitLocker وتثبيت VPN قبل التسليم.', categoryEn: 'Managed Endpoints', categoryAr: 'إدارة الأجهزة الطرفية', status: 'pending', priority: 'medium', requesterEn: 'Salma Farid', requesterAr: 'سلمى فريد', departmentEn: 'Service Delivery', departmentAr: 'تسليم الخدمات', locationKey: 'msp-heliopolis', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', slaRemainingMinutes: 360, slaTargetMinutes: 480, slaTargetLabel: '8h', firstResponseMinutes: 13, resolutionHours: 3.5, daysAgo: 3 },
      { ticketCode: 'INC-4207', titleEn: 'SD-WAN failover verified for Nile Pharma HQ', titleAr: 'التحقق من التحويل التلقائي SD-WAN لعميل نايل فارما', descriptionEn: 'Completed scheduled failover validation with zero VoIP call drops.', descriptionAr: 'اكتمل اختبار التحويل المجدول دون أي انقطاع في مكالمات VoIP.', categoryEn: 'Networking', categoryAr: 'الشبكات', status: 'resolved', priority: 'medium', requesterEn: 'Nile Pharma Ops', requesterAr: 'عمليات نايل فارما', departmentEn: 'Managed Cloud', departmentAr: 'السحابة المدارة', locationKey: 'msp-heliopolis', assigneeEn: 'Youssef Abdelrahman', assigneeAr: 'يوسف عبدالرحمن', slaRemainingMinutes: 280, slaTargetMinutes: 480, slaTargetLabel: '8h', firstResponseMinutes: 10, resolutionHours: 2.3, daysAgo: 9 },
    ],
    assets: [
      { tag: 'MSP-SRV-0011', nameEn: 'NOC Monitoring Cluster Node 01', nameAr: 'خادم مراقبة مركز العمليات 01', model: 'HPE DL360 Gen11 / 192GB', serial: 'NOC360EG011', categoryKey: 'servers', status: 'in_use', assignedToEn: 'NOC Operations', assignedToAr: 'عمليات مركز الشبكة', departmentEn: 'Managed Cloud', departmentAr: 'السحابة المدارة', locationKey: 'msp-nc', warrantyYears: 3, valueEgp: 560000 },
      { tag: 'MSP-LPT-0204', nameEn: 'ThinkPad P14s Gen 4 Workstation', nameAr: 'محطة عمل ThinkPad P14s Gen 4', model: 'Core i7 / 32GB / 1TB', serial: 'TPP14NC204', categoryKey: 'laptops', status: 'in_use', assignedToEn: 'Noha Hassan', assignedToAr: 'نهى حسن', departmentEn: 'Cybersecurity', departmentAr: 'الأمن السيبراني', locationKey: 'msp-nc', warrantyYears: 2, valueEgp: 74500 },
      { tag: 'MSP-NET-0077', nameEn: 'Cisco Meraki MX85 Security Appliance', nameAr: 'جهاز أمني Cisco Meraki MX85', model: 'SD-WAN Dual-WAN Lab Unit', serial: 'MX85HEL077', categoryKey: 'networking', status: 'available', assignedToEn: 'Staging Bench', assignedToAr: 'معمل التجهيز', departmentEn: 'Service Delivery', departmentAr: 'تسليم الخدمات', locationKey: 'msp-heliopolis', warrantyYears: 2, valueEgp: 142000 },
      { tag: 'MSP-MON-0092', nameEn: 'Samsung 49" NOC Wall Display', nameAr: 'شاشة مراقبة NOC 49 بوصة', model: 'DQHD Dual-QHD Curved', serial: 'SAM49NC092', categoryKey: 'monitors', status: 'in_use', assignedToEn: 'NOC Operations', assignedToAr: 'عمليات مركز الشبكة', departmentEn: 'Managed Cloud', departmentAr: 'السحابة المدارة', locationKey: 'msp-nc', warrantyYears: 2, valueEgp: 58000 },
    ],
    inventory: [
      { sku: 'MSP-LIC-EDR', nameEn: 'Endpoint EDR Managed Seat', nameAr: 'رخصة حماية EDR للأجهزة الطرفية', categoryKey: 'licenses', locationKey: 'msp-nc', quantity: 85, minThreshold: 25, unitCostEgp: 3200 },
      { sku: 'MSP-NET-MX68', nameEn: 'Cisco Meraki MX68 Loaner Unit', nameAr: 'جهاز بديل Cisco Meraki MX68', categoryKey: 'networking', locationKey: 'msp-heliopolis', quantity: 2, minThreshold: 3, unitCostEgp: 48000 },
      { sku: 'MSP-LAP-LON', nameEn: 'Dell Latitude 5540 Client Loaner', nameAr: 'جهاز بديل مؤقت للعملاء Latitude 5540', categoryKey: 'laptops', locationKey: 'msp-heliopolis', quantity: 9, minThreshold: 4, unitCostEgp: 54500 },
    ],
    tasks: [
      { titleEn: 'Publish monthly SLA executive scorecard for 14 clients', titleAr: 'إصدار تقرير SLA التنفيذي الشهري لـ 14 عميلاً', categoryEn: 'Service Delivery', categoryAr: 'تسليم الخدمات', priority: 'high', dueLabelEn: 'Today, 18:00', dueLabelAr: 'اليوم، 18:00', assigneeEn: 'Karim El-Masry', assigneeAr: 'كريم المصري', status: 'in_progress', locationKey: 'msp-nc', daysAgo: 0 },
      { titleEn: 'Complete Autopilot baseline image for Q1 client rollouts', titleAr: 'إعداد صورة Autopilot القياسية لتجهيزات الربع الأول', categoryEn: 'Managed Endpoints', categoryAr: 'إدارة الأجهزة الطرفية', priority: 'medium', dueLabelEn: 'In 2 days', dueLabelAr: 'خلال يومين', assigneeEn: 'Noha Hassan', assigneeAr: 'نهى حسن', status: 'todo', locationKey: 'msp-heliopolis', daysAgo: 2 },
    ],
    requests: [
      { requestCode: 'PR-805', itemNameEn: 'Cisco Meraki MX68 Replacement Units (x4)', itemNameAr: 'أجهزة Cisco Meraki MX68 بديلة (×4)', requesterEn: 'Youssef Abdelrahman', requesterAr: 'يوسف عبدالرحمن', departmentEn: 'Service Delivery', departmentAr: 'تسليم الخدمات', quantity: 4, estimatedCostEgp: 192000, status: 'pending_approval', priority: 'high', locationKey: 'msp-heliopolis', daysAgo: 1 },
    ],
    maintenance: [
      { maintenanceCode: 'MNT-704', titleEn: 'NOC SIEM Log Storage Expansion', titleAr: 'توسعة سعة تخزين سجلات SIEM بمركز العمليات', assetTag: 'MSP-SRV-0011', locationKey: 'msp-nc', vendorEn: 'NileNet Solutions', vendorAr: 'نايل نت للحلول', scheduledDaysOffset: 3, typeEn: 'Preventive', typeAr: 'وقائية', status: 'scheduled' },
    ],
    notifications: [
      { dedupKey: 'seed-msp-ntf-1', titleEn: 'SOC P1 alert: INC-4209', titleAr: 'تنبيه أمني حرج: INC-4209', detailEn: '25 minutes remaining in P1 containment window.', detailAr: 'متبقي 25 دقيقة في نافذة الاحتواء الأمني.', type: 'sla', isRead: false, targetSection: 'tickets', locationKey: 'msp-nc' },
      { dedupKey: 'seed-msp-ntf-2', titleEn: 'Approval needed: PR-805', titleAr: 'موافقة مطلوبة: PR-805', detailEn: '4 Meraki MX68 loaner units requested for Heliopolis staging bench.', detailAr: 'طلب 4 أجهزة Meraki MX68 لمعمل التجهيز بمصر الجديدة.', type: 'approval', isRead: false, targetSection: 'inventory', locationKey: 'msp-heliopolis' },
    ],
    monthlyTrends: [
      { yearMonth: '2026-07', monthEn: 'Jul', monthAr: 'يوليو', created: 260, resolved: 254, sla: 96.4 },
      { yearMonth: '2026-08', monthEn: 'Aug', monthAr: 'أغسطس', created: 274, resolved: 268, sla: 96.9 },
      { yearMonth: '2026-09', monthEn: 'Sep', monthAr: 'سبتمبر', created: 289, resolved: 285, sla: 97.2 },
      { yearMonth: '2026-10', monthEn: 'Oct', monthAr: 'أكتوبر', created: 312, resolved: 304, sla: 96.8 },
      { yearMonth: '2026-11', monthEn: 'Nov', monthAr: 'نوفمبر', created: 298, resolved: 293, sla: 97.5 },
      { yearMonth: '2026-12', monthEn: 'Dec', monthAr: 'ديسمبر', created: 284, resolved: 279, sla: 97.1 },
    ],
    sequences: {
      ticket_inc: 4210,
      request_pr: 805,
      maint_mnt: 704,
      emp: 109,
      asset_lpt: 204,
      asset_srv: 11,
      asset_net: 77,
      asset_mon: 92,
      asset_mob: 1,
    },
    memberships: [
      { userEmail: 'karim.elmasry@company.example', roleCode: 'it_manager', defaultLocationKey: 'msp-nc' },
      { userEmail: 'noha.hassan@company.example', roleCode: 'tenant_admin', employeeCode: 'MSP-101', defaultLocationKey: 'msp-nc' },
      { userEmail: 'youssef.a@company.example', roleCode: 'it_agent', employeeCode: 'MSP-109', defaultLocationKey: 'msp-heliopolis' },
    ],
  },
];

export async function seedDemo(
  prisma: PrismaClient,
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ tenantSlugs: string[] }> {
  assertDemoSeedAllowed(env);
  const demoPassword = resolveDemoUserPassword(env);

  await seedProduction(prisma);

  const passwordHash = await argon2.hash(demoPassword, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  // 1. Upsert canonical permissions map
  const allPerms = await prisma.permission.findMany();
  const permByCode = new Map(allPerms.map((p) => [p.code, p.id]));

  // 2. Upsert demo users (never platform admins in demo seed)
  const userByEmail = new Map<string, string>();
  for (const u of DEMO_USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        fullNameEn: u.fullNameEn,
        fullNameAr: u.fullNameAr,
        initials: u.initials,
        avatarKey: u.avatarKey,
      },
      create: {
        email: u.email,
        passwordHash,
        fullNameEn: u.fullNameEn,
        fullNameAr: u.fullNameAr,
        initials: u.initials,
        avatarKey: u.avatarKey,
        isPlatformAdmin: false,
        mustChangePassword: false,
        isActive: true,
      },
    });
    userByEmail.set(u.email, user.id);

    await prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        language: 'en',
        theme: 'dark',
      },
    });
  }

  // 3. Seed each demo workspace strictly inside its own RLS-isolated transaction
  const seededSlugs: string[] = [];

  for (const spec of DEMO_TENANTS) {
    const tenant = await prisma.tenant.upsert({
      where: { slug: spec.slug },
      update: {
        nameEn: spec.nameEn,
        nameAr: spec.nameAr,
        sectorEn: spec.sectorEn,
        sectorAr: spec.sectorAr,
        cityEn: spec.cityEn,
        cityAr: spec.cityAr,
      },
      create: {
        slug: spec.slug,
        nameEn: spec.nameEn,
        nameAr: spec.nameAr,
        sectorEn: spec.sectorEn,
        sectorAr: spec.sectorAr,
        cityEn: spec.cityEn,
        cityAr: spec.cityAr,
        timezone: 'Africa/Cairo',
        defaultCurrency: 'EGP',
        status: 'active',
      },
    });

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenant.id}, true)`;

      // Skip operational re-seeding if this workspace already has locations (idempotent)
      const existingLocCount = await tx.location.count();
      if (existingLocCount > 0) {
        return;
      }

      // Roles + RolePermissions
      const roleByCode = new Map<string, string>();
      for (const tpl of SYSTEM_ROLE_TEMPLATES) {
        const role = await tx.role.create({
          data: {
            tenantId: tenant.id,
            code: tpl.code,
            nameEn: tpl.nameEn,
            nameAr: tpl.nameAr,
            isSystem: true,
          },
        });
        roleByCode.set(tpl.code, role.id);

        const rpData = tpl.permissions
          .map((code) => permByCode.get(code))
          .filter((pid): pid is string => Boolean(pid))
          .map((permissionId) => ({
            tenantId: tenant.id,
            roleId: role.id,
            permissionId,
          }));

        if (rpData.length > 0) {
          await tx.rolePermission.createMany({ data: rpData });
        }
      }

      // Default SLA Calendar (24x7 start, Africa/Cairo, Egypt Sun–Thu ready) & Policies
      const calendar = await tx.slaCalendar.create({
        data: {
          tenantId: tenant.id,
          name: 'Default Cairo Calendar',
          mode: 'all_hours',
          timezone: 'Africa/Cairo',
          workingDays: [0, 1, 2, 3, 4],
          workStartTime: '09:00',
          workEndTime: '17:00',
          isDefault: true,
        },
      });

      for (const pol of DEFAULT_SLA_POLICIES) {
        await tx.slaPolicy.create({
          data: {
            tenantId: tenant.id,
            calendarId: calendar.id,
            priority: pol.priority,
            firstResponseTargetMin: pol.firstResponseTargetMin,
            resolutionTargetMin: pol.resolutionTargetMin,
            targetLabel: pol.targetLabel,
            pauseOnPending: pol.pauseOnPending,
          },
        });
      }

      // Locations
      const locByKey = new Map<string, string>();
      for (const loc of spec.locations) {
        const created = await tx.location.create({
          data: {
            tenantId: tenant.id,
            externalKey: loc.key,
            nameEn: loc.nameEn,
            nameAr: loc.nameAr,
            governorateEn: loc.governorateEn,
            governorateAr: loc.governorateAr,
            addressEn: loc.addressEn,
            addressAr: loc.addressAr,
            managerLabelEn: loc.managerLabelEn,
            managerLabelAr: loc.managerLabelAr,
            staffCount: loc.staffCount,
          },
        });
        locByKey.set(loc.key, created.id);
      }

      // Departments
      const deptByNameEn = new Map<string, string>();
      for (const dep of spec.departments) {
        const created = await tx.department.create({
          data: {
            tenantId: tenant.id,
            nameEn: dep.nameEn,
            nameAr: dep.nameAr,
            headLabelEn: dep.headLabelEn,
            headLabelAr: dep.headLabelAr,
            employeesCount: dep.employeesCount,
            annualBudgetEgp: BigInt(dep.annualBudgetEgp),
            currencyCode: 'EGP',
          },
        });
        deptByNameEn.set(dep.nameEn, created.id);
      }

      // Employees
      const empByNameEn = new Map<string, string>();
      const empByCode = new Map<string, string>();
      for (const emp of spec.employees) {
        const created = await tx.employee.create({
          data: {
            tenantId: tenant.id,
            code: emp.code,
            nameEn: emp.nameEn,
            nameAr: emp.nameAr,
            roleEn: emp.roleEn,
            roleAr: emp.roleAr,
            departmentId: deptByNameEn.get(emp.departmentNameEn) ?? null,
            departmentLabelEn: emp.departmentNameEn,
            departmentLabelAr: emp.departmentNameAr,
            locationId: locByKey.get(emp.locationKey)!,
            email: emp.email,
            avatarKey: emp.avatarKey ?? null,
            initials: emp.initials,
          },
        });
        empByNameEn.set(emp.nameEn, created.id);
        empByCode.set(emp.code, created.id);
      }

      // Backfill managerEmployeeId / headEmployeeId where an employee matches
      for (const loc of spec.locations) {
        const mgrId = empByNameEn.get(loc.managerLabelEn);
        if (mgrId) {
          await tx.location.update({
            where: { id: locByKey.get(loc.key)! },
            data: { managerEmployeeId: mgrId },
          });
        }
      }
      for (const dep of spec.departments) {
        const headId = empByNameEn.get(dep.headLabelEn);
        if (headId) {
          await tx.department.update({
            where: { id: deptByNameEn.get(dep.nameEn)! },
            data: { headEmployeeId: headId },
          });
        }
      }

      // Vendors
      const vendorByNameEn = new Map<string, string>();
      for (const v of spec.vendors) {
        const created = await tx.vendor.create({
          data: {
            tenantId: tenant.id,
            nameEn: v.nameEn,
            nameAr: v.nameAr,
            categoryEn: v.categoryEn,
            categoryAr: v.categoryAr,
            contactNameEn: v.contactNameEn,
            contactNameAr: v.contactNameAr,
            phone: v.phone,
            slaTierEn: v.slaTierEn,
            slaTierAr: v.slaTierAr,
            contractExpiry: yearsFromNow(v.expiryYears),
            activeContracts: v.activeContracts,
          },
        });
        vendorByNameEn.set(v.nameEn, created.id);
      }

      // Tickets
      const now = new Date();
      for (const tk of spec.tickets) {
        const createdAt = daysFromNow(-tk.daysAgo);
        const isResolvedOrClosed = tk.status === 'resolved' || tk.status === 'closed';
        const isPending = tk.status === 'pending';
        const slaDueAt = addMinutes(now, tk.slaRemainingMinutes);

        await tx.ticket.create({
          data: {
            tenantId: tenant.id,
            ticketCode: tk.ticketCode,
            titleEn: tk.titleEn,
            titleAr: tk.titleAr,
            descriptionEn: tk.descriptionEn,
            descriptionAr: tk.descriptionAr,
            categoryEn: tk.categoryEn,
            categoryAr: tk.categoryAr,
            status: tk.status,
            priority: tk.priority,
            requesterEmployeeId: empByNameEn.get(tk.requesterEn) ?? null,
            requesterLabelEn: tk.requesterEn,
            requesterLabelAr: tk.requesterAr,
            departmentId: deptByNameEn.get(tk.departmentEn) ?? null,
            departmentLabelEn: tk.departmentEn,
            departmentLabelAr: tk.departmentAr,
            locationId: locByKey.get(tk.locationKey)!,
            assigneeEmployeeId: empByNameEn.get(tk.assigneeEn) ?? null,
            assigneeLabelEn: tk.assigneeEn,
            assigneeLabelAr: tk.assigneeAr,
            slaTargetMinutes: tk.slaTargetMinutes,
            slaTargetLabel: tk.slaTargetLabel,
            slaDueAt,
            slaPausedAt: isPending ? now : null,
            slaPausedMinutes: 0,
            slaBreached: tk.slaRemainingMinutes < 0,
            slaRemainingFinalMin: isResolvedOrClosed ? tk.slaRemainingMinutes : null,
            firstResponseMinutes: tk.firstResponseMinutes,
            resolutionHours: tk.resolutionHours,
            resolvedAt: isResolvedOrClosed ? now : null,
            closedAt: tk.status === 'closed' ? now : null,
            createdAt,
          },
        });
      }

      // Assets
      const assetByTag = new Map<string, string>();
      for (const ast of spec.assets) {
        const created = await tx.asset.create({
          data: {
            tenantId: tenant.id,
            tag: ast.tag,
            nameEn: ast.nameEn,
            nameAr: ast.nameAr,
            model: ast.model,
            serial: ast.serial,
            categoryKey: ast.categoryKey,
            status: ast.status,
            assignedEmployeeId: empByNameEn.get(ast.assignedToEn) ?? null,
            assignedToLabelEn: ast.assignedToEn,
            assignedToLabelAr: ast.assignedToAr,
            departmentId: deptByNameEn.get(ast.departmentEn) ?? null,
            departmentLabelEn: ast.departmentEn,
            departmentLabelAr: ast.departmentAr,
            locationId: locByKey.get(ast.locationKey)!,
            warrantyUntil: yearsFromNow(ast.warrantyYears),
            valueEgp: BigInt(ast.valueEgp),
            currencyCode: 'EGP',
          },
        });
        assetByTag.set(ast.tag, created.id);
      }

      // Inventory + Initial Immutable Ledger Entries
      for (const inv of spec.inventory) {
        const created = await tx.inventoryItem.create({
          data: {
            tenantId: tenant.id,
            sku: inv.sku,
            nameEn: inv.nameEn,
            nameAr: inv.nameAr,
            categoryKey: inv.categoryKey,
            locationId: locByKey.get(inv.locationKey)!,
            quantity: inv.quantity,
            minThreshold: inv.minThreshold,
            unitCostEgp: BigInt(inv.unitCostEgp),
            currencyCode: 'EGP',
          },
        });

        await tx.inventoryTransaction.create({
          data: {
            tenantId: tenant.id,
            inventoryItemId: created.id,
            delta: inv.quantity,
            quantityBefore: 0,
            quantityAfter: inv.quantity,
            reason: 'Initial demo opening balance',
          },
        });
      }

      // Tasks
      for (const task of spec.tasks) {
        await tx.task.create({
          data: {
            tenantId: tenant.id,
            titleEn: task.titleEn,
            titleAr: task.titleAr,
            categoryEn: task.categoryEn,
            categoryAr: task.categoryAr,
            priority: task.priority,
            dueLabelEn: task.dueLabelEn,
            dueLabelAr: task.dueLabelAr,
            assigneeEmployeeId: empByNameEn.get(task.assigneeEn) ?? null,
            assigneeLabelEn: task.assigneeEn,
            assigneeLabelAr: task.assigneeAr,
            status: task.status,
            locationId: locByKey.get(task.locationKey)!,
            createdAt: daysFromNow(-task.daysAgo),
          },
        });
      }

      // Item Requests
      for (const req of spec.requests) {
        await tx.itemRequest.create({
          data: {
            tenantId: tenant.id,
            requestCode: req.requestCode,
            itemNameEn: req.itemNameEn,
            itemNameAr: req.itemNameAr,
            requesterEmployeeId: empByNameEn.get(req.requesterEn) ?? null,
            requesterLabelEn: req.requesterEn,
            requesterLabelAr: req.requesterAr,
            departmentId: deptByNameEn.get(req.departmentEn) ?? null,
            departmentLabelEn: req.departmentEn,
            departmentLabelAr: req.departmentAr,
            quantity: req.quantity,
            estimatedCostEgp: BigInt(req.estimatedCostEgp),
            currencyCode: 'EGP',
            status: req.status,
            priority: req.priority,
            locationId: locByKey.get(req.locationKey)!,
            createdAt: daysFromNow(-req.daysAgo),
          },
        });
      }

      // Maintenance Records
      for (const mnt of spec.maintenance) {
        await tx.maintenanceRecord.create({
          data: {
            tenantId: tenant.id,
            maintenanceCode: mnt.maintenanceCode,
            titleEn: mnt.titleEn,
            titleAr: mnt.titleAr,
            assetId: assetByTag.get(mnt.assetTag) ?? null,
            assetTag: mnt.assetTag,
            locationId: locByKey.get(mnt.locationKey)!,
            vendorId: vendorByNameEn.get(mnt.vendorEn) ?? null,
            vendorLabelEn: mnt.vendorEn,
            vendorLabelAr: mnt.vendorAr,
            scheduledDate: daysFromNow(mnt.scheduledDaysOffset),
            typeEn: mnt.typeEn,
            typeAr: mnt.typeAr,
            status: mnt.status,
          },
        });
      }

      // Notifications
      for (const ntf of spec.notifications) {
        await tx.notification.create({
          data: {
            tenantId: tenant.id,
            dedupKey: ntf.dedupKey,
            titleEn: ntf.titleEn,
            titleAr: ntf.titleAr,
            detailEn: ntf.detailEn,
            detailAr: ntf.detailAr,
            type: ntf.type,
            isRead: ntf.isRead,
            targetSection: ntf.targetSection,
            locationId: locByKey.get(ntf.locationKey)!,
          },
        });
      }

      // Monthly Trends Snapshots
      for (const row of spec.monthlyTrends) {
        await tx.monthlyMetricsSnapshot.create({
          data: {
            tenantId: tenant.id,
            yearMonth: row.yearMonth,
            monthEn: row.monthEn,
            monthAr: row.monthAr,
            ticketsCreated: row.created,
            ticketsResolved: row.resolved,
            slaCompliancePct: new Prisma.Decimal(row.sla.toFixed(2)),
          },
        });
      }

      // Tenant Sequences
      for (const [seqKey, currentValue] of Object.entries(spec.sequences)) {
        await tx.tenantSequence.create({
          data: {
            tenantId: tenant.id,
            seqKey,
            currentValue: BigInt(currentValue),
          },
        });
      }

      // Tenant Memberships (multi-tenant users with per-tenant roles)
      for (const mem of spec.memberships) {
        const userId = userByEmail.get(mem.userEmail);
        const roleId = roleByCode.get(mem.roleCode);
        if (!userId || !roleId) continue;

        await tx.tenantMembership.create({
          data: {
            tenantId: tenant.id,
            userId,
            roleId,
            employeeId: mem.employeeCode ? (empByCode.get(mem.employeeCode) ?? null) : null,
            defaultLocationId: locByKey.get(mem.defaultLocationKey) ?? null,
            status: 'active',
          },
        });
      }
    });

    seededSlugs.push(spec.slug);
  }

  return { tenantSlugs: seededSlugs };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedDemo(prisma)
    .then(({ tenantSlugs }) => {
      // eslint-disable-next-line no-console
      console.log(
        `[demo.seed] Seeded isolated demo workspaces: ${tenantSlugs.join(', ')}`,
      );
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[demo.seed] Failed:', err.message ?? err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
