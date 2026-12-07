import "reflect-metadata";
import { createDatabase } from "../database";
import { createApp } from "./app";

async function main(): Promise<void> {
  const database = createDatabase(process.env.DATABASE_PATH || "monolith.sqlite");
  await database.sync();
  const port = Number(process.env.PORT || 3000);
  const server = createApp(database).listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
  server.on("error", error => {
    console.error(error);
    process.exitCode = 1;
    void database.close();
  });
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
