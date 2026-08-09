import { Router, type IRouter } from "express";
import { Coupon } from "../models/Coupon";
import { authenticate, requireAdmin, type AuthRequest } from "../middlewares/auth.middleware";

const router: IRouter = Router();

function formatCoupon(c: InstanceType<typeof Coupon>) {
  return {
    id: c._id.toString(),
    code: c.code,
    discountType: c.discountType,
    discountValue: c.discountValue,
    minOrderAmount: c.minOrderAmount,
    maxDiscount: c.maxDiscount ?? null,
    usageLimit: c.usageLimit ?? null,
    usedCount: c.usedCount,
    expiresAt: c.expiresAt ?? null,
    isActive: c.isActive,
  };
}

// GET /coupons
router.get("/coupons", authenticate, requireAdmin, async (_req, res): Promise<void> => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json(coupons.map(formatCoupon));
});

// POST /coupons
router.post("/coupons", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const { code, discountType, discountValue, minOrderAmount, maxDiscount, usageLimit, expiresAt } = req.body;
  if (!code || !discountType || !discountValue || minOrderAmount === undefined) {
    res.status(400).json({ error: "Missing required coupon fields" });
    return;
  }
  const coupon = await Coupon.create({
    code: code.toUpperCase(),
    discountType, discountValue, minOrderAmount,
    maxDiscount, usageLimit, expiresAt,
  });
  res.status(201).json(formatCoupon(coupon));
});

// DELETE /coupons/:id
router.patch("/coupons/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const allowed = ["code", "discountType", "discountValue", "minOrderAmount", "maxDiscount", "usageLimit", "expiresAt", "isActive"];
  const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if (update.code) update.code = String(update.code).toUpperCase();
  const coupon = await Coupon.findByIdAndUpdate(req.params["id"], update, { new: true, runValidators: true });
  if (!coupon) {
    res.status(404).json({ error: "Coupon not found" });
    return;
  }
  res.json(formatCoupon(coupon));
});

// DELETE /coupons/:id
router.delete("/coupons/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  await Coupon.findByIdAndDelete(req.params["id"]);
  res.sendStatus(204);
});

// POST /coupons/validate
router.post("/coupons/validate", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { code, cartTotal } = req.body;
  if (!code || cartTotal === undefined) {
    res.status(400).json({ error: "Code and cartTotal are required" });
    return;
  }
  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
  if (!coupon) {
    res.status(400).json({ error: "Invalid coupon code" });
    return;
  }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    res.status(400).json({ error: "Coupon has expired" });
    return;
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    res.status(400).json({ error: "Coupon usage limit reached" });
    return;
  }
  if (cartTotal < coupon.minOrderAmount) {
    res.status(400).json({ error: `Minimum order amount is ₹${coupon.minOrderAmount}` });
    return;
  }
  let discount = 0;
  if (coupon.discountType === "percentage") {
    discount = (cartTotal * coupon.discountValue) / 100;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  } else {
    discount = coupon.discountValue;
  }
  const finalTotal = Math.max(0, cartTotal - discount);
  res.json({ coupon: formatCoupon(coupon), discount, finalTotal });
});

export default router;
