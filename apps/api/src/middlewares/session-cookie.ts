import type { CookieOptions } from "express";
import { config } from "src/config";

export const SESSION_COOKIE_OPTIONS = {
  path: "/",
  // Behind a proxy, `req.secure` comes from `X-Forwarded-Proto`, which
  // Express only trusts with `trust proxy` set (`TRUST_PROXY_HOPS`).
  secure: config.SESSION_COOKIE_SECURE,
  httpOnly: true,
  sameSite: "lax",
} satisfies CookieOptions;
