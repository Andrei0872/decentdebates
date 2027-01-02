import { promisify } from "node:util";
import type { Request } from "express";
import type { UserCookieData } from "src/entities/user/user.model";

declare module "express-session" {
  interface SessionData {
    user: UserCookieData;
  }
}

export async function startUserSession(req: Request, user: UserCookieData) {
  await promisify(req.session.regenerate).call(req.session);
  req.session.user = user;
  await promisify(req.session.save).call(req.session);
}

export async function destroySession(req: Request) {
  await promisify(req.session.destroy).call(req.session);
}
