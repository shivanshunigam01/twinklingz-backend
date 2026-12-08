import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { connectDb } from "./config/db.js";
import { configureCloudinary } from "./config/cloudinary.js";
import { isRazorpayConfigured, razorpayKeyHint } from "./config/razorpay.js";
import { isDevOneRupeePricing } from "./lib/devPricing.js";
import { createRazorpayOrder } from "./utils/razorpayPayment.js";
import { requireAdmin } from "./middleware/auth.js";
import { asyncHandler, errorHandler } from "./middleware/errorHandler.js";

// Always prefer backend/.env over stale PM2/shell env (common VPS cause of bad Razorpay keys).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env"), override: true });

import authRoutes from "./routes/auth.js";
import customerAuth from "./routes/customerAuth.js";
import reviewsPublic from "./routes/reviewsPublic.js";
import publicProducts from "./routes/publicProducts.js";
import publicSettings from "./routes/publicSettings.js";
import submissions from "./routes/submissions.js";
import ordersPublic from "./routes/ordersPublic.js";
import razorpayCheckout from "./routes/razorpayCheckout.js";
import publicLlms from "./routes/publicLlms.js";

import adminProducts from "./routes/admin/products.js";
import adminOrders from "./routes/admin/orders.js";
import adminSubmissions from "./routes/admin/submissions.js";
import adminSettings from "./routes/admin/settings.js";
import adminReports from "./routes/admin/reports.js";
import adminReviews from "./routes/admin/reviews.js";

const app = express();
const port = Number(process.env.PORT) || 5000;

const clientUrls = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const isDev = process.env.NODE_ENV !== "production";
const localDevOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const twinklingzStorefrontOrigin = /^https:\/\/(www\.)?twinklingz\.com$/;

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (
        clientUrls.includes(origin) ||
        twinklingzStorefrontOrigin.test(origin) ||
        (isDev && localDevOrigin.test(origin))
      ) {
        callback(null, origin);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use(morgan("dev"));
app.use(express.json({ limit: "2mb" }));

configureCloudinary();

function healthPayload() {
  return { ok: true, service: "twinklingz-api" };
}

app.get("/", (_req, res) => {
  res.json(healthPayload());
});

app.get("/api/health", (_req, res) => {
  res.json(healthPayload());
});

app.get(
  "/api/health/payments",
  asyncHandler(async (_req, res) => {
    const razorpayConfigured = isRazorpayConfigured();
    let canCreateRazorpayOrder = false;
    let razorpayError = null;
    if (razorpayConfigured) {
      try {
        await createRazorpayOrder({
          amount: 100,
          currency: "INR",
          receipt: `health${Date.now()}`.slice(0, 40),
        });
        canCreateRazorpayOrder = true;
      } catch (err) {
        razorpayError = err instanceof Error ? err.message : String(err);
      }
    }
    res.json({
      ok: razorpayConfigured && canCreateRazorpayOrder,
      razorpayConfigured,
      canCreateRazorpayOrder,
      razorpayError,
      razorpay: razorpayKeyHint(),
    });
  }),
);

app.use("/api/auth", authRoutes);
app.use("/api/customer", customerAuth);
app.use("/api", reviewsPublic);
app.use("/api/products", publicProducts);
app.use("/api", publicLlms);
app.use("/api/settings", publicSettings);
app.use("/api/submissions", submissions);
app.use("/api/orders", ordersPublic);
app.use("/api", razorpayCheckout);

app.use("/api/admin/products", requireAdmin, adminProducts);
app.use("/api/admin/orders", requireAdmin, adminOrders);
app.use("/api/admin/submissions", requireAdmin, adminSubmissions);
app.use("/api/admin/settings", requireAdmin, adminSettings);
app.use("/api/admin/reports", requireAdmin, adminReports);
app.use("/api/admin/reviews", requireAdmin, adminReviews);

app.use((req, res) => {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    service: "twinklingz-api",
  });
});

app.use(errorHandler);

app.listen(port, "0.0.0.0", () => {
  console.log(`[api] Twinklingz backend listening on http://0.0.0.0:${port}`);
  const rp = razorpayKeyHint();
  if (rp) {
    console.log(`[api] Razorpay keys loaded (${rp.mode}, ${rp.keyIdPrefix}…)`);
  } else {
    console.warn("[api] Razorpay NOT configured — set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env");
  }
  if (isDevOneRupeePricing()) {
    console.warn("[api] DEV_ONE_RUPEE_CHECKOUT=true — all product API prices and orders use ₹1 per item");
  }
});

connectDb().catch((err) => {
  console.error("[api] MongoDB connection failed:", err.message);
  console.error("[api] API is up for /api/health; DB routes will fail until MongoDB is reachable.");
});
