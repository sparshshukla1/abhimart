import { Router, type IRouter } from "express";
import { RecentlyViewed } from "../models/RecentlyViewed";
import { authenticate, type AuthRequest } from "../middlewares/auth.middleware";

const router: IRouter = Router();

function formatProduct(p: Record<string, unknown>) {
  return {
    id: (p._id as { toString(): string }).toString(),
    name: p.name,
    description: p.description,
    price: p.price,
    discountPrice: (p.discountPrice as number | null) ?? null,
    category: p.category,
    categoryId: (p.categoryId as { toString(): string }).toString(),
    brand: p.brand,
    stock: p.stock,
    images: p.images,
    rating: p.rating,
    reviewCount: p.reviewCount,
    reviews: [],
    deliveryTime: p.deliveryTime,
    isFeatured: p.isFeatured,
    isActive: p.isActive,
    createdAt: p.createdAt,
  };
}

// GET /recently-viewed
router.get("/recently-viewed", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const rv = await RecentlyViewed.findOne({ userId: req.user!.id }).populate("productIds");
  if (!rv) {
    res.json([]);
    return;
  }
  const products = (rv.productIds as unknown as Record<string, unknown>[])
    .slice(-10)
    .reverse()
    .map(formatProduct);
  res.json(products);
});

// POST /recently-viewed
router.post("/recently-viewed", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { productId } = req.body;
  if (!productId) {
    res.status(400).json({ error: "productId is required" });
    return;
  }
  let rv = await RecentlyViewed.findOne({ userId: req.user!.id });
  if (!rv) {
    rv = await RecentlyViewed.create({ userId: req.user!.id, productIds: [] });
  }
  // Remove if already exists, then push to end
  rv.productIds = rv.productIds.filter((id) => id.toString() !== productId) as typeof rv.productIds;
  rv.productIds.push(productId);
  // Keep only last 20
  if (rv.productIds.length > 20) {
    rv.productIds = rv.productIds.slice(-20) as typeof rv.productIds;
  }
  await rv.save();
  res.json({ message: "Added to recently viewed" });
});

export default router;
