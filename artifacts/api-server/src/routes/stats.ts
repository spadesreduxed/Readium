import { Router, type IRouter } from "express";
import { gt } from "drizzle-orm";
import { db, usersTable, messagesTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const [msgCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(messagesTable);

  const [userCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(usersTable);

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  const [onlineCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(usersTable)
    .where(gt(usersTable.lastSeenAt, fiveMinutesAgo));

  res.json({
    totalMessages: msgCount?.count ?? 0,
    totalUsers: userCount?.count ?? 0,
    onlineUsers: onlineCount?.count ?? 0,
  });
});

export default router;
