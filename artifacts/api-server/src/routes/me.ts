import { Router, type IRouter, type Request } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { UpdateMeBody } from "@workspace/api-zod";
import { adjectives, animals } from "../lib/names";

const router: IRouter = Router();

function getSessionId(req: Request): string {
  return (req as Request & { sessionId: string }).sessionId;
}

function randomDisplayName(): string {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const animal = animals[Math.floor(Math.random() * animals.length)];
  return `${adj}${animal}`;
}

router.get("/me", async (req, res): Promise<void> => {
  const sessionId = getSessionId(req);

  let [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.sessionId, sessionId));

  if (!user) {
    const displayName = randomDisplayName();
    [user] = await db
      .insert(usersTable)
      .values({ sessionId, displayName })
      .returning();
  } else {
    await db
      .update(usersTable)
      .set({ lastSeenAt: new Date() })
      .where(eq(usersTable.id, user.id));
  }

  res.json({
    id: user.id,
    sessionId: user.sessionId,
    displayName: user.displayName,
    createdAt: user.createdAt.toISOString(),
  });
});

router.patch("/me", async (req, res): Promise<void> => {
  const sessionId = getSessionId(req);
  const parsed = UpdateMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.sessionId, sessionId));

  if (!user) {
    const [newUser] = await db
      .insert(usersTable)
      .values({ sessionId, displayName: parsed.data.displayName })
      .returning();
    user = newUser;
  } else {
    [user] = await db
      .update(usersTable)
      .set({ displayName: parsed.data.displayName, lastSeenAt: new Date() })
      .where(eq(usersTable.id, user.id))
      .returning();
  }

  res.json({
    id: user.id,
    sessionId: user.sessionId,
    displayName: user.displayName,
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
