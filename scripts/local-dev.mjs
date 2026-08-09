import { existsSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = resolve(root, ".env.local");

function parseEnvFile(filePath) {
  if (!existsSync(filePath)) return {};

  const values = {};
  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

const env = {
  ...parseEnvFile(envFile),
  ...process.env,
  API_PORT: process.env.API_PORT ?? "8080",
  WEB_PORT: process.env.WEB_PORT ?? "5173",
  BASE_PATH: process.env.BASE_PATH ?? "/",
};

if (!env.MONGODB_URI) {
  console.warn(
    "MONGODB_URI is not set. Copy .env.example to .env.local and add your MongoDB Atlas URI.",
  );
}

const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const children = [];

function start(name, args, extraEnv) {
  const child = spawn(pnpm, args, {
    cwd: root,
    env: { ...env, ...extraEnv },
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  children.push(child);
  child.on("exit", (code, signal) => {
    if (signal) {
      console.log(`${name} stopped (${signal}).`);
    } else if (code && code !== 0) {
      console.error(`${name} exited with code ${code}.`);
    }
  });
  return child;
}

start(
  "API server",
  ["--filter", "@abhimart/api", "run", "dev"],
  { PORT: env.API_PORT },
);
start(
  "AbhiMart web",
  ["--filter", "@abhimart/web", "run", "dev"],
  { PORT: env.WEB_PORT, BASE_PATH: env.BASE_PATH },
);

function stopAll() {
  for (const child of children) {
    if (!child.killed) child.kill("SIGTERM");
  }
}

process.on("SIGINT", () => {
  stopAll();
  process.exit(0);
});
process.on("SIGTERM", () => {
  stopAll();
  process.exit(0);
});

console.log(`\nAbhiMart local development is starting:`);
console.log(`Storefront: http://localhost:${env.WEB_PORT}`);
console.log(`API:        http://localhost:${env.API_PORT}/api`);
console.log(`Admin:      http://localhost:${env.WEB_PORT}/admin\n`);