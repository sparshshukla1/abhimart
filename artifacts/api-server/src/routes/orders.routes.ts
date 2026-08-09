import { Router, type IRouter } from "express";
import { Order } from "../models/Order";
import { Cart } from "../models/Cart";
import { Address } from "../models/Address";
import { Product } from "../models/Product";
import { Coupon } from "../models/Coupon";
import { AdminNotification } from "../models/AdminNotification";
import { authenticate, requireAdmin, type AuthRequest } from "../middlewares/auth.middleware";

const router: IRouter = Router();

function formatOrder(o: InstanceType<typeof Order>) {
  return {
    id: o._id.toString(),
    userId: o.userId.toString(),
    items: o.items.map((i) => ({
      productId: i.productId.toString(),
      name: i.name,
      image: i.image,
      quantity: i.quantity,
      price: i.price,
    })),
    shippingAddress: o.shippingAddress,
    subtotal: o.subtotal,
    shippingFee: o.shippingFee,
    discount: o.discount,
    total: o.total,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    cashfreeOrderId: o.cashfreeOrderId ?? null,
    couponCode: o.couponCode ?? null,
    estimatedDelivery: o.estimatedDelivery ?? null,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

// GET /orders
router.get("/orders", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const page = Math.max(1, Number(req.query["page"] ?? 1));
  const limit = Math.min(50, Math.max(1, Number(req.query["limit"] ?? 10)));
  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find({ userId: req.user!.id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments({ userId: req.user!.id }),
  ]);
  res.json({
    orders: orders.map(formatOrder),
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  });
});

// POST /orders
router.post("/orders", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { shippingAddressId, paymentMethod, couponCode, cashfreeOrderId } = req.body;
  if (!shippingAddressId || !paymentMethod) {
    res.status(400).json({ error: "Shipping address and payment method are required" });
    return;
  }

  const [cart, address] = await Promise.all([
    Cart.findOne({ userId: req.user!.id }).populate("items.productId"),
    Address.findOne({ _id: shippingAddressId, userId: req.user!.id }),
  ]);

  if (!cart || cart.items.length === 0) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }
  if (!address) {
    res.status(404).json({ error: "Address not found" });
    return;
  }

  const items = cart.items.map((item) => {
    const p = item.productId as unknown as Record<string, unknown>;
    return {
      productId: (p._id as { toString(): string }).toString(),
      name: p.name as string,
      image: ((p.images as string[]) ?? [])[0] ?? "",
      quantity: item.quantity,
      price: item.price,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingFee = subtotal >= 499 ? 0 : 40;
  let discount = 0;

  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
    if (coupon && subtotal >= coupon.minOrderAmount) {
      if (coupon.discountType === "percentage") {
        discount = (subtotal * coupon.discountValue) / 100;
        if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
      } else {
        discount = coupon.discountValue;
      }
      coupon.usedCount += 1;
      await coupon.save();
    }
  }

  const total = Math.max(0, subtotal + shippingFee - discount);
  const estimatedDelivery = new Date(Date.now() + 30 * 60 * 1000); // 30 min from now

  const order = await Order.create({
    userId: req.user!.id,
    items,
    shippingAddress: {
      fullName: address.fullName,
      phone: address.phone,
      street: address.street,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      country: address.country,
    },
    subtotal,
    shippingFee,
    discount,
    total,
    paymentMethod,
    paymentStatus: paymentMethod === "cod" ? "pending" : "pending",
    cashfreeOrderId,
    couponCode,
    estimatedDelivery,
    status: "pending",
  });

  // Update sold counts and clear cart
  await Promise.all([
    ...items.map((i) =>
      Product.findByIdAndUpdate(i.productId, {
        $inc: { soldCount: i.quantity, stock: -i.quantity },
      })
    ),
    Cart.findOneAndUpdate({ userId: req.user!.id }, { items: [] }),
  ]);

  await AdminNotification.create({
    type: "new_order",
    title: "New order received",
    message: `Order #${order._id.toString().slice(-8)} was placed for ₹${order.total.toFixed(2)}.`,
  });

  const lowStockProducts = await Product.find({
    _id: { $in: items.map((item) => item.productId) },
    stock: { $lte: 10 },
  }).select("name stock");
  if (lowStockProducts.length) {
    await AdminNotification.insertMany(
      lowStockProducts.map((product) => ({
        type: "low_stock" as const,
        title: product.stock === 0 ? "Product is out of stock" : "Low stock alert",
        message: `${product.name} has ${product.stock} unit${product.stock === 1 ? "" : "s"} remaining.`,
      })),
    );
  }

  res.status(201).json(formatOrder(order));
});

// GET /orders/:id
router.get("/orders/:id", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const order = await Order.findOne({ _id: req.params["id"], userId: req.user!.id });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(formatOrder(order));
});

// PATCH /orders/:id/status
router.patch("/orders/:id/status", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const { status } = req.body;
  const validStatuses = ["pending", "confirmed", "packed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }
  const order = await Order.findByIdAndUpdate(
    req.params["id"],
    { status, ...(status === "delivered" ? { paymentStatus: "paid" } : {}) },
    { new: true }
  );
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(formatOrder(order));
});

// GET /orders/:id/invoice
router.get("/orders/:id/invoice", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const order = await Order.findOne({ _id: req.params["id"], userId: req.user!.id });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const { User } = await import("../models/User");
  const user = await User.findById(req.user!.id);
  const invoiceNumber = `INV-${order._id.toString().slice(-8).toUpperCase()}`;
  res.json({
    orderId: order._id.toString(),
    invoiceNumber,
    user: user
      ? {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          phone: user.phone ?? null,
          avatar: user.avatar ?? null,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt,
        }
      : null,
    order: formatOrder(order),
    generatedAt: new Date(),
  });
});

export default router;
