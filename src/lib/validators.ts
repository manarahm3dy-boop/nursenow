import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "الاسم مطلوب").max(150),
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  phone: z.string().trim().min(8, "رقم الهاتف غير صالح").max(25),
  address: z.string().trim().min(2, "العنوان مطلوب").max(500).optional().or(z.literal("")),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "رمز الاستعادة غير صالح"),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "الاسم مطلوب").max(150),
  phone: z.string().trim().min(8, "رقم الهاتف غير صالح").max(25),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  preferredLanguage: z.enum(["ar", "en"]).optional(),
});

export const publicOrderSchema = z.object({
  customerName: z.string().trim().min(2, "اسم العميل مطلوب").max(150).optional(),
  patientName: z.string().trim().min(2, "اسم المريض مطلوب").max(150),
  phone: z.string().trim().min(8, "رقم الهاتف غير صالح").max(25),
  secondaryPhone: z.string().trim().max(25).optional().or(z.literal("")),
  address: z.string().trim().min(2, "العنوان مطلوب").max(500),
  serviceId: z.string().uuid("يرجى اختيار خدمة صحيحة"),
  nurseId: z.string().uuid().optional().or(z.literal("")).nullable(),
  scheduledAt: z.string().min(1, "يرجى تحديد موعد الخدمة"),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  paymentMethod: z.enum(["ORANGE_CASH", "CASH_ON_VISIT"]).optional().default("ORANGE_CASH"),
});

export const serviceInputSchema = z.object({
  name: z.string().trim().min(2, "اسم الخدمة مطلوب").max(200),
  nameEn: z.string().trim().max(200).optional().or(z.literal("")),
  shortDescription: z.string().trim().max(300).optional().or(z.literal("")),
  shortDescriptionEn: z.string().trim().max(300).optional().or(z.literal("")),
  description: z.string().trim().min(5, "وصف الخدمة مطلوب").max(3000),
  descriptionEn: z.string().trim().max(3000).optional().or(z.literal("")),
  imageUrl: z.string().trim().optional().or(z.literal("")),
  iconName: z.string().trim().max(64).optional().default("HeartPulse"),
  price: z.coerce.number().min(0, "السعر يجب أن يكون 0 أو أكثر").max(100000),
  duration: z.string().trim().max(100).optional().or(z.literal("")),
  details: z.array(z.string().trim().min(1)).optional().default([]),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isMostPopular: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
});

export const nurseInputSchema = z.object({
  name: z.string().trim().min(2, "اسم الممرض مطلوب").max(200),
  nameEn: z.string().trim().max(200).optional().or(z.literal("")),
  specialty: z.string().trim().min(2, "التخصص مطلوب").max(200),
  specialtyEn: z.string().trim().max(200).optional().or(z.literal("")),
  description: z.string().trim().min(5, "الوصف مطلوب").max(2000),
  descriptionEn: z.string().trim().max(2000).optional().or(z.literal("")),
  photoUrl: z.string().trim().optional().nullable(),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  workingHours: z.string().trim().min(2).max(120).optional().default("09:00 - 21:00"),
  isAvailable: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
  serviceIds: z.array(z.string().uuid()).optional().default([]),
});

export const orderStatusValues = [
  "NEW",
  "UNDER_REVIEW",
  "CONTACTED",
  "CONFIRMED",
  "NURSE_ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;

export const adminUpdateOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(200).optional(),
  patientName: z.string().trim().min(2).max(200).optional(),
  phone: z.string().trim().min(8).max(25).optional(),
  secondaryPhone: z.string().trim().max(25).optional().nullable(),
  address: z.string().trim().min(2).max(500).optional(),
  scheduledAt: z.string().optional(),
  notes: z.string().trim().max(1000).optional().nullable(),
  assignedToId: z.string().uuid().optional().nullable(),
  nurseId: z.string().uuid().optional().nullable(),
});

export const changeOrderStatusSchema = z.object({
  status: z.enum(orderStatusValues),
  note: z.string().trim().max(500).optional(),
});

export const orderNoteSchema = z.object({
  content: z.string().trim().min(1, "الملاحظة لا يمكن أن تكون فارغة").max(1000),
});

export const paymentSubmissionSchema = z.object({
  orderId: z.string().uuid("معرف الحجز غير صالح"),
  transactionReference: z.string().trim().min(3, "رقم مرجع التحويل مطلوب").max(120),
  receiptUrl: z.string().trim().min(3, "يرجى رفع صورة إيصال التحويل"),
});

export const paymentReviewSchema = z.object({
  status: z.enum(["PAID", "REJECTED", "REFUNDED", "UNDER_REVIEW"]),
  adminNote: z.string().trim().max(500).optional(),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "الاسم مطلوب").max(150),
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
  phone: z.string().trim().max(25).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  roleId: z.string().uuid("الدور غير صالح"),
  isActive: z.boolean().optional().default(true),
  permissionIds: z.array(z.string().uuid()).optional().default([]),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().max(25).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  roleId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل").optional().or(z.literal("")),
  permissionIds: z.array(z.string().uuid()).optional(),
});

export const permissionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "كود الصلاحية مطلوب")
    .max(100)
    .regex(/^[a-z0-9._-]+$/i, "الكود يجب أن يحتوي على أحرف إنجليزية وأرقام ونقاط فقط"),
  nameAr: z.string().trim().min(2, "الاسم العربي مطلوب").max(150),
  nameEn: z.string().trim().max(150).optional().or(z.literal("")),
  module: z.string().trim().min(2, "القسم مطلوب").max(64),
  description: z.string().trim().max(300).optional().or(z.literal("")),
});
