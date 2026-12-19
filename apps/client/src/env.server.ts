import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const serverEnv = createEnv({
  server: {
    API_INTERNAL_URL: z.url(),
  },
  experimental__runtimeEnv: {},
  // `instrumentation.ts` validates it when the server starts.
  skipValidation: process.env.NEXT_PHASE === "phase-production-build",
  emptyStringAsUndefined: true,
});
