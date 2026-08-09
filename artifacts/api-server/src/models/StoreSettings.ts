import mongoose, { Document, Schema } from "mongoose";

export interface IStoreSettings extends Document {
  key: string;
  storeName: string;
  logo?: string;
  contactEmail?: string;
  contactPhone?: string;
  deliveryCharges: number;
  freeDeliveryThreshold: number;
  taxRate: number;
  currency: string;
  paymentMethods: string[];
  updatedAt: Date;
}

const storeSettingsSchema = new Schema<IStoreSettings>(
  {
    key: { type: String, unique: true, default: "default" },
    storeName: { type: String, default: "AbhiMart" },
    logo: { type: String },
    contactEmail: { type: String },
    contactPhone: { type: String },
    deliveryCharges: { type: Number, default: 40, min: 0 },
    freeDeliveryThreshold: { type: Number, default: 499, min: 0 },
    taxRate: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "INR" },
    paymentMethods: { type: [String], default: ["cod", "cashfree_upi"] },
  },
  { timestamps: true },
);

export const StoreSettings = mongoose.model<IStoreSettings>("StoreSettings", storeSettingsSchema);