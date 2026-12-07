export const SYSTEM_PERMISSIONS = [
  // Users
  { code: "users.manage", nameAr: "إدارة المستخدمين", module: "users", description: "الوصول الكامل لقسم المستخدمين" },
  { code: "users.view", nameAr: "عرض المستخدمين", module: "users", description: "عرض قائمة حسابات الموظفين وسجلاتهم" },
  { code: "users.create", nameAr: "إضافة مستخدم", module: "users", description: "إنشاء حساب موظف جديد" },
  { code: "users.edit", nameAr: "تعديل مستخدم", module: "users", description: "تعديل بيانات الموظفين وحالاتهم وكلمات المرور" },
  { code: "users.delete", nameAr: "حذف مستخدم", module: "users", description: "حذف أو تعطيل حسابات الموظفين" },

  // Permissions
  { code: "permissions.manage", nameAr: "إدارة الصلاحيات", module: "permissions", description: "إنشاء وتعديل وحذف الصلاحيات وربطها بالأدوار والمستخدمين" },

  // Orders
  { code: "orders.view", nameAr: "عرض الطلبات", module: "orders", description: "عرض قائمة الطلبات وتفاصيلها" },
  { code: "orders.create", nameAr: "إضافة طلب", module: "orders", description: "إنشاء طلب خدمة جديد من لوحة التحكم" },
  { code: "orders.edit", nameAr: "تعديل الطلبات", module: "orders", description: "تعديل بيانات الطلب وتعيين الموظف وإضافة ملاحظات" },
  { code: "orders.delete", nameAr: "حذف الطلبات", module: "orders", description: "حذف الطلبات من النظام" },
  { code: "orders.change_status", nameAr: "تغيير حالة الطلب", module: "orders", description: "تحديث حالة الطلب عبر مراحل التنفيذ" },

  // Patients
  { code: "patients.view", nameAr: "عرض سجل المرضى", module: "patients", description: "الوصول إلى سجل المرضى" },
  { code: "patients.view_details", nameAr: "عرض تفاصيل المريض", module: "patients", description: "فتح ملف المريض والاطلاع على طلباته وملاحظاته" },
  { code: "patients.merge", nameAr: "دمج سجلات المرضى", module: "patients", description: "مراجعة ودمج سجلات المرضى المتطابقة" },

  // Services
  { code: "services.manage", nameAr: "إدارة الخدمات", module: "services", description: "الوصول لصفحة إدارة الخدمات وترتيبها" },
  { code: "services.create", nameAr: "إضافة خدمة", module: "services", description: "إضافة خدمة تمريضية جديدة" },
  { code: "services.edit", nameAr: "تعديل خدمة", module: "services", description: "تعديل اسم ووصف وصورة وحالة الخدمة" },
  { code: "services.delete", nameAr: "حذف خدمة", module: "services", description: "تعطيل أو حذف خدمة" },
  { code: "services.edit_price", nameAr: "تعديل الأسعار", module: "services", description: "تعديل أسعار الخدمات" },

  // Stats / Dashboard
  { code: "stats.view", nameAr: "عرض الإحصائيات", module: "stats", description: "عرض مؤشرات الأداء والرسوم البيانية في الرئيسية" },
] as const;

export type SystemPermissionCode = (typeof SYSTEM_PERMISSIONS)[number]["code"];

export const MODULE_LABELS_AR: Record<string, string> = {
  users: "المستخدمين",
  permissions: "الصلاحيات",
  orders: "الطلبات",
  patients: "المرضى",
  services: "الخدمات",
  stats: "الإحصائيات",
};

export const ORDER_STATUS_META: Record<
  "NEW" | "UNDER_REVIEW" | "CONTACTED" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED",
  { labelAr: string; colorClass: string; badgeBg: string }
> = {
  NEW: { labelAr: "جديد", colorClass: "text-sky-700", badgeBg: "bg-sky-100 text-sky-800 border-sky-200" },
  UNDER_REVIEW: { labelAr: "قيد المراجعة", colorClass: "text-amber-700", badgeBg: "bg-amber-100 text-amber-800 border-amber-200" },
  CONTACTED: { labelAr: "تم التواصل مع العميل", colorClass: "text-indigo-700", badgeBg: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  CONFIRMED: { labelAr: "تم التأكيد", colorClass: "text-teal-700", badgeBg: "bg-teal-100 text-teal-800 border-teal-200" },
  IN_PROGRESS: { labelAr: "جاري تنفيذ الخدمة", colorClass: "text-blue-700", badgeBg: "bg-blue-100 text-blue-800 border-blue-200" },
  COMPLETED: { labelAr: "مكتمل", colorClass: "text-emerald-700", badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  CANCELLED: { labelAr: "ملغي", colorClass: "text-rose-700", badgeBg: "bg-rose-100 text-rose-800 border-rose-200" },
};
