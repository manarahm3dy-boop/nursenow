export const SYSTEM_PERMISSIONS = [
  // Users
  { code: "users.manage", nameAr: "إدارة المستخدمين", nameEn: "Manage Users", module: "users", description: "الوصول الكامل لقسم المستخدمين" },
  { code: "users.view", nameAr: "عرض المستخدمين", nameEn: "View Users", module: "users", description: "عرض قائمة حسابات الموظفين وسجلاتهم" },
  { code: "users.create", nameAr: "إضافة مستخدم", nameEn: "Create User", module: "users", description: "إنشاء حساب موظف جديد" },
  { code: "users.edit", nameAr: "تعديل مستخدم", nameEn: "Edit User", module: "users", description: "تعديل بيانات الموظفين وحالاتهم وكلمات المرور" },
  { code: "users.delete", nameAr: "حذف مستخدم", nameEn: "Delete User", module: "users", description: "حذف أو تعطيل حسابات الموظفين" },

  // Permissions
  { code: "permissions.manage", nameAr: "إدارة الصلاحيات", nameEn: "Manage Permissions", module: "permissions", description: "إنشاء وتعديل وحذف الصلاحيات وربطها بالأدوار والمستخدمين" },

  // Orders / Bookings
  { code: "orders.view", nameAr: "عرض الحجوزات", nameEn: "View Bookings", module: "orders", description: "عرض قائمة الحجوزات وتفاصيلها" },
  { code: "orders.create", nameAr: "إضافة حجز", nameEn: "Create Booking", module: "orders", description: "إنشاء حجز جديد من لوحة التحكم" },
  { code: "orders.edit", nameAr: "تعديل الحجوزات", nameEn: "Edit Bookings", module: "orders", description: "تعديل بيانات الحجز وتعيين الممرض والملاحظات" },
  { code: "orders.delete", nameAr: "حذف الحجوزات", nameEn: "Delete Bookings", module: "orders", description: "حذف أو إلغاء الحجوزات" },
  { code: "orders.change_status", nameAr: "تغيير حالة الحجز", nameEn: "Change Booking Status", module: "orders", description: "تحديث حالة الحجز عبر مراحل التنفيذ" },

  // Nurses
  { code: "nurses.view", nameAr: "عرض الممرضين", nameEn: "View Nurses", module: "nurses", description: "عرض قائمة الممرضين" },
  { code: "nurses.manage", nameAr: "إدارة الممرضين", nameEn: "Manage Nurses", module: "nurses", description: "إضافة وتعديل وحذف الممرضين وتعيين خدماتهم" },

  // Patients / Customers
  { code: "patients.view", nameAr: "عرض سجل العملاء والمرضى", nameEn: "View Customers", module: "patients", description: "الوصول إلى سجل العملاء والمرضى" },
  { code: "patients.view_details", nameAr: "عرض تفاصيل العميل", nameEn: "View Customer Details", module: "patients", description: "فتح ملف العميل والاطلاع على حجوزاته وملاحظاته" },
  { code: "patients.merge", nameAr: "دمج سجلات المرضى", nameEn: "Merge Customer Records", module: "patients", description: "مراجعة ودمج سجلات المرضى المتطابقة" },

  // Services
  { code: "services.manage", nameAr: "إدارة الخدمات", nameEn: "Manage Services", module: "services", description: "الوصول لصفحة إدارة الخدمات وترتيبها" },
  { code: "services.create", nameAr: "إضافة خدمة", nameEn: "Create Service", module: "services", description: "إضافة خدمة تمريضية جديدة" },
  { code: "services.edit", nameAr: "تعديل خدمة", nameEn: "Edit Service", module: "services", description: "تعديل اسم ووصف وصورة وحالة الخدمة" },
  { code: "services.delete", nameAr: "حذف خدمة", nameEn: "Delete Service", module: "services", description: "تعطيل أو حذف خدمة" },
  { code: "services.edit_price", nameAr: "تعديل الأسعار", nameEn: "Edit Prices", module: "services", description: "تعديل أسعار الخدمات" },

  // Payments
  { code: "payments.view", nameAr: "عرض المدفوعات", nameEn: "View Payments", module: "payments", description: "عرض إيصالات الدفع وحالاتها" },
  { code: "payments.verify", nameAr: "مراجعة وتأكيد المدفوعات", nameEn: "Verify Payments", module: "payments", description: "اعتماد أو رفض مدفوعات Orange Cash" },

  // Notifications & Settings
  { code: "notifications.view", nameAr: "عرض الإشعارات", nameEn: "View Notifications", module: "notifications", description: "عرض وإدارة إشعارات النظام" },
  { code: "settings.manage", nameAr: "إدارة الإعدادات", nameEn: "Manage Settings", module: "settings", description: "تعديل إعدادات المحفظة والواتساب واللغة" },

  // Stats / Dashboard
  { code: "stats.view", nameAr: "عرض الإحصائيات", nameEn: "View Statistics", module: "stats", description: "عرض مؤشرات الأداء والرسوم البيانية في الرئيسية" },
] as const;

