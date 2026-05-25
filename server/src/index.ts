import "dotenv/config";
import app, { db, logger } from "./app";

console.log("INDEX.TS LOADED FROM:", __filename);

const PORT = parseInt(process.env.PORT ?? "4000", 10);

async function start(): Promise<void> {
  await db.init();

  app.get("/index_debug", (req, res) => {
    res.json({
      message: "INDEX DEBUG ROUTE WORKS",
      file: __filename,
      time: new Date().toISOString(),
    });
  });

  app.listen(PORT, () => {
    logger.info("Server", `Running at http://localhost:${PORT}/api/v1`);
  });
}

start().catch((err) => logger.error("Server", "Fatal startup error", String(err)));
