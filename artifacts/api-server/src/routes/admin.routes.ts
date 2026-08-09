import { Router, type IRouter } from "express";
import { authenticate, requireAdmin, type AuthRequest } from "../middlewares/auth.middleware";
import { User } from "../models/User";
import { Order } from "../models/Order";
import { Product } from "../models/Product";
import { Category } from "../models/Category";
import { Coupon } from "../models/Coupon";
import { Banner, type BannerType } from "../models/Banner";
import { StoreSettings } from "../models/StoreSettings";
import { AdminNotification } from "../models/AdminNotification";
import mongoose from "mongoose";

const router: IRouter = Router();

function formatUser(u: InstanceType<typeof User>) {
  return {
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    phone: u.phone ?? null,
    avatar: u.avatar ?? null,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
  };
}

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

function formatProduct(p: InstanceType<typeof Product>) {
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
    images: p.images,
    rating: p.rating,
    reviewCount: p.reviewCount,
    reviews: [],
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

function formatBanner(b: InstanceType<typeof Banner>) {
  return {
    id: b._id.toString(),
    name: b.name,
    type: b.type,
    title: b.title,
    subtitle: b.subtitle ?? null,
    image: b.image,
    link: b.link ?? null,
    isActive: b.isActive,
    sortOrder: b.sortOrder,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  };
}

function formatNotification(n: InstanceType<typeof AdminNotification>) {
  return { id: n._id.toString(), type: n.type, title: n.title, message: n.message, isRead: n.isRead, createdAt: n.createdAt };
}

// GET /admin/dashboard
router.get("/admin/dashboard", authenticate, requireAdmin, async (_req, res): Promise<void> => {
  const [totalUsers, totalOrders, totalProducts, totalCategories, revenueAgg, recentOrders, recentUsers, topProducts, lowStockProducts, ordersByStatus, revenueByMonth] =
    await Promise.all([
      User.countDocuments({ role: "customer" }),
      Order.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Category.countDocuments({ isActive: true }),
      Order.aggregate([
        { $match: { paymentStatus: "paid" } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(5),
      User.find({ role: "customer" }).sort({ createdAt: -1 }).limit(5),
      Product.find({ isActive: true }).sort({ soldCount: -1 }).limit(5),
      Product.find({ isActive: true, stock: { $lte: 10 } }).sort({ stock: 1 }).limit(10),
      Order.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $project: { status: "$_id", count: 1, _id: 0 } },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: "paid" } },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            revenue: { $sum: "$total" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": -1, "_id.month": -1 } },
        { $limit: 12 },
        {
          $project: {
            _id: 0,
            month: {
              $concat: [
                { $toString: "$_id.year" },
                "-",
                { $cond: [{ $lt: ["$_id.month", 10] }, { $concat: ["0", { $toString: "$_id.month" }] }, { $toString: "$_id.month" }] },
              ],
            },
            revenue: 1,
            orders: 1,
          },
        },
      ]),
    ]);

  res.json({
    totalRevenue: revenueAgg[0]?.total ?? 0,
    totalOrders,
    totalUsers,
    totalProducts,
    totalCategories,
    totalCustomers: totalUsers,
    pendingOrders: ordersByStatus.find((item) => item.status === "pending")?.count ?? 0,
    deliveredOrders: ordersByStatus.find((item) => item.status === "delivered")?.count ?? 0,
    cancelledOrders: ordersByStatus.find((item) => item.status === "cancelled")?.count ?? 0,
    recentOrders: recentOrders.map(formatOrder),
    recentCustomers: recentUsers.map(formatUser),
    topProducts: topProducts.map(formatProduct),
    lowStockProducts: lowStockProducts.map(formatProduct),
    revenueByMonth: revenueByMonth.reverse(),
    ordersByStatus,
  });
});

router.get("/admin/orders/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const order = await Order.findById(req.params["id"]);
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(formatOrder(order));
});

router.get("/admin/inventory", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const threshold = Math.min(1000, Math.max(0, Number(req.query["threshold"] ?? 10)));
  const [lowStock, outOfStock] = await Promise.all([
    Product.find({ isActive: true, stock: { $gt: 0, $lte: threshold } }).sort({ stock: 1 }),
    Product.find({ isActive: true, stock: 0 }).sort({ name: 1 }),
  ]);
  res.json({ threshold, lowStock: lowStock.map(formatProduct), outOfStock: outOfStock.map(formatProduct) });
});

router.get("/admin/analytics", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const period = String(req.query["period"] ?? "monthly");
  const days = period === "daily" ? 1 : period === "weekly" ? 7 : 30;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const [sales, revenue, orderAnalytics, productAnalytics] = await Promise.all([
    Order.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, orders: { $sum: 1 }, revenue: { $sum: "$total" } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: "$_id", orders: 1, revenue: 1 } },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, paymentStatus: "paid" } },
      { $group: { _id: null, revenue: { $sum: "$total" }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: "$status", count: { $sum: 1 } } }, { $project: { _id: 0, status: "$_id", count: 1 } }]),
    Product.find({ isActive: true }).sort({ soldCount: -1 }).limit(20).then((items) => items.map(formatProduct)),
  ]);
  res.json({ period, sales, revenue: revenue[0] ?? { revenue: 0, orders: 0 }, orders: orderAnalytics, products: productAnalytics });
});

