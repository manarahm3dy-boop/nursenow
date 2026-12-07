import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

export const publicOrderSchema = z.object({
  customerName: z.string().trim().min(2, "اسم العميل مطلوب").max(150).optional(),
  patientName: z.string().trim().min(2, "اسم المريض مطلوب").max(150),
  phone: z.string().trim().min(8, "رقم الهاتف غير صالح").max(25),
  secondaryPhone: z.string().trim().max(25).optional().or(z.literal("")),
  address: z.string().trim().min(2, "العنوان مطلوب").max(500),
  serviceId: z.string().uuid("يرجى اختيار خدمة صحيحة"),
  scheduledAt: z.string().min(1, "يرجى تحديد موعد الخدمة"),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const serviceInputSchema = z.object({
  name: z.string().trim().min(2, "اسم الخدمة مطلوب").max(200),
  shortDescription: z.string().trim().max(300).optional().or(z.literal("")),
  description: z.string().trim().min(5, "وصف الخدمة مطلوب").max(3000),
  imageUrl: z.string().trim().url("رابط الصورة غير صالح").optional().or(z.literal("")),
  price: z.coerce.number().min(0, "السعر يجب أن يكون 0 أو أكثر").max(100000),
  duration: z.string().trim().max(100).optional().or(z.literal("")),
  details: z.array(z.string().trim().min(1)).optional().default([]),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isMostPopular: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
});

export const orderStatusValues = [
  "NEW",
  "UNDER_REVIEW",
  "CONTACTED",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;

export const adminUpdateOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(200).optional(),
  patientName: z.string().trim().min(2).max(200).optional(),
  phone: z.string().trim().min(8).max(25).optional(),
  secondaryPhone: z.string().trim().max(25).optional().nullable(),
  address: z.string().trim().min(5).max(500).optional(),
  scheduledAt: z.string().optional(),
  notes: z.string().trim().max(1000).optional().nullable(),
  assignedToId: z.string().uuid().optional().nullable(),
});

export const changeOrderStatusSchema = z.object({
  status: z.enum(orderStatusValues),
  note: z.string().trim().max(500).optional(),
});

export const orderNoteSchema = z.object({
  content: z.string().trim().min(1, "الملاحظة لا يمكن أن تكون فارغة").max(1000),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "الاسم مطلوب").max(150),
  email: z.string().trim().email("البريد الإلكتروني غير صالح"),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
  phone: z.string().trim().max(25).optional().or(z.literal("")),
  roleId: z.string().uuid("الدور غير صالح"),
  isActive: z.boolean().optional().default(true),
  permissionIds: z.array(z.string().uuid()).optional().default([]),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().max(25).optional().nullable(),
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
  module: z.string().trim().min(2, "القسم مطلوب").max(64),
  description: z.string().trim().max(300).optional().or(z.literal("")),
});
