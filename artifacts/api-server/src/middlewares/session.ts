import { type Request, type Response, type NextFunction } from "express";
import { randomUUID } from "crypto";

const SESSION_COOKIE = "readium_session";
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60 * 1000; // 1 year

export function sessionMiddleware(req: Request, res: Response, next: NextFunction): void {
  let sessionId = req.cookies?.[SESSION_COOKIE] as string | undefined;

  if (!sessionId) {
    sessionId = randomUUID();
    res.cookie(SESSION_COOKIE, sessionId, {
      maxAge: COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: "none",
      secure: true,
    });
  }

  (req as Request & { sessionId: string }).sessionId = sessionId;
  next();
}
