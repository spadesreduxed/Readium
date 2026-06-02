import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/users", async (_req, res): Promise<void> => {
  const users = await db
    .select()
    .from(usersTable)
    .orderBy(desc(usersTable.lastSeenAt))
    .limit(100);

  res.json(
    users.map((u) => ({
      id: u.id,
      sessionId: u.sessionId,
      displayName: u.displayName,
      createdAt: u.createdAt.toISOString(),
    }))
  );
});

export default router;
