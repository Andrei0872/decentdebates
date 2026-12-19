export async function register() {
  // Next.js also compiles this file for the Edge runtime, which has no
  // `process.exit`.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnvOrExit } = await import("./instrumentation-node");
    await validateEnvOrExit();
  }
}
