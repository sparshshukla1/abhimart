import mongoose, { Document, Schema } from "mongoose";

export type BannerType = "homepage" | "offer" | "hero";

export interface IBanner extends Document {
  name: string;
  type: BannerType;
  title: string;
  subtitle?: string;
  image: string;
  link?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<IBanner>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["homepage", "offer", "hero"], required: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true },
    image: { type: String, required: true },
    link: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Banner = mongoose.model<IBanner>("Banner", bannerSchema);