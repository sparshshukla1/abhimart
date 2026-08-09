import { Router, type IRouter } from "express";
import { Category } from "../models/Category";
import { Product } from "../models/Product";
import { authenticate, requireAdmin, type AuthRequest } from "../middlewares/auth.middleware";

const router: IRouter = Router();

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function formatCategory(cat: InstanceType<typeof Category>, productCount = 0) {
  return {
    id: cat._id.toString(),
    name: cat.name,
    slug: cat.slug,
    description: cat.description ?? null,
    image: cat.image ?? null,
    productCount,
    isActive: cat.isActive,
  };
}

// GET /categories
router.get("/categories", async (_req, res): Promise<void> => {
  const cats = await Category.find({ isActive: true }).sort({ name: 1 });
  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: "$categoryId", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  res.json(cats.map((c) => formatCategory(c, countMap.get(c._id.toString()) ?? 0)));
});

// POST /categories
router.post("/categories", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const { name, description, image } = req.body;
  if (!name) {
    res.status(400).json({ error: "Category name is required" });
    return;
  }
  const slug = slugify(name);
  const cat = await Category.create({ name, slug, description, image });
  res.status(201).json(formatCategory(cat));
});

// GET /categories/:id
router.get("/categories/:id", async (req, res): Promise<void> => {
  const cat = await Category.findById(req.params["id"]);
  if (!cat) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  const count = await Product.countDocuments({ categoryId: cat._id, isActive: true });
  res.json(formatCategory(cat, count));
});

// PATCH /categories/:id
router.patch("/categories/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const { name, description, image, isActive } = req.body;
  const update: Record<string, unknown> = {};
  if (name) { update["name"] = name; update["slug"] = slugify(name); }
  if (description !== undefined) update["description"] = description;
  if (image !== undefined) update["image"] = image;
  if (isActive !== undefined) update["isActive"] = isActive;
  const cat = await Category.findByIdAndUpdate(req.params["id"], update, { new: true });
  if (!cat) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  const count = await Product.countDocuments({ categoryId: cat._id, isActive: true });
  res.json(formatCategory(cat, count));
});

// DELETE /categories/:id
router.delete("/categories/:id", authenticate, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  await Category.findByIdAndDelete(req.params["id"]);
  res.sendStatus(204);
});

export default router;
