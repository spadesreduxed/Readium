import { Router, type IRouter, type Request } from "express";
import { eq, desc } from "drizzle-orm";
import { db, messagesTable, usersTable } from "@workspace/db";

const router: IRouter = Router();

function getSessionId(req: Request): string {
  return (req as Request & { sessionId: string }).sessionId;
}

router.get("/messages", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: messagesTable.id,
      content: messagesTable.content,
      imageUrl: messagesTable.imageUrl,
      userId: messagesTable.userId,
      displayName: usersTable.displayName,
      role: usersTable.role,
      createdAt: messagesTable.createdAt,
    })
    .from(messagesTable)
    .innerJoin(usersTable, eq(messagesTable.userId, usersTable.id))
    .orderBy(desc(messagesTable.createdAt))
    .limit(50);

  res.json(
    rows.reverse().map((m) => ({
      id: m.id,
      content: m.content,
      imageUrl: m.imageUrl ?? null,
      userId: m.userId,
      displayName: m.displayName,
      role: m.role,
      createdAt: m.createdAt.toISOString(),
    }))
  );
});

router.post("/messages", async (req, res): Promise<void> => {
  const sessionId = getSessionId(req);

  const { content = "", imageUrl } = req.body as { content?: string; imageUrl?: string };

  if (!content.trim() && !imageUrl) {
    res.status(400).json({ error: "Message must have content or an image." });
    return;
  }
  if (content.length > 2000) {
    res.status(400).json({ error: "Message too long (max 2000 chars)." });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.sessionId, sessionId));

  if (!user) {
    res.status(401).json({ error: "No session. Please sign in." });
    return;
  }

  if (user.mutedUntil && user.mutedUntil > new Date()) {
    const remaining = Math.ceil((user.mutedUntil.getTime() - Date.now()) / 60000);
    res.status(403).json({ error: `You are muted for ${remaining} more minute${remaining === 1 ? "" : "s"}.` });
    return;
  }

  const [message] = await db
    .insert(messagesTable)
    .values({ content: content.trim(), imageUrl: imageUrl ?? null, userId: user.id })
    .returning();

  res.status(201).json({
    id: message.id,
    content: message.content,
    imageUrl: message.imageUrl ?? null,
    userId: message.userId,
    displayName: user.displayName,
    role: user.role,
    createdAt: message.createdAt.toISOString(),
  });
});

export default router;
