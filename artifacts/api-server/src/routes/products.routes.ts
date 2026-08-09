import { Router } from "express";
import mongoose from "mongoose";
import { Product } from "../models/Product";
import { Category } from "../models/Category";
import { authenticate, requireAdmin, type AuthRequest } from "../middlewares/auth.middleware";

const router = Router();

function formatProduct(p: InstanceType<typeof Product>) {
  const images = p.images?.length ? p.images : p.image ? [p.image] : [];
  return {
    id: p._id.toString(),
    name: p.name,
    slug: p.slug ?? null,
    sku: p.sku ?? null,
    description: p.description,
    price: p.price,
    discountPrice: p.discountPrice ?? null,
    category: p.category,
    categoryId: p.categoryId.toString(),
    brand: p.brand,
    stock: p.stock,
    weight: p.weight ?? null,
    unit: p.unit ?? null,
    image: images[0] ?? null,
    images,
    galleryImages: p.galleryImages?.length ? p.galleryImages : images,
    rating: p.rating,
    reviewCount: p.reviewCount,
    reviews: p.reviews.map((r) => ({
      id: "",
      userId: r.userId.toString(),
      userName: r.userName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
    })),
    deliveryTime: p.deliveryTime,
    isFeatured: p.isFeatured,
    featured: p.isFeatured,
    bestSeller: p.isBestSeller,
    newArrival: p.isNewArrival,
    flashSale: p.isFlashSale,
    isActive: p.isActive,
    createdAt: p.createdAt,
  };
}

// GET /products
router.get("/products", async (req, res): Promise<void> => {
  const { search, category, page = 1, limit = 20, sort, minPrice, maxPrice } = req.query;

  const filter: Record<string, unknown> = { isActive: true };
  if (search) filter["$text"] = { $search: String(search) };
  if (category) {
    const categoryValue = String(category);
    const categoryDoc = await Category.findOne({
      $or: [
        { slug: categoryValue.toLowerCase() },
        ...(mongoose.isValidObjectId(categoryValue) ? [{ _id: categoryValue }] : []),
      ],
    }).select("_id");
    filter["categoryId"] = categoryDoc?._id ?? new mongoose.Types.ObjectId();
  }
  if (minPrice || maxPrice) {
    const priceFilter: Record<string, number> = {};
    if (minPrice) priceFilter["$gte"] = Number(minPrice);
    if (maxPrice) priceFilter["$lte"] = Number(maxPrice);
    filter["price"] = priceFilter;
  }

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1 },
    popularity: { soldCount: -1 },
    newest: { createdAt: -1 },
  };
  const sortQuery = sortMap[String(sort ?? "")] ?? { createdAt: -1 };

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortQuery).skip(skip).limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.json({
    products: products.map(formatProduct),
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// POST /products
router.post("/products", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const { name, description, price, discountPrice, categoryId, brand, stock, images, deliveryTime, isFeatured, isBestSeller, isNewArrival, isFlashSale, sku, weight, unit } = req.body;
  const cat = await Category.findById(categoryId);
  if (!cat) {
    res.status(400).json({ error: "Category not found" });
    return;
  }
  const product = await Product.create({
    name, description, price, discountPrice, categoryId,
    category: cat.name, brand, stock, images: images ?? [],
    deliveryTime: deliveryTime ?? "10-20 min",
    sku, weight, unit,
    isFeatured: isFeatured ?? false,
    isBestSeller: isBestSeller ?? false,
    isNewArrival: isNewArrival ?? false,
    isFlashSale: isFlashSale ?? false,
  });
  res.status(201).json(formatProduct(product));
});

// GET /products/featured
router.get("/products/featured", async (_req, res): Promise<void> => {
  const products = await Product.find({ isFeatured: true, isActive: true }).sort({ createdAt: -1 }).limit(20);
  res.json(products.map(formatProduct));
});

// GET /products/popular
router.get("/products/popular", async (_req, res): Promise<void> => {
  const products = await Product.find({ isActive: true }).sort({ rating: -1, reviewCount: -1 }).limit(20);
  res.json(products.map(formatProduct));
});

// GET /products/best-sellers
router.get("/products/best-sellers", async (_req, res): Promise<void> => {
  const products = await Product.find({ isBestSeller: true, isActive: true }).sort({ soldCount: -1 }).limit(30);
  res.json(products.map(formatProduct));
});

// GET /products/new-arrivals
router.get("/products/new-arrivals", async (_req, res): Promise<void> => {
  const products = await Product.find({ isNewArrival: true, isActive: true }).sort({ createdAt: -1 }).limit(25);
  res.json(products.map(formatProduct));
});

// GET /products/flash-sale
router.get("/products/flash-sale", async (_req, res): Promise<void> => {
  const products = await Product.find({ isFlashSale: true, isActive: true }).sort({ discountPrice: 1 }).limit(15);
  res.json(products.map(formatProduct));
});

// GET /products/:id
router.get("/products/:id", async (req, res): Promise<void> => {
  const product = await Product.findById(req.params["id"]);
  if (!product || !product.isActive) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(formatProduct(product));
});

// PATCH /products/:id
router.patch("/products/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const update = { ...req.body };
  if (update.categoryId) {
    const cat = await Category.findById(update.categoryId);
    if (cat) update.category = cat.name;
  }
  const product = await Product.findByIdAndUpdate(req.params["id"], update, { new: true });
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(formatProduct(product));
});

// DELETE /products/:id
router.delete("/products/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  await Product.findByIdAndDelete(req.params["id"]);
  res.sendStatus(204);
});

// GET /products/:id/related
router.get("/products/:id/related", async (req, res): Promise<void> => {
  const product = await Product.findById(req.params["id"]);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  const related = await Product.find({
    categoryId: product.categoryId,
    _id: { $ne: product._id },
    isActive: true,
  }).limit(8);
  res.json(related.map(formatProduct));
});

// POST /products/:id/reviews
router.post("/products/:id/reviews", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { rating, comment } = req.body;
  if (!rating || !comment) {
    res.status(400).json({ error: "Rating and comment are required" });
    return;
  }
  const product = await Product.findById(req.params["id"]);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  const review = {
    userId: req.user!.id,
    userName: req.user!.email.split("@")[0],
    rating: Number(rating),
    comment,
    createdAt: new Date(),
  };
  product.reviews.push(review as unknown as typeof product.reviews[0]);
  product.reviewCount = product.reviews.length;
  product.rating = product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length;
  await product.save();
  res.status(201).json(formatProduct(product));
});

export default router;
