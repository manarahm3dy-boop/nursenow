import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  numeric,
  timestamp,
  jsonb,
  primaryKey,
  index,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const orderStatusEnum = pgEnum("order_status", [
  "NEW",
  "UNDER_REVIEW",
  "CONTACTED",
  "CONFIRMED",
  "NURSE_ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "PENDING",
  "UNDER_REVIEW",
  "PAID",
  "REJECTED",
  "REFUNDED",
]);

export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type PaymentStatus = (typeof paymentStatusEnum.enumValues)[number];

// 1. Roles
export const roles = pgTable(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 64 }).notNull().unique(),
    labelAr: varchar("label_ar", { length: 120 }).notNull(),
    labelEn: varchar("label_en", { length: 120 }),
    description: text("description"),
    isSystem: boolean("is_system").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("roles_name_idx").on(table.name)]
);

// 2. Permissions
export const permissions = pgTable(
  "permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 100 }).notNull().unique(),
    nameAr: varchar("name_ar", { length: 150 }).notNull(),
    nameEn: varchar("name_en", { length: 150 }),
    module: varchar("module", { length: 64 }).notNull(),
    description: text("description"),
    isSystem: boolean("is_system").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("permissions_code_idx").on(table.code),
    index("permissions_module_idx").on(table.module),
  ]
);

// 3. Role Permissions
export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permissionId] })]
);

// 4. Users (Staff + Registered Customers)
export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 150 }).notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    phone: varchar("phone", { length: 32 }),
    address: text("address"),
    preferredLanguage: varchar("preferred_language", { length: 8 }).notNull().default("ar"),
    isActive: boolean("is_active").notNull().default(true),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "restrict" }),
    resetTokenHash: varchar("reset_token_hash", { length: 128 }),
    resetTokenExpiresAt: timestamp("reset_token_expires_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("users_email_idx").on(table.email),
    index("users_role_id_idx").on(table.roleId),
    index("users_is_active_idx").on(table.isActive),
  ]
);

// 5. User Permissions (per-user overrides)
export const userPermissions = pgTable(
  "user_permissions",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
    granted: boolean("granted").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.permissionId] })]
);

// 6. Sessions
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    ipAddress: varchar("ip_address", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_token_hash_idx").on(table.tokenHash),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ]
);

// 7. Services
export const services = pgTable(
  "services",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    nameEn: varchar("name_en", { length: 200 }),
    slug: varchar("slug", { length: 220 }).notNull().unique(),
    shortDescription: text("short_description"),
    shortDescriptionEn: text("short_description_en"),
    description: text("description").notNull(),
    descriptionEn: text("description_en"),
    imageUrl: text("image_url"),
    iconName: varchar("icon_name", { length: 64 }).notNull().default("HeartPulse"),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    duration: varchar("duration", { length: 100 }),
    details: jsonb("details").$type<string[]>().default([]).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    isMostPopular: boolean("is_most_popular").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("services_slug_idx").on(table.slug),
    index("services_active_sort_idx").on(table.isActive, table.sortOrder),
  ]
);

// 8. Nurses
export const nurses = pgTable(
  "nurses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    nameEn: varchar("name_en", { length: 200 }),
    specialty: varchar("specialty", { length: 200 }).notNull(),
    specialtyEn: varchar("specialty_en", { length: 200 }),
    description: text("description").notNull(),
    descriptionEn: text("description_en"),
    photoUrl: text("photo_url"),
    phone: varchar("phone", { length: 32 }),
    workingHours: varchar("working_hours", { length: 120 }).notNull().default("09:00 - 21:00"),
    isAvailable: boolean("is_available").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("nurses_active_idx").on(table.isActive),
    index("nurses_available_idx").on(table.isAvailable),
  ]
);

// 9. Nurse Services (Many-to-Many)
export const nurseServices = pgTable(
  "nurse_services",
  {
    nurseId: uuid("nurse_id")
      .notNull()
      .references(() => nurses.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.nurseId, table.serviceId] })]
);

// 10. Patients
export const patients = pgTable(
  "patients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    primaryPhone: varchar("primary_phone", { length: 32 }).notNull().unique(),
    secondaryPhone: varchar("secondary_phone", { length: 32 }),
    address: text("address").notNull(),
    notes: text("notes"),
    firstOrderAt: timestamp("first_order_at", { withTimezone: true }),
    lastOrderAt: timestamp("last_order_at", { withTimezone: true }),
    totalOrders: integer("total_orders").notNull().default(0),
    totalSpent: numeric("total_spent", { precision: 12, scale: 2 }).notNull().default("0.00"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("patients_primary_phone_idx").on(table.primaryPhone),
    index("patients_name_idx").on(table.name),
  ]
);

// 11. Orders / Bookings
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderNumber: varchar("order_number", { length: 40 }).notNull().unique(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "restrict" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    nurseId: uuid("nurse_id").references(() => nurses.id, { onDelete: "set null" }),
    customerName: varchar("customer_name", { length: 200 }).notNull(),
    patientName: varchar("patient_name", { length: 200 }).notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),
    secondaryPhone: varchar("secondary_phone", { length: 32 }),
    address: text("address").notNull(),
    serviceNameSnapshot: varchar("service_name_snapshot", { length: 200 }).notNull(),
    priceSnapshot: numeric("price_snapshot", { precision: 10, scale: 2 }).notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    notes: text("notes"),
    status: orderStatusEnum("status").notNull().default("NEW"),
    paymentMethod: varchar("payment_method", { length: 32 }).notNull().default("ORANGE_CASH"),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("PENDING"),
    assignedToId: uuid("assigned_to_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("orders_order_number_idx").on(table.orderNumber),
    index("orders_patient_id_idx").on(table.patientId),
    index("orders_user_id_idx").on(table.userId),
    index("orders_service_id_idx").on(table.serviceId),
    index("orders_nurse_id_idx").on(table.nurseId),
    index("orders_status_idx").on(table.status),
    index("orders_payment_status_idx").on(table.paymentStatus),
    index("orders_phone_idx").on(table.phone),
    index("orders_scheduled_at_idx").on(table.scheduledAt),
    index("orders_created_at_idx").on(table.createdAt),
    index("orders_assigned_to_idx").on(table.assignedToId),
  ]
);

