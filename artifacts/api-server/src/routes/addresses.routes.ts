import { Router, type IRouter } from "express";
import { Address } from "../models/Address";
import { authenticate, type AuthRequest } from "../middlewares/auth.middleware";

const router: IRouter = Router();

function formatAddress(a: InstanceType<typeof Address>) {
  return {
    id: a._id.toString(),
    userId: a.userId.toString(),
    fullName: a.fullName,
    phone: a.phone,
    street: a.street,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
    country: a.country,
    isDefault: a.isDefault,
    type: a.type,
  };
}

// GET /addresses
router.get("/addresses", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const addresses = await Address.find({ userId: req.user!.id }).sort({ isDefault: -1, createdAt: -1 });
  res.json(addresses.map(formatAddress));
});

// POST /addresses
router.post("/addresses", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const { fullName, phone, street, city, state, pincode, country, isDefault, type } = req.body;
  if (!fullName || !phone || !street || !city || !state || !pincode) {
    res.status(400).json({ error: "All address fields are required" });
    return;
  }
  if (isDefault) {
    await Address.updateMany({ userId: req.user!.id }, { isDefault: false });
  }
  const address = await Address.create({
    userId: req.user!.id, fullName, phone, street, city, state, pincode,
    country: country ?? "India", isDefault: isDefault ?? false, type: type ?? "home",
  });
  res.status(201).json(formatAddress(address));
});

// PATCH /addresses/:id
router.patch("/addresses/:id", authenticate, async (req: AuthRequest, res): Promise<void> => {
  const update = { ...req.body };
  if (update.isDefault) {
    await Address.updateMany({ userId: req.user!.id }, { isDefault: false });
  }
  const address = await Address.findOneAndUpdate(
    { _id: req.params["id"], userId: req.user!.id },
    update,
    { new: true }
  );
  if (!address) {
    res.status(404).json({ error: "Address not found" });
    return;
  }
  res.json(formatAddress(address));
});

// DELETE /addresses/:id
router.delete("/addresses/:id", authenticate, async (req: AuthRequest, res): Promise<void> => {
  await Address.findOneAndDelete({ _id: req.params["id"], userId: req.user!.id });
  res.sendStatus(204);
});

export default router;
