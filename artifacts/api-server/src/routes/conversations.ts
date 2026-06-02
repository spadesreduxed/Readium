import { Router, type IRouter, type Request } from "express";
import { eq, or, and, desc } from "drizzle-orm";
import { db, usersTable, conversationsTable, directMessagesTable } from "@workspace/db";
import { CreateConversationBody, SendDirectMessageBody, GetDirectMessagesParams } from "@workspace/api-zod";

const router: IRouter = Router();

function getSessionId(req: Request): string {
  return (req as Request & { sessionId: string }).sessionId;
}

async function getCurrentUser(sessionId: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.sessionId, sessionId));
  return user;
}

router.get("/conversations", async (req, res): Promise<void> => {
  const sessionId = getSessionId(req);
  const user = await getCurrentUser(sessionId);

  if (!user) {
    res.status(401).json({ error: "No session." });
    return;
  }

  const convs = await db
    .select()
    .from(conversationsTable)
    .where(
      or(
        eq(conversationsTable.user1Id, user.id),
        eq(conversationsTable.user2Id, user.id)
      )
    )
    .orderBy(desc(conversationsTable.lastMessageAt));

  const result = await Promise.all(
    convs.map(async (conv) => {
      const otherId = conv.user1Id === user.id ? conv.user2Id : conv.user1Id;
      const [otherUser] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, otherId));

      const [lastDm] = await db
        .select()
        .from(directMessagesTable)
        .where(eq(directMessagesTable.conversationId, conv.id))
        .orderBy(desc(directMessagesTable.createdAt))
        .limit(1);

      return {
        id: conv.id,
        otherUser: {
          id: otherUser.id,
          sessionId: otherUser.sessionId,
          displayName: otherUser.displayName,
          createdAt: otherUser.createdAt.toISOString(),
        },
        lastMessage: lastDm?.content ?? null,
        lastMessageAt: conv.lastMessageAt?.toISOString() ?? null,
        createdAt: conv.createdAt.toISOString(),
      };
    })
  );

  res.json(result);
});

router.post("/conversations", async (req, res): Promise<void> => {
  const sessionId = getSessionId(req);
  const user = await getCurrentUser(sessionId);

  if (!user) {
    res.status(401).json({ error: "No session." });
    return;
  }

  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const targetUserId = parsed.data.userId;
  if (targetUserId === user.id) {
    res.status(400).json({ error: "Cannot start a conversation with yourself." });
    return;
  }

  const [targetUser] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, targetUserId));

  if (!targetUser) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  // Check if conversation already exists
  const [existing] = await db
    .select()
    .from(conversationsTable)
    .where(
      or(
        and(
          eq(conversationsTable.user1Id, user.id),
          eq(conversationsTable.user2Id, targetUserId)
        ),
        and(
          eq(conversationsTable.user1Id, targetUserId),
          eq(conversationsTable.user2Id, user.id)
        )
      )
    );

  if (existing) {
    res.status(201).json({
      id: existing.id,
      otherUser: {
        id: targetUser.id,
        sessionId: targetUser.sessionId,
        displayName: targetUser.displayName,
        createdAt: targetUser.createdAt.toISOString(),
      },
      lastMessage: null,
      lastMessageAt: existing.lastMessageAt?.toISOString() ?? null,
      createdAt: existing.createdAt.toISOString(),
    });
    return;
  }

  const [conv] = await db
    .insert(conversationsTable)
    .values({ user1Id: user.id, user2Id: targetUserId })
    .returning();

  res.status(201).json({
    id: conv.id,
    otherUser: {
      id: targetUser.id,
      sessionId: targetUser.sessionId,
      displayName: targetUser.displayName,
      createdAt: targetUser.createdAt.toISOString(),
    },
    lastMessage: null,
    lastMessageAt: null,
    createdAt: conv.createdAt.toISOString(),
  });
});

router.get("/conversations/:conversationId/messages", async (req, res): Promise<void> => {
  const sessionId = getSessionId(req);
  const user = await getCurrentUser(sessionId);

  if (!user) {
    res.status(401).json({ error: "No session." });
    return;
  }

  const params = GetDirectMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const convId = params.data.conversationId;

  // Verify user is in this conversation
  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(
      and(
        eq(conversationsTable.id, convId),
        or(
          eq(conversationsTable.user1Id, user.id),
          eq(conversationsTable.user2Id, user.id)
        )
      )
    );

  if (!conv) {
    res.status(404).json({ error: "Conversation not found." });
    return;
  }

  const rows = await db
    .select({
      id: directMessagesTable.id,
      conversationId: directMessagesTable.conversationId,
      content: directMessagesTable.content,
      userId: directMessagesTable.userId,
      displayName: usersTable.displayName,
      createdAt: directMessagesTable.createdAt,
    })
    .from(directMessagesTable)
    .innerJoin(usersTable, eq(directMessagesTable.userId, usersTable.id))
    .where(eq(directMessagesTable.conversationId, convId))
    .orderBy(desc(directMessagesTable.createdAt))
    .limit(50);

  res.json(
    rows.reverse().map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      content: m.content,
      userId: m.userId,
      displayName: m.displayName,
      createdAt: m.createdAt.toISOString(),
    }))
  );
});

router.post("/conversations/:conversationId/messages", async (req, res): Promise<void> => {
  const sessionId = getSessionId(req);
  const user = await getCurrentUser(sessionId);

  if (!user) {
    res.status(401).json({ error: "No session." });
    return;
  }

  const rawId = Array.isArray(req.params.conversationId)
    ? req.params.conversationId[0]
    : req.params.conversationId;
  const convId = parseInt(rawId, 10);

  if (isNaN(convId)) {
    res.status(400).json({ error: "Invalid conversationId" });
    return;
  }

  const parsed = SendDirectMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Verify user is in this conversation
  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(
      and(
        eq(conversationsTable.id, convId),
        or(
          eq(conversationsTable.user1Id, user.id),
          eq(conversationsTable.user2Id, user.id)
        )
      )
    );

  if (!conv) {
    res.status(404).json({ error: "Conversation not found." });
    return;
  }

  const now = new Date();
  const [dm] = await db
    .insert(directMessagesTable)
    .values({ conversationId: convId, userId: user.id, content: parsed.data.content })
    .returning();

  await db
    .update(conversationsTable)
    .set({ lastMessageAt: now })
    .where(eq(conversationsTable.id, convId));

  res.status(201).json({
    id: dm.id,
    conversationId: dm.conversationId,
    content: dm.content,
    userId: dm.userId,
    displayName: user.displayName,
    createdAt: dm.createdAt.toISOString(),
  });
});

export default router;
