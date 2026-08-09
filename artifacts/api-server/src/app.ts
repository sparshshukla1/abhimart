import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { connectMongoDB } from "./lib/mongodb";
import { seedDatabaseIfEmpty } from "./scripts/seed";

const app: Express = express();

// Security headers and a small process-local request guard. Deployments should
// still place a shared rate limiter/WAF in front of multiple API replicas.
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

const requestBuckets = new Map<string, { count: number; resetAt: number }>();
app.use((req, res, next) => {
  if (!req.path.startsWith("/api")) {
    next();
    return;
  }
  const now = Date.now();
  const key = req.ip ?? "unknown";
  const bucket = requestBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    requestBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  bucket.count += 1;
  if (bucket.count > 180) {
    res.status(429).json({ error: "Too many requests. Try again shortly." });
    return;
  }
  next();
});

// Connect MongoDB on startup
connectMongoDB()
  .then(() => seedDatabaseIfEmpty())
  .catch((err) => {
    logger.error({ err }, "MongoDB connection failed");
  });

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

export default app;
