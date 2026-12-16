import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
  sessions,
  users,
  roles,
  rolePermissions,
  userPermissions,
  permissions,
} from "@/db/schema";

const SESSION_COOKIE_NAME = "nn_session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be set in production");
    }
    return "dev-fallback-secret-change-in-env";
  }
  return secret;
}

function signToken(token: string): string {
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(token)
    .digest("hex");
  return `${token}.${sig}`;
}

function verifySignedToken(cookieValue: string): string | null {
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [token, sig] = parts;
  if (!token || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(token)
    .digest("hex");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  return token;
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  preferredLanguage: string;
  isActive: boolean;
  roleId: string;
  roleName: string;
  roleLabelAr: string;
  roleLabelEn: string | null;
  permissions: string[];
  sessionId: string;
}

export async function createSession(userId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const hdrs = await headers();
  const userAgent = hdrs.get("user-agent") || undefined;
  const ipAddress =
    hdrs.get("x-forwarded-for")?.split(",")[0].trim() ||
    hdrs.get("x-real-ip") ||
    undefined;

  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
    userAgent,
    ipAddress,
  });

  await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, userId));

  const isHttps =
    hdrs.get("x-forwarded-proto") === "https" ||
    process.env.VERCEL === "1";

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, signToken(token), {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    expires: expiresAt,
    path: "/",
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (raw) {
    const token = verifySignedToken(raw);
    if (token) {
      await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!raw) return null;

    const token = verifySignedToken(raw);
    if (!token) return null;

    const tokenHash = hashToken(token);
    const now = new Date();

    const sessionRows = await db
      .select({
        sessionId: sessions.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        address: users.address,
        preferredLanguage: users.preferredLanguage,
        isActive: users.isActive,
        deletedAt: users.deletedAt,
        roleId: roles.id,
        roleName: roles.name,
        roleLabelAr: roles.labelAr,
        roleLabelEn: roles.labelEn,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(
        and(
          eq(sessions.tokenHash, tokenHash),
          gt(sessions.expiresAt, now),
          isNull(users.deletedAt)
        )
      )
      .limit(1);

    const row = sessionRows[0];
    if (!row || !row.isActive) return null;

    let effectivePerms: string[] = [];

    if (row.roleName === "ADMIN") {
      const allPerms = await db.select({ code: permissions.code }).from(permissions);
      effectivePerms = allPerms.map((p) => p.code);
    } else {
      const rolePerms = await db
        .select({ code: permissions.code })
        .from(rolePermissions)
        .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
        .where(eq(rolePermissions.roleId, row.roleId));

      const permSet = new Set(rolePerms.map((p) => p.code));

      const userOverrides = await db
        .select({
          code: permissions.code,
          granted: userPermissions.granted,
        })
        .from(userPermissions)
        .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
        .where(eq(userPermissions.userId, row.userId));

      for (const ov of userOverrides) {
        if (ov.granted) {
          permSet.add(ov.code);
        } else {
          permSet.delete(ov.code);
        }
      }
      effectivePerms = Array.from(permSet);
    }

    return {
      id: row.userId,
      name: row.name,
      email: row.email,
      phone: row.phone,
      address: row.address,
      preferredLanguage: row.preferredLanguage || "ar",
      isActive: row.isActive,
      roleId: row.roleId,
      roleName: row.roleName,
      roleLabelAr: row.roleLabelAr,
      roleLabelEn: row.roleLabelEn,
      permissions: effectivePerms,
      sessionId: row.sessionId,
    };
  } catch {
    return null;
  }
}

export function hasPermission(user: AuthUser | null, code: string): boolean {
  if (!user || !user.isActive) return false;
  if (user.roleName === "ADMIN") return true;
  return user.permissions.includes(code);
}

export function hasAnyPermission(user: AuthUser | null, codes: string[]): boolean {
  if (!user || !user.isActive) return false;
  if (user.roleName === "ADMIN") return true;
  return codes.some((c) => user.permissions.includes(c));
}

export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requirePagePermission(codes: string | string[]): Promise<AuthUser> {
  const user = await requireAuth();
  const list = Array.isArray(codes) ? codes : [codes];
  if (!hasAnyPermission(user, list)) {
    redirect("/admin/forbidden");
  }
  return user;
}

export async function requireApiPermission(
  codes: string | string[]
): Promise<{ user: AuthUser } | { error: string; status: 401 | 403 }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "غير مصرح: يرجى تسجيل الدخول", status: 401 };
  }
  const list = Array.isArray(codes) ? codes : [codes];
  if (!hasAnyPermission(user, list)) {
    return { error: "ليس لديك صلاحية لتنفيذ هذا الإجراء", status: 403 };
  }
  return { user };
}
