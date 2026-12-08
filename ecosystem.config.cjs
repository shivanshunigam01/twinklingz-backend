/** PM2: from repo root run `pm2 start ecosystem.config.cjs` */
const path = require("path");
const dotenv = require("dotenv");

// Load .env into this config process, then pass critical vars into the app env
// so PM2 doesn't keep stale RAZORPAY_* from a previous start.
dotenv.config({ path: path.join(__dirname, ".env"), override: true });

const port = Number(process.env.PORT) || 5010;

module.exports = {
  apps: [
    {
      name: "twinklingz-api",
      cwd: __dirname,
      script: "src/index.js",
      interpreter: "node",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "400M",
      env: {
        NODE_ENV: "production",
        // Must match nginx proxy_pass (this VPS uses 5010 — port 5000 is other apps)
        PORT: String(port),
        RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || "",
        RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || "",
        MONGODB_URI: process.env.MONGODB_URI || "",
        MONGODB_USER: process.env.MONGODB_USER || "",
        MONGODB_PASSWORD: process.env.MONGODB_PASSWORD || "",
        MONGODB_HOST: process.env.MONGODB_HOST || "",
        MONGODB_DB: process.env.MONGODB_DB || "",
        JWT_SECRET: process.env.JWT_SECRET || "",
        CLIENT_URL: process.env.CLIENT_URL || "",
        STOREFRONT_URL: process.env.STOREFRONT_URL || "",
        CLOUDINARY_URL: process.env.CLOUDINARY_URL || "",
        CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
        CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
        CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
        CLOUDINARY_FOLDER: process.env.CLOUDINARY_FOLDER || "",
        SMTP_HOST: process.env.SMTP_HOST || "",
        SMTP_PORT: process.env.SMTP_PORT || "",
        SMTP_SECURE: process.env.SMTP_SECURE || "",
        SMTP_USER: process.env.SMTP_USER || "",
        SMTP_PASS: process.env.SMTP_PASS || "",
        SMTP_FROM: process.env.SMTP_FROM || "",
      },
    },
  ],
};