// 12. Payments (Orange Cash Manual Verification)
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    method: varchar("method", { length: 32 }).notNull().default("ORANGE_CASH"),
    walletNumberSnapshot: varchar("wallet_number_snapshot", { length: 32 }).notNull(),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    transactionReference: varchar("transaction_reference", { length: 120 }).notNull(),
    receiptUrl: text("receipt_url").notNull(),
    status: paymentStatusEnum("status").notNull().default("UNDER_REVIEW"),
    adminNote: text("admin_note"),
    reviewedById: uuid("reviewed_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("payments_order_id_idx").on(table.orderId),
    index("payments_status_idx").on(table.status),
    index("payments_created_at_idx").on(table.createdAt),
  ]
);

// 13. Order Status History
export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: orderStatusEnum("from_status"),
    toStatus: orderStatusEnum("to_status").notNull(),
    changedById: uuid("changed_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("order_status_history_order_id_idx").on(table.orderId)]
);

// 14. Order Notes (internal staff notes)
export const orderNotes = pgTable(
  "order_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("order_notes_order_id_idx").on(table.orderId)]
);

// 15. Notifications
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 64 }).notNull(),
    titleAr: varchar("title_ar", { length: 200 }).notNull(),
    titleEn: varchar("title_en", { length: 200 }).notNull(),
    messageAr: text("message_ar").notNull(),
    messageEn: text("message_en").notNull(),
    link: varchar("link", { length: 255 }),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("notifications_user_id_idx").on(table.userId),
    index("notifications_is_read_idx").on(table.isRead),
    index("notifications_created_at_idx").on(table.createdAt),
  ]
);

// 16. Site Settings
export const siteSettings = pgTable("site_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// 17. Activity Logs
export const activityLogs = pgTable(
  "activity_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 100 }).notNull(),
    entityType: varchar("entity_type", { length: 64 }).notNull(),
    entityId: varchar("entity_id", { length: 64 }),
    details: jsonb("details").$type<Record<string, unknown>>(),
    ipAddress: varchar("ip_address", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("activity_logs_user_id_idx").on(table.userId),
    index("activity_logs_entity_idx").on(table.entityType, table.entityId),
    index("activity_logs_created_at_idx").on(table.createdAt),
  ]
);

// Relations
export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
  rolePermissions: many(rolePermissions),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
  rolePermissions: many(rolePermissions),
  userPermissions: many(userPermissions),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, { fields: [rolePermissions.roleId], references: [roles.id] }),
  permission: one(permissions, {
    fields: [rolePermissions.permissionId],
    references: [permissions.id],
  }),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, { fields: [users.roleId], references: [roles.id] }),
  userPermissions: many(userPermissions),
  sessions: many(sessions),
  assignedOrders: many(orders, { relationName: "assignedStaff" }),
  customerOrders: many(orders, { relationName: "customerUser" }),
  activityLogs: many(activityLogs),
  notifications: many(notifications),
}));

export const userPermissionsRelations = relations(userPermissions, ({ one }) => ({
  user: one(users, { fields: [userPermissions.userId], references: [users.id] }),
  permission: one(permissions, {
    fields: [userPermissions.permissionId],
    references: [permissions.id],
  }),
}));

export const servicesRelations = relations(services, ({ many }) => ({
  orders: many(orders),
  nurseServices: many(nurseServices),
}));

export const nursesRelations = relations(nurses, ({ many }) => ({
  nurseServices: many(nurseServices),
  orders: many(orders),
}));

export const nurseServicesRelations = relations(nurseServices, ({ one }) => ({
  nurse: one(nurses, { fields: [nurseServices.nurseId], references: [nurses.id] }),
  service: one(services, { fields: [nurseServices.serviceId], references: [services.id] }),
}));

export const patientsRelations = relations(patients, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  patient: one(patients, { fields: [orders.patientId], references: [patients.id] }),
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
    relationName: "customerUser",
  }),
  service: one(services, { fields: [orders.serviceId], references: [services.id] }),
  nurse: one(nurses, { fields: [orders.nurseId], references: [nurses.id] }),
  assignedTo: one(users, {
    fields: [orders.assignedToId],
    references: [users.id],
    relationName: "assignedStaff",
  }),
  statusHistory: many(orderStatusHistory),
  internalNotes: many(orderNotes),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
  user: one(users, { fields: [payments.userId], references: [users.id] }),
  reviewedBy: one(users, { fields: [payments.reviewedById], references: [users.id] }),
}));

export const orderStatusHistoryRelations = relations(orderStatusHistory, ({ one }) => ({
  order: one(orders, { fields: [orderStatusHistory.orderId], references: [orders.id] }),
  changedBy: one(users, {
    fields: [orderStatusHistory.changedById],
    references: [users.id],
  }),
}));

export const orderNotesRelations = relations(orderNotes, ({ one }) => ({
  order: one(orders, { fields: [orderNotes.orderId], references: [orders.id] }),
  author: one(users, { fields: [orderNotes.authorId], references: [users.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, { fields: [activityLogs.userId], references: [users.id] }),
}));