router.get("/admin/banners", authenticate, requireAdmin, async (_req, res): Promise<void> => {
  const banners = await Banner.find().sort({ type: 1, sortOrder: 1, createdAt: -1 });
  res.json(banners.map(formatBanner));
});

router.post("/admin/banners", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const { name, type, title, subtitle, image, link, isActive, sortOrder } = req.body;
  if (!name || !title || !image || !["homepage", "offer", "hero"].includes(type)) { res.status(400).json({ error: "Name, valid type, title, and image are required" }); return; }
  const banner = await Banner.create({ name, type, title, subtitle, image, link, isActive, sortOrder });
  res.status(201).json(formatBanner(banner));
});

router.patch("/admin/banners/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const allowed = ["name", "type", "title", "subtitle", "image", "link", "isActive", "sortOrder"];
  const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  const banner = await Banner.findByIdAndUpdate(req.params["id"], update, { new: true });
  if (!banner) { res.status(404).json({ error: "Banner not found" }); return; }
  res.json(formatBanner(banner));
});

router.delete("/admin/banners/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  await Banner.findByIdAndDelete(req.params["id"]);
  res.sendStatus(204);
});

router.get("/admin/reviews", authenticate, requireAdmin, async (_req, res): Promise<void> => {
  const products = await Product.find({ "reviews.0": { $exists: true } }).sort({ updatedAt: -1 });
  const reviews = products.flatMap((product) => product.reviews.map((review) => ({
    id: review._id?.toString() ?? "",
    productId: product._id.toString(),
    productName: product.name,
    userId: review.userId.toString(),
    userName: review.userName,
    rating: review.rating,
    comment: review.comment,
    isHidden: Boolean(review.isHidden),
    createdAt: review.createdAt,
  })));
  res.json(reviews);
});

router.patch("/admin/reviews/:productId/:reviewId", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const product = await Product.findById(req.params["productId"]);
  const reviewId = String(req.params["reviewId"]);
  const review = product?.reviews.id(reviewId);
  if (!product || !review) { res.status(404).json({ error: "Review not found" }); return; }
  if (typeof req.body.isHidden === "boolean") review.isHidden = req.body.isHidden;
  await product.save();
  res.json({ id: review._id?.toString(), isHidden: review.isHidden });
});

router.delete("/admin/reviews/:productId/:reviewId", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const product = await Product.findById(req.params["productId"]);
  const reviewId = String(req.params["reviewId"]);
  const review = product?.reviews.id(reviewId);
  if (!product || !review) { res.status(404).json({ error: "Review not found" }); return; }
  review.deleteOne();
  product.reviewCount = product.reviews.length;
  product.rating = product.reviews.length ? product.reviews.reduce((sum, item) => sum + item.rating, 0) / product.reviews.length : 0;
  await product.save();
  res.sendStatus(204);
});

router.get("/admin/notifications", authenticate, requireAdmin, async (_req, res): Promise<void> => {
  const notifications = await AdminNotification.find().sort({ createdAt: -1 }).limit(50);
  res.json(notifications.map(formatNotification));
});

router.patch("/admin/notifications/:id/read", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const notification = await AdminNotification.findByIdAndUpdate(req.params["id"], { isRead: true }, { new: true });
  if (!notification) { res.status(404).json({ error: "Notification not found" }); return; }
  res.json(formatNotification(notification));
});

router.get("/admin/settings", authenticate, requireAdmin, async (_req, res): Promise<void> => {
  const settings = await StoreSettings.findOneAndUpdate({ key: "default" }, { $setOnInsert: { key: "default" } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  res.json(settings);
});

router.patch("/admin/settings", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const allowed = ["storeName", "logo", "contactEmail", "contactPhone", "deliveryCharges", "freeDeliveryThreshold", "taxRate", "currency", "paymentMethods"];
  const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  const settings = await StoreSettings.findOneAndUpdate({ key: "default" }, { $set: update, $setOnInsert: { key: "default" } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  res.json(settings);
});

// GET /admin/users
router.get("/admin/users", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const page = Math.max(1, Number(req.query["page"] ?? 1));
  const limit = Math.min(100, Math.max(1, Number(req.query["limit"] ?? 20)));
  const skip = (page - 1) * limit;
  const search = req.query["search"] ? String(req.query["search"]) : undefined;
  const filter: Record<string, unknown> = {};
  if (search) filter["$or"] = [{ name: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }];

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({
    users: users.map(formatUser),
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  });
});

// GET /admin/users/:id
router.get("/admin/users/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const user = await User.findById(req.params["id"]);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(formatUser(user));
});

// PATCH /admin/users/:id
router.patch("/admin/users/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const { role, isActive } = req.body;
  const update: Record<string, unknown> = {};
  if (role !== undefined) update["role"] = role;
  if (isActive !== undefined) update["isActive"] = isActive;
  const user = await User.findByIdAndUpdate(req.params["id"], update, { new: true });
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(formatUser(user));
});

// DELETE /admin/users/:id
router.delete("/admin/users/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  await User.findByIdAndDelete(req.params["id"]);
  res.sendStatus(204);
});

// GET /admin/orders
router.get("/admin/orders", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const page = Math.max(1, Number(req.query["page"] ?? 1));
  const limit = Math.min(100, Math.max(1, Number(req.query["limit"] ?? 20)));
  const skip = (page - 1) * limit;
  const filter: Record<string, unknown> = {};
  if (req.query["status"]) filter["status"] = req.query["status"];
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({
    orders: orders.map(formatOrder),
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  });
});

export default router;
