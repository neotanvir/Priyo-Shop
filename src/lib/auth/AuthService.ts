if (typeof window !== "undefined") {
  throw new Error("This module is server-only and cannot be executed in the browser.");
}
import type { User } from "@/lib/database";
import { hashPassword } from "./passwords";
import { prisma } from "@/lib/prisma";
import { AuditLogService } from "@/lib/services/AuditLogService";

export interface RegisterUserInput {
  name: string;
  phone: string;
  password: string;
  email?: string;
  role?: "CUSTOMER" | "ADMIN";
}

export class AuthService {
  private static mockUsers: Map<string, User> = new Map();

  private static isLiveDbConfigured(): boolean {
    return Boolean(process.env.DATABASE_URL);
  }

  public static clearAll(): void {
    this.mockUsers.clear();
  }

  /**
   * Registers a standard Customer or User identity.
   */
  public static async registerUser(input: RegisterUserInput): Promise<User> {
    const { name, phone, password, email, role = "CUSTOMER" } = input;
    const passwordHash = await hashPassword(password);
    const now = new Date();

    if (this.isLiveDbConfigured()) {
      const record = await prisma.user.create({
        data: {
          name,
          phone,
          email: email ?? null,
          passwordHash,
          status: "ACTIVE",
        },
      });
      return this.mapUser(record, role);
    }

    const id = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const user: User = {
      id,
      name,
      email: email ?? `${phone}@priyo-shop.xyz`,
      emailVerifiedAt: null,
      phone,
      passwordHash,
      avatarUrl: null,
      role,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    };

    this.mockUsers.set(id, user);
    return user;
  }

  /**
   * Admin suspends user and revokes all active database sessions immediately.
   */
  public static async suspendUser(userId: string, adminUserId: string): Promise<void> {
    if (this.isLiveDbConfigured()) {
      await prisma.$transaction([
        prisma.user.update({ where: { id: userId }, data: { status: "SUSPENDED" } }),
        prisma.session.deleteMany({ where: { userId } }),
      ]);
      await AuditLogService.logAction({
        actorId: adminUserId,
        action: "USER_SUSPENDED",
        targetType: "User",
        targetId: userId,
        remarks: "Suspended user account and revoked active sessions",
      });
      return;
    }

    const user = this.mockUsers.get(userId);
    if (user) {
      user.status = "SUSPENDED";
      user.updatedBy = adminUserId;
    }

    AuditLogService.logAction({
      actorId: adminUserId,
      action: "USER_SUSPENDED",
      targetType: "User",
      targetId: userId,
      remarks: "Suspended user account and revoked active sessions",
    });
  }

  private static mapUser(record: unknown, defaultRole: User["role"] = "CUSTOMER"): User {
    const r = record as Record<string, unknown>;
    return {
      id: String(r.id),
      name: String(r.name),
      email: r.email ? String(r.email) : `${r.phone}@priyo-shop.xyz`,
      emailVerifiedAt: r.emailVerifiedAt ? new Date(r.emailVerifiedAt as string | number | Date) : null,
      phone: String(r.phone),
      passwordHash: r.passwordHash ? String(r.passwordHash) : null,
      avatarUrl: r.avatarUrl ? String(r.avatarUrl) : null,
      role: defaultRole,
      status: r.status as User["status"],
      createdAt: new Date(r.createdAt as string | number | Date),
      updatedAt: new Date(r.updatedAt as string | number | Date),
    };
  }
}
