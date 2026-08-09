import { Router, type IRouter } from "express";
import { Cart } from "../models/Cart";
import { Product } from "../models/Product";
import { authenticate, type AuthRequest } from "../middlewares/auth.middleware";

const router: IRouter = Router();

async function getPopulatedCart(userId: string) {
  const cart = await Cart.findOne({ userId }).populate("items.productId");
  if (!cart) {
    return {
      id: `cart_${userId}`,
      userId,
      items: [],
      subtotal: 0,
      itemCount: 0,
    };
  }
  const items = cart.items.map((item) => {
    const p = item.productId as unknown as Record<string, unknown>;
    return {
      productId: (p._id as { toString(): string }).toString(),
      product: {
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
      },
      quantity: item.quantity,
      price: item.price,
    };
  });
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return {
    id: cart._id.toString(),
    userId: cart.userId.toString(),
    items,
    subtotal,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
  };
}

// GET /cart
router.get("/cart", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const cart = await getPopulatedCart(req.user!.id);
  res.json(cart);
});

// POST /cart
router.post("/cart", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { productId, quantity } = req.body;
  if (!productId || !quantity) {
    res.status(400).json({ error: "productId and quantity are required" });
    return;
  }
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  if (product.stock < quantity) {
    res.status(400).json({ error: "Insufficient stock" });
    return;
  }
  let cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart) {
    cart = await Cart.create({ userId: req.user!.id, items: [] });
  }
  const existingIdx = cart.items.findIndex(
    (i) => i.productId.toString() === productId
  );
  const price = product.discountPrice ?? product.price;
  if (existingIdx >= 0) {
    cart.items[existingIdx].quantity += Number(quantity);
    cart.items[existingIdx].price = price;
  } else {
    cart.items.push({ productId, quantity: Number(quantity), price } as typeof cart.items[0]);
  }
  await cart.save();
  res.json(await getPopulatedCart(req.user!.id));
});

// PATCH /cart/:productId
router.patch("/cart/:productId", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) {
    res.status(400).json({ error: "Quantity must be at least 1" });
    return;
  }
  const cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart) {
    res.status(404).json({ error: "Cart not found" });
    return;
  }
  const idx = cart.items.findIndex(
    (i) => i.productId.toString() === req.params["productId"]
  );
  if (idx < 0) {
    res.status(404).json({ error: "Item not in cart" });
    return;
  }
  cart.items[idx].quantity = Number(quantity);
  await cart.save();
  res.json(await getPopulatedCart(req.user!.id));
});

// DELETE /cart/:productId
router.delete("/cart/:productId", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart) {
    res.status(404).json({ error: "Cart not found" });
    return;
  }
  cart.items = cart.items.filter(
    (i) => i.productId.toString() !== req.params["productId"]
  ) as typeof cart.items;
  await cart.save();
  res.json(await getPopulatedCart(req.user!.id));
});

// DELETE /cart
router.delete("/cart", authenticate, async (req: AuthRequest, res): Promise<void> => {
  await Cart.findOneAndUpdate({ userId: req.user!.id }, { items: [] });
  res.json(await getPopulatedCart(req.user!.id));
});

export default router;
