import { Router } from "express";
import { Product } from "../models/Product.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { normalizeProductImages } from "../lib/productImages.js";
import { getSiteDiscountPercent, publicPriceFields } from "../lib/promotions.js";

const router = Router();

function toPublicProduct(doc, percentOff) {
  const p = doc.toObject ? doc.toObject() : doc;
  const imgs = normalizeProductImages(p);
  const pricing = publicPriceFields(p.price, p.mrp, percentOff);
  return {
    id: p._id?.toString() ?? p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    category: p.category,
    description: p.description,
    price: pricing.price,
    mrp: pricing.mrp,
    badge: p.badge,
    rating: p.rating,
    reviews: p.reviews,
    image: imgs.image,
    altImage: imgs.altImage,
    images: imgs.images,
    inStock: p.inStock,
    featured: p.featured,
  };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = { published: true };
    if (req.query.category) filter.category = String(req.query.category);
    if (req.query.featured === "true") filter.featured = true;
    const [percentOff, products] = await Promise.all([
      getSiteDiscountPercent(),
      Product.find(filter).sort({ createdAt: -1 }),
    ]);
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    res.json({ products: products.map((p) => toPublicProduct(p, percentOff)) });
  }),
);

router.get(
  "/:slug",
  asyncHandler(async (req, res) => {
    const [percentOff, product] = await Promise.all([
      getSiteDiscountPercent(),
      Product.findOne({ slug: req.params.slug, published: true }),
    ]);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    res.json({ product: toPublicProduct(product, percentOff) });
  }),
);

export default router;