export type SystemPermissionCode = (typeof SYSTEM_PERMISSIONS)[number]["code"];

export const MODULE_LABELS_AR: Record<string, string> = {
  users: "المستخدمين",
  permissions: "الصلاحيات",
  orders: "الحجوزات",
  nurses: "الممرضين",
  patients: "العملاء والمرضى",
  services: "الخدمات",
  payments: "المدفوعات",
  notifications: "الإشعارات",
  settings: "الإعدادات",
  stats: "الإحصائيات",
};

export const MODULE_LABELS_EN: Record<string, string> = {
  users: "Users",
  permissions: "Permissions",
  orders: "Bookings",
  nurses: "Nurses",
  patients: "Customers",
  services: "Services",
  payments: "Payments",
  notifications: "Notifications",
  settings: "Settings",
  stats: "Statistics",
};

export const ORDER_STATUS_META: Record<
  "NEW" | "UNDER_REVIEW" | "CONTACTED" | "CONFIRMED" | "NURSE_ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED",
  { labelAr: string; labelEn: string; colorClass: string; badgeBg: string }
> = {
  NEW: {
    labelAr: "جديد",
    labelEn: "New",
    colorClass: "text-[#2E8B57]",
    badgeBg: "bg-[#EEF9F0] text-[#2E8B57] border-[#2E8B57]/30",
  },
  UNDER_REVIEW: {
    labelAr: "قيد المراجعة",
    labelEn: "Under Review",
    colorClass: "text-amber-700",
    badgeBg: "bg-amber-50 text-amber-800 border-amber-200",
  },
  CONTACTED: {
    labelAr: "تم التواصل",
    labelEn: "Contacted",
    colorClass: "text-indigo-700",
    badgeBg: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  CONFIRMED: {
    labelAr: "مؤكد",
    labelEn: "Confirmed",
    colorClass: "text-sky-700",
    badgeBg: "bg-sky-50 text-sky-800 border-sky-200",
  },
  NURSE_ASSIGNED: {
    labelAr: "تم تعيين ممرض",
    labelEn: "Nurse Assigned",
    colorClass: "text-[#1F3520]",
    badgeBg: "bg-slate-100 text-[#1F3520] border-slate-300",
  },
  IN_PROGRESS: {
    labelAr: "جاري التنفيذ",
    labelEn: "In Progress",
    colorClass: "text-blue-700",
    badgeBg: "bg-blue-50 text-blue-800 border-blue-200",
  },
  COMPLETED: {
    labelAr: "مكتمل",
    labelEn: "Completed",
    colorClass: "text-slate-700",
    badgeBg: "bg-slate-900 text-white border-slate-900",
  },
  CANCELLED: {
    labelAr: "ملغي",
    labelEn: "Cancelled",
    colorClass: "text-rose-700",
    badgeBg: "bg-rose-50 text-rose-800 border-rose-200",
  },
};

export const PAYMENT_STATUS_META: Record<
  "PENDING" | "UNDER_REVIEW" | "PAID" | "REJECTED" | "REFUNDED",
  { labelAr: string; labelEn: string; badgeBg: string }
> = {
  PENDING: {
    labelAr: "في انتظار الدفع",
    labelEn: "Pending",
    badgeBg: "bg-slate-100 text-slate-700 border-slate-200",
  },
  UNDER_REVIEW: {
    labelAr: "قيد المراجعة",
    labelEn: "Under Review",
    badgeBg: "bg-amber-50 text-amber-800 border-amber-200",
  },
  PAID: {
    labelAr: "مدفوع ومؤكد",
    labelEn: "Paid",
    badgeBg: "bg-[#EEF9F0] text-[#2E8B57] border-[#2E8B57]/30",
  },
  REJECTED: {
    labelAr: "مرفوض",
    labelEn: "Rejected",
    badgeBg: "bg-rose-50 text-rose-800 border-rose-200",
  },
  REFUNDED: {
    labelAr: "مسترد",
    labelEn: "Refunded",
    badgeBg: "bg-slate-200 text-slate-800 border-slate-300",
  },
};
