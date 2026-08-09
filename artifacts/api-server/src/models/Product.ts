import mongoose, { Document, Schema } from "mongoose";

export interface IReview {
  _id?: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  userName: string;
  rating: number;
  comment: string;
  createdAt: Date;
  isHidden?: boolean;
}

export interface IProduct extends Document {
  name: string;
  slug?: string;
  sku?: string;
  description: string;
  price: number;
  discountPrice?: number;
  category: string;
  categoryId: mongoose.Types.ObjectId;
  brand: string;
  stock: number;
  weight?: number;
  unit?: string;
  images: string[];
  image?: string;
  galleryImages?: string[];
  rating: number;
  reviewCount: number;
  reviews: mongoose.Types.DocumentArray<IReview>;
  deliveryTime: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isFlashSale: boolean;
  isActive: boolean;
  soldCount: number;
  createdAt: Date;
}

const reviewSchema = new Schema<IReview>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  isHidden: { type: Boolean, default: false },
});

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, index: true },
    sku: { type: String, trim: true, uppercase: true, index: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number },
    category: { type: String, required: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    brand: { type: String, required: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    weight: { type: Number, min: 0 },
    unit: { type: String, trim: true },
    images: [{ type: String }],
    image: { type: String },
    galleryImages: [{ type: String }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    reviews: [reviewSchema],
    deliveryTime: { type: String, default: "10-20 min" },
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isFlashSale: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", description: "text", brand: "text" });
productSchema.index({ categoryId: 1 });
productSchema.index({ isFeatured: 1 });

export const Product = mongoose.model<IProduct>("Product", productSchema);
