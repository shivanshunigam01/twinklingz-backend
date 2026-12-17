/**
 * One-off import: Dec 17 WhatsApp jewellery drop → Cloudinary + MongoDB.
 * Images are manually matched per product (no cross-product mixing).
 *
 * Usage (from twinklingz-backend):
 *   node src/scripts/importWhatsappDropDec17.js
 *   node src/scripts/importWhatsappDropDec17.js --dry-run
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { configureCloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";
import { resolveMongoUri } from "../config/db.js";
import { Product } from "../models/Product.js";
import { slugify } from "../utils/slugify.js";
import { uploadBufferToCloudinary } from "../lib/cloudinaryUpload.js";
import { applyImageFields } from "../lib/productImages.js";

const dryRun = process.argv.includes("--dry-run");

const ZIP_DIR = path.resolve("../tmp-new-products");
const ATTACHED_DIR = path.resolve("../tmp-new-products/_mapped");

function img(...names) {
  return names.map((name) => {
    const inZip = path.join(ZIP_DIR, name);
    const inMapped = path.join(ATTACHED_DIR, name);
    if (fs.existsSync(inZip)) return inZip;
    if (fs.existsSync(inMapped)) return inMapped;
    throw new Error(`Missing image: ${name}`);
  });
}

/** Primary = attached curated shot first when present; then matching WhatsApp angles only. */
const PRODUCTS = [
  {
    sku: "EAR-FPURPLE-500",
    name: "Floral Purple Studs",
    category: "Earrings",
    price: 500,
    badge: "NEW",
    description:
      "Features a central floral cluster of pink marquise stones around a clear crystal, with purple baguette petals and pavé crystal borders.",
    files: img(
      "01-floral-purple-studs.jpg",
      "WhatsApp Image 2026-12-16 at 3.07.44 PM.jpeg",
    ),
  },
  {
    sku: "EAR-FLOWER-PNK-500",
    name: "Simple Flower Stud (Natural Pink)",
    category: "Earrings",
    price: 500,
    badge: "NEW",
    description:
      "Three-petal flower studs with a bright yellow center stone, natural pink baguette petals, and a clear pavé crystal border in gold-tone metal.",
    files: img(
      "02-simple-flower-natural-pink.jpg",
      "WhatsApp Image 2026-12-16 at 3.07.44 PM (1).jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.46 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.46 PM (1).jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.47 PM.jpeg",
    ),
  },
  {
    sku: "EAR-FLORAL-TURQ-500",
    name: "Floral Studs (Turquoise Outline)",
    category: "Earrings",
    price: 500,
    badge: "NEW",
    description:
      "Floral studs outlined in bright turquoise-blue micro-pavé, with a round pink center stone set in silver-toned metal.",
    files: img(
      "03-floral-studs-turquoise.jpg",
      "WhatsApp Image 2026-12-16 at 3.07.47 PM (1).jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.47 PM (2).jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.48 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.49 PM.jpeg",
    ),
  },
  {
    sku: "EAR-MULTI-500",
    name: "Multicolored Studs",
    category: "Earrings",
    price: 500,
    badge: "NEW",
    description:
      "Gold-toned floral cluster stud featuring a purple teardrop center stone surrounded by yellow, pink, green, and light pink pear-shaped stones with pavé crystal borders.",
    files: img(
      "04-multicolored-studs.jpg",
      "WhatsApp Image 2026-12-16 at 3.07.50 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.49 PM (1).jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.52 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.52 PM (1).jpeg",
    ),
  },
  {
    sku: "EAR-RAINBOW-500",
    name: "Rainbow Stone Earrings",
    category: "Earrings",
    price: 500,
    badge: "NEW",
    description:
      "Featuring an elegant and sparkling design with a rainbow of baguette stones and pavé crystal borders. They will complement your style both in everyday wear and on special occasions.",
    files: img(
      "05-rainbow-stone-earrings.jpg",
      "WhatsApp Image 2026-12-16 at 3.07.53 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.53 PM (1).jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.57 PM.jpeg",
    ),
  },
  {
    sku: "EAR-FLORAL-EMR-500",
    name: "Floral Studs (Emerald Center)",
    category: "Earrings",
    price: 500,
    badge: "NEW",
    description:
      "Gold-toned floral stud earrings featuring an oval emerald-green center stone surrounded by marquise-cut and pavé-set clear petals.",
    files: img(
      "06-floral-studs-emerald.jpg",
      "WhatsApp Image 2026-12-16 at 3.07.58 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.07.59 PM.jpeg",
    ),
  },
  {
    sku: "BRA-HEART-450",
    name: "Vintage Heart Bead Bracelet",
    category: "Bracelets",
    price: 450,
    badge: "NEW",
    description:
      "Gold-tone link chain bracelet featuring a central bezel-set heart with a pearlescent inlay.",
    files: img(
      "07-vintage-heart-bracelet.jpg",
      "WhatsApp Image 2026-12-16 at 3.08.04 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.08.05 PM.jpeg",
    ),
  },
  {
    sku: "EAR-HK-SILVER-470",
    name: "Hello Kitty Studs",
    category: "Earrings",
    price: 470,
    badge: "NEW",
    description:
      "Amazingly crafted in silver plated with brilliant brass crystals; an elegant, fun and sophisticated look for everyone.",
    files: img(
      "08-hello-kitty-silver.jpg",
      "WhatsApp Image 2026-12-16 at 3.08.00 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.08.02 PM.jpeg",
      "WhatsApp Image 2026-12-16 at 3.08.03 PM.jpeg",
    ),
  },
  {
    sku: "EAR-HK-GOLD-470",
    name: "Hello Kitty Studs (Golden)",
    category: "Earrings",
    price: 470,
    badge: "NEW",
    description:
      "Amazingly crafted in gold-tone with brilliant crystals; an elegant, fun and sophisticated look for everyone.",
    files: img(
      "09-hello-kitty-golden.jpg",
      "WhatsApp Image 2026-12-16 at 3.08.01 PM.jpeg",
    ),
  },
];

