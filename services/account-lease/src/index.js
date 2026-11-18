import { readFileSync } from "node:fs";
import { createLeaseServer } from "./server.js";

const accounts = JSON.parse(readFileSync(new URL("../accounts.json", import.meta.url), "utf8")).accounts;
const port = Number(process.env.LEASE_PORT || 8790);
const server = createLeaseServer({
  accounts,
  ttlMs: Number(process.env.LEASE_TTL_MS || 90_000),
  token: process.env.LEASE_TOKEN || "",
  cors: process.env.LEASE_CORS || "*",
});
server.listen(port, "0.0.0.0", () => {
  console.log(JSON.stringify({ msg: "lease_listen", port, accounts: accounts.length }));
});
