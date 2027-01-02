import { promisify } from "node:util";
import type { Request } from "express";
import type { UserCookieData } from "src/entities/user/user.model";
import type { SessionEventsService } from "./session-events.service";

declare module "express-session" {
  interface SessionData {
    user: UserCookieData;
  }
}

export async function startUserSession(
  req: Request,
  user: UserCookieData,
  sessionEvents: SessionEventsService,
) {
  const previousSessionId = req.sessionID;
  await promisify(req.session.regenerate).call(req.session);
  sessionEvents.end(previousSessionId);

  req.session.user = user;
  await promisify(req.session.save).call(req.session);
}

export async function destroySession(
  req: Request,
  sessionEvents: SessionEventsService,
) {
  const sessionId = req.sessionID;
  await promisify(req.session.destroy).call(req.session);
  sessionEvents.end(sessionId);
}
