import app from "./app";
import { adminSeedStatus } from "./lib/store";
import { logger } from "./lib/logger";
import { startSweeper } from "./lib/sweeper";
import { assertRequiredEnv } from "./lib/env";
import { hydrateFromDb } from "./lib/hydrate";

const { port } = assertRequiredEnv();

// Safety net: prevent the whole process from being killed by an error
// that occurs outside Express's request lifecycle (background timers,
// fire-and-forget DB writes, etc.). Express 5 already forwards rejected
// promises from route handlers to its own error-handling middleware, so
// this only catches what slips past that. We log and stay alive rather
// than exit, since an uptime crash-loop is worse for this deployment than
// a logged, recoverable error — but that means logs are now the only
// signal, so they should be monitored.
process.on("uncaughtException", (err) => {
  logger.error({ err }, "[fatal] Uncaught exception (process kept alive)");
});

process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "[fatal] Unhandled promise rejection (process kept alive)");
});

if (adminSeedStatus.provisioned) {
  logger.info(
    { adminEmail: adminSeedStatus.email },
    "[admin] Admin account provisioned from environment.",
  );
} else {
  logger.warn(
    { reason: adminSeedStatus.reason },
    "[admin] No admin account provisioned. Set ADMIN_EMAIL and ADMIN_PASSWORD as Replit Secrets to enable admin login.",
  );
}

// Restore persisted users/sessions from Postgres before accepting traffic.
// This was previously written but never called — meaning DB-backed users
// and active sessions were silently lost on every restart/redeploy.
await hydrateFromDb().catch((err) => {
  logger.warn(
    { err: (err as Error).message },
    "[hydrate] Startup hydration failed; continuing with in-memory-only state.",
  );
});

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  startSweeper();
});
