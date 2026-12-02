import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const localAppData = process.env.LOCALAPPDATA ?? "";
const defaultJdk = path.join(localAppData, "AndroidTools", "jdk-21");
const defaultSdk = path.join(localAppData, "Android", "Sdk");

const env = { ...process.env };
if (!env.JAVA_HOME && fs.existsSync(defaultJdk)) {
  env.JAVA_HOME = defaultJdk;
}
if (!env.ANDROID_HOME && fs.existsSync(defaultSdk)) {
  env.ANDROID_HOME = defaultSdk;
}
if (env.JAVA_HOME) {
  env.PATH = `${path.join(env.JAVA_HOME, "bin")}${path.delimiter}${env.PATH ?? ""}`;
}

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const gradlewCmd = process.platform === "win32" ? "gradlew.bat" : "./gradlew";

console.log("[apk] Building Next.js static export and syncing Android assets...");
execSync(`${npmCmd} run build:mobile`, { stdio: "inherit", env });

console.log("[apk] Compiling Android APK...");
execSync(`${gradlewCmd} assembleDebug --no-daemon`, {
  stdio: "inherit",
  cwd: path.resolve("android"),
  env,
});

const apkPath = path.resolve("android/app/build/outputs/apk/debug/app-debug.apk");
console.log(`[apk] Selesai! File APK tersedia di: ${apkPath}`);
