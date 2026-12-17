import { Router } from "express";
import multer from "multer";
import { Product } from "../../models/Product.js";
import { isCloudinaryConfigured } from "../../config/cloudinary.js";
import { uploadBufferToCloudinary } from "../../lib/cloudinaryUpload.js";
import { slugify } from "../../utils/slugify.js";
import { asyncHandler } from "../../middleware/errorHandler.js";
import { applyImageFields, isCloudinaryUrl } from "../../lib/productImages.js";

const ALLOWED_FIELDS = [
  "name",
  "sku",
  "slug",
  "category",
  "description",
  "price",
  "mrp",
  "badge",
  "rating",
  "reviews",
  "image",
  "altImage",
  "images",
  "inStock",
  "featured",
  "published",
];

function pickProductBody(body) {
  const data = {};
  for (const key of ALLOWED_FIELDS) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (Array.isArray(data.images)) {
    data.images = data.images.filter(isCloudinaryUrl);
  }
  if (data.image && !isCloudinaryUrl(data.image)) delete data.image;
  if (data.altImage && !isCloudinaryUrl(data.altImage)) delete data.altImage;
  return data;
}

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || "").trim();
    const category = String(req.query.category || "").trim();
    const filter = {};

    if (q) {
      filter.$or = [
        { name: new RegExp(q, "i") },
        { sku: new RegExp(q, "i") },
        { slug: new RegExp(q, "i") },
      ];
    }
    if (category) {
      filter.category = category;
    }

    const priceMin = Number.parseFloat(String(req.query.priceMin ?? ""));
    const priceMax = Number.parseFloat(String(req.query.priceMax ?? ""));
    if (Number.isFinite(priceMin) || Number.isFinite(priceMax)) {
      filter.price = {};
      if (Number.isFinite(priceMin) && priceMin >= 0) filter.price.$gte = priceMin;
      if (Number.isFinite(priceMax) && priceMax >= 0) filter.price.$lte = priceMax;
      if (!Object.keys(filter.price).length) delete filter.price;
    }

    const sortKey = String(req.query.sort || "newest").trim().toLowerCase();
    const sortMap = {
      newest: { updatedAt: -1 },
      oldest: { updatedAt: 1 },
      price_asc: { price: 1, updatedAt: -1 },
      price_desc: { price: -1, updatedAt: -1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 },
    };
    const sort = sortMap[sortKey] || sortMap.newest;

    const DEFAULT_LIMIT = 10;
    const MAX_LIMIT = 100;
    const page = Math.max(1, Number.parseInt(String(req.query.page || "1"), 10) || 1);
    const requestedLimit = Number.parseInt(String(req.query.limit || String(DEFAULT_LIMIT)), 10);
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.isFinite(requestedLimit) ? requestedLimit : DEFAULT_LIMIT));
    const skip = (page - 1) * limit;

    const [total, products] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter).sort(sort).skip(skip).limit(limit),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    res.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      filters: {
        q,
        category,
        priceMin: Number.isFinite(priceMin) ? priceMin : null,
        priceMax: Number.isFinite(priceMax) ? priceMax : null,
        sort: sortMap[sortKey] ? sortKey : "newest",
      },
    });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json({ product });
  }),
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = pickProductBody(req.body);
    if (!data.slug && data.name) data.slug = slugify(data.name);
    const product = await Product.create(data);
    applyImageFields(product);
    await product.save();
    res.status(201).json({ product });
  }),
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    Object.assign(product, pickProductBody(req.body));
    applyImageFields(product);
    await product.save();
    res.json({ product });
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json({ ok: true });
  }),
);

router.post(
  "/:id/images",
  upload.array("images", 10),
  asyncHandler(async (req, res) => {
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({ error: "Cloudinary is not configured" });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: "No images uploaded" });
    const urls = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const publicId = `${product.slug || product.sku}-${Date.now()}-${i + 1}`;
      const result = await uploadBufferToCloudinary(file.buffer, file.originalname, { publicId });
      urls.push(result.secure_url);
    }
    product.images = [...(product.images || []), ...urls];
    applyImageFields(product);
    await product.save();
    res.json({ product, uploaded: urls });
  }),
);

router.put(
  "/:id/images",
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    const { images, image, altImage } = req.body || {};
    if (!Array.isArray(images)) {
      return res.status(400).json({ error: "images array required" });
    }
    product.images = images.filter(isCloudinaryUrl);
    if (image && isCloudinaryUrl(image)) product.image = image;
    if (altImage && isCloudinaryUrl(altImage)) product.altImage = altImage;
    applyImageFields(product);
    await product.save();
    res.json({ product });
  }),
);

router.delete(
  "/:id/images/:index",
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    const index = Number.parseInt(req.params.index, 10);
    if (!Number.isFinite(index) || index < 0 || index >= (product.images?.length || 0)) {
      return res.status(400).json({ error: "Invalid image index" });
    }
    product.images = product.images.filter((_, i) => i !== index);
    applyImageFields(product);
    await product.save();
    res.json({ product });
  }),
);

export default router;
