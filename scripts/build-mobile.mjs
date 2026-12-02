import { execSync } from "node:child_process";

const env = { ...process.env, CAPACITOR_BUILD: "true" };
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";

console.log("[mobile] Building Next.js static export (out/)...");
execSync(`${npmCmd} run build`, { stdio: "inherit", env });

console.log("[mobile] Syncing static assets into Android project...");
execSync(`${npxCmd} cap sync android`, { stdio: "inherit", env });

console.log("[mobile] Done. Android project is synced and ready.");