async function uniqueSlug(base) {
  let slug = slugify(base) || `product-${Date.now()}`;
  let n = 0;
  while (await Product.exists({ slug })) {
    n += 1;
    slug = `${slugify(base)}-${n}`;
  }
  return slug;
}

async function uploadImages(sku, files) {
  const urls = [];
  for (let i = 0; i < files.length; i++) {
    const filePath = files[i];
    const buffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const publicId = `${sku.toLowerCase()}-${Date.now()}-${i + 1}`;
    if (dryRun) {
      console.log(`  [dry-run] would upload ${fileName} → ${publicId}`);
      urls.push(`https://res.cloudinary.com/dry-run/${publicId}`);
      continue;
    }
    const result = await uploadBufferToCloudinary(buffer, fileName, { publicId });
    urls.push(result.secure_url);
    console.log(`  uploaded ${fileName}`);
  }
  return urls;
}

async function main() {
  if (!fs.existsSync(ZIP_DIR)) {
    throw new Error(`Zip extract folder missing: ${ZIP_DIR}`);
  }

  configureCloudinary();
  if (!dryRun && !isCloudinaryConfigured()) {
    throw new Error("Cloudinary is not configured in .env");
  }

  const uri = resolveMongoUri();
  if (!uri) throw new Error("MongoDB is not configured in .env");
  if (!dryRun) {
    mongoose.set("strictQuery", true);
    await mongoose.connect(uri);
    console.log("[import] Connected to MongoDB");
  }

  for (const item of PRODUCTS) {
    console.log(`\n→ ${item.name} (${item.sku}) — ${item.files.length} image(s)`);
    const existing = dryRun ? null : await Product.findOne({ sku: item.sku });
    const urls = await uploadImages(item.sku, item.files);

    if (dryRun) continue;

    if (existing) {
      existing.name = item.name;
      existing.category = item.category;
      existing.description = item.description;
      existing.price = item.price;
      existing.badge = item.badge;
      existing.images = urls;
      existing.published = true;
      existing.inStock = true;
      applyImageFields(existing);
      await existing.save();
      console.log(`  updated product ${existing._id}`);
    } else {
      const slug = await uniqueSlug(item.name);
      const product = await Product.create({
        sku: item.sku,
        slug,
        name: item.name,
        category: item.category,
        description: item.description,
        price: item.price,
        badge: item.badge,
        images: urls,
        published: true,
        inStock: true,
        featured: false,
        rating: 4.8,
        reviews: 0,
      });
      applyImageFields(product);
      await product.save();
      console.log(`  created product ${product._id} /${product.slug}`);
    }
  }

  if (!dryRun) await mongoose.disconnect();
  console.log(dryRun ? "\n[dry-run] done" : "\n[import] done — 9 products ready");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
