import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { eq, ne } from "drizzle-orm";
import { db, usersTable, messagesTable } from "@workspace/db";
import { ROLE_RANK, type UserRole } from "@workspace/db";

const router: IRouter = Router();

function getSessionId(req: Request): string {
  return (req as Request & { sessionId: string }).sessionId;
}

function userResponse(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    sessionId: u.sessionId,
    username: u.username ?? null,
    displayName: u.displayName,
    role: u.role as UserRole,
    createdAt: u.createdAt.toISOString(),
  };
}

async function getActor(req: Request): Promise<typeof usersTable.$inferSelect | null> {
  const sessionId = getSessionId(req);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.sessionId, sessionId));
  return user ?? null;
}

function requireRole(minRole: UserRole) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const actor = await getActor(req);
    if (!actor) {
      res.status(401).json({ error: "Not authenticated." });
      return;
    }
    const actorRank = ROLE_RANK[actor.role as UserRole] ?? 0;
    const required = ROLE_RANK[minRole];
    if (actorRank < required) {
      res.status(403).json({ error: "Insufficient permissions." });
      return;
    }
    (req as Request & { actor: typeof usersTable.$inferSelect }).actor = actor;
    next();
  };
}

router.delete("/messages/:messageId", requireRole("moderator"), async (req, res): Promise<void> => {
  const actor = (req as Request & { actor: typeof usersTable.$inferSelect }).actor;
  const messageId = parseInt(req.params.messageId, 10);
  if (isNaN(messageId)) {
    res.status(400).json({ error: "Invalid message ID." });
    return;
  }

  const [msg] = await db.select().from(messagesTable).where(eq(messagesTable.id, messageId));
  if (!msg) {
    res.status(404).json({ error: "Message not found." });
    return;
  }

  const actorRank = ROLE_RANK[actor.role as UserRole] ?? 0;
  const [msgAuthor] = await db.select().from(usersTable).where(eq(usersTable.id, msg.userId));
  const authorRank = ROLE_RANK[(msgAuthor?.role ?? "user") as UserRole] ?? 0;

  if (authorRank >= actorRank && msgAuthor?.id !== actor.id) {
    res.status(403).json({ error: "Cannot delete messages from users with equal or higher rank." });
    return;
  }

  await db.delete(messagesTable).where(eq(messagesTable.id, messageId));
  res.json({ ok: true });
});

router.get("/admin/users", requireRole("admin"), async (_req, res): Promise<void> => {
  const users = await db
    .select()
    .from(usersTable)
    .where(ne(usersTable.username, null as unknown as string))
    .orderBy(usersTable.createdAt);

  res.json(users.map(userResponse));
});

router.patch("/admin/users/:userId/role", requireRole("admin"), async (req, res): Promise<void> => {
  const actor = (req as Request & { actor: typeof usersTable.$inferSelect }).actor;
  const targetId = parseInt(req.params.userId, 10);
  const { role } = req.body as { role: string };

  if (!["user", "moderator", "admin"].includes(role)) {
    res.status(400).json({ error: "Invalid role. Valid: user, moderator, admin." });
    return;
  }

  const [target] = await db.select().from(usersTable).where(eq(usersTable.id, targetId));
  if (!target) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  if (target.role === "owner") {
    res.status(403).json({ error: "Cannot change the owner's role." });
    return;
  }

  const actorRank = ROLE_RANK[actor.role as UserRole] ?? 0;
  const targetCurrentRank = ROLE_RANK[target.role as UserRole] ?? 0;
  const targetNewRank = ROLE_RANK[role as UserRole] ?? 0;

  if (actor.role !== "owner" && (targetCurrentRank >= actorRank || targetNewRank >= actorRank)) {
    res.status(403).json({ error: "Cannot promote/demote users at or above your rank." });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set({ role })
    .where(eq(usersTable.id, targetId))
    .returning();

  res.json(userResponse(updated));
});

router.delete("/admin/users/:userId", requireRole("admin"), async (req, res): Promise<void> => {
  const actor = (req as Request & { actor: typeof usersTable.$inferSelect }).actor;
  const targetId = parseInt(req.params.userId, 10);

  const [target] = await db.select().from(usersTable).where(eq(usersTable.id, targetId));
  if (!target) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  if (target.role === "owner") {
    res.status(403).json({ error: "Cannot ban the owner." });
    return;
  }

  const actorRank = ROLE_RANK[actor.role as UserRole] ?? 0;
  const targetRank = ROLE_RANK[target.role as UserRole] ?? 0;
  if (actor.role !== "owner" && targetRank >= actorRank) {
    res.status(403).json({ error: "Cannot ban users at or above your rank." });
    return;
  }

  await db.delete(messagesTable).where(eq(messagesTable.userId, targetId));
  await db.delete(usersTable).where(eq(usersTable.id, targetId));
  res.json({ ok: true });
});

export default router;
