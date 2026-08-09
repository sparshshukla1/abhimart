import { existsSync, unlinkSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const userAgent = process.env.npm_config_user_agent ?? "";

if (!userAgent.startsWith("pnpm/")) {
  console.error("This workspace must be installed with pnpm.");
  console.error("Run: corepack enable && pnpm install");
  process.exit(1);
}

for (const lockfile of ["package-lock.json", "yarn.lock"]) {
  const filePath = resolve(root, lockfile);
  if (existsSync(filePath)) {
    unlinkSync(filePath);
    console.log(`Removed unsupported lockfile: ${lockfile}`);
  }
}