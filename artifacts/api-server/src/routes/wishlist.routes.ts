import { Router, type IRouter } from "express";
import { Wishlist } from "../models/Wishlist";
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

async function getPopulatedWishlist(userId: string) {
  const wishlist = await Wishlist.findOne({ userId }).populate("productIds");
  if (!wishlist) {
    return { id: `wish_${userId}`, userId, products: [] };
  }
  return {
    id: wishlist._id.toString(),
    userId: wishlist.userId.toString(),
    products: (wishlist.productIds as unknown as Record<string, unknown>[]).map(formatProduct),
  };
}

// GET /wishlist
router.get("/wishlist", authenticate, async (req: AuthRequest, res): Promise<void> => {
  res.json(await getPopulatedWishlist(req.user!.id));
});

// POST /wishlist
router.post("/wishlist", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { productId } = req.body;
  if (!productId) {
    res.status(400).json({ error: "productId is required" });
    return;
  }
  let wishlist = await Wishlist.findOne({ userId: req.user!.id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ userId: req.user!.id, productIds: [] });
  }
  if (!wishlist.productIds.some((id) => id.toString() === productId)) {
    wishlist.productIds.push(productId);
    await wishlist.save();
  }
  res.json(await getPopulatedWishlist(req.user!.id));
});

// DELETE /wishlist/:productId
router.delete("/wishlist/:productId", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const wishlist = await Wishlist.findOne({ userId: req.user!.id });
  if (wishlist) {
    wishlist.productIds = wishlist.productIds.filter(
      (id) => id.toString() !== req.params["productId"]
    ) as typeof wishlist.productIds;
    await wishlist.save();
  }
  res.json(await getPopulatedWishlist(req.user!.id));
});

export default router;
