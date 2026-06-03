import { Router, type IRouter, type Request } from "express";
import { eq, desc } from "drizzle-orm";
import { db, messagesTable, usersTable } from "@workspace/db";
import { CreateMessageBody } from "@workspace/api-zod";

const router: IRouter = Router();

function getSessionId(req: Request): string {
  return (req as Request & { sessionId: string }).sessionId;
}

router.get("/messages", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: messagesTable.id,
      content: messagesTable.content,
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
      userId: m.userId,
      displayName: m.displayName,
      role: m.role,
      createdAt: m.createdAt.toISOString(),
    }))
  );
});

router.post("/messages", async (req, res): Promise<void> => {
  const sessionId = getSessionId(req);

  const parsed = CreateMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.sessionId, sessionId));

  if (!user) {
    res.status(401).json({ error: "No session. Please call /api/me first." });
    return;
  }

  const [message] = await db
    .insert(messagesTable)
    .values({ content: parsed.data.content, userId: user.id })
    .returning();

  res.status(201).json({
    id: message.id,
    content: message.content,
    userId: message.userId,
    displayName: user.displayName,
    role: user.role,
    createdAt: message.createdAt.toISOString(),
  });
});

export default router;
