export async function validateEnvOrExit() {
  try {
    await import("./env.server");
  } catch {
    process.exit(1);
  }
}
