import { Router, type IRouter, type Request, type Response } from "express";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { RegisterBody, LoginBody } from "@workspace/api-zod";
import { adjectives, animals } from "../lib/names";

const router: IRouter = Router();
const SESSION_COOKIE = "readium_session";
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60 * 1000;

function getSessionId(req: Request): string {
  return (req as Request & { sessionId: string }).sessionId;
}

function randomDisplayName(): string {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const animal = animals[Math.floor(Math.random() * animals.length)];
  return `${adj}${animal}`;
}

function userResponse(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    sessionId: u.sessionId,
    username: u.username ?? null,
    displayName: u.displayName,
    role: u.role,
    createdAt: u.createdAt.toISOString(),
  };
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, password, displayName } = parsed.data;

  // Check username availability
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username.toLowerCase()));

  if (existing) {
    res.status(409).json({ error: "Username is already taken." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const sessionId = getSessionId(req);

  // Check if anonymous session already has a user — convert it
  const [anonUser] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.sessionId, sessionId));

  let user: typeof usersTable.$inferSelect;

  if (anonUser && !anonUser.username) {
    // Convert existing anonymous user to registered account
    [user] = await db
      .update(usersTable)
      .set({ username: username.toLowerCase(), passwordHash, displayName, lastSeenAt: new Date() })
      .where(eq(usersTable.id, anonUser.id))
      .returning();
  } else {
    // Create a new user with a fresh session
    const { randomUUID } = await import("crypto");
    const newSessionId = randomUUID();
    [user] = await db
      .insert(usersTable)
      .values({
        sessionId: newSessionId,
        username: username.toLowerCase(),
        passwordHash,
        displayName: displayName || randomDisplayName(),
      })
      .returning();

    res.cookie(SESSION_COOKIE, newSessionId, {
      maxAge: COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: "none",
      secure: true,
    });
  }

  res.status(201).json(userResponse(user));
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, password } = parsed.data;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username.toLowerCase()));

  if (!user || !user.passwordHash) {
    res.status(401).json({ error: "Invalid username or password." });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid username or password." });
    return;
  }

  // Set the session cookie to this user's sessionId
  res.cookie(SESSION_COOKIE, user.sessionId, {
    maxAge: COOKIE_MAX_AGE,
    httpOnly: true,
    sameSite: "none",
    secure: true,
  });

  await db
    .update(usersTable)
    .set({ lastSeenAt: new Date() })
    .where(eq(usersTable.id, user.id));

  res.json(userResponse(user));
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  res.clearCookie(SESSION_COOKIE, { sameSite: "none", secure: true });
  res.json({ ok: true });
});

export default router;
