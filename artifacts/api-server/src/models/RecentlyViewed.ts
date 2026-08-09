import mongoose, { Document, Schema } from "mongoose";

export interface IRecentlyViewed extends Document {
  userId: mongoose.Types.ObjectId;
  productIds: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const recentlyViewedSchema = new Schema<IRecentlyViewed>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    productIds: [{ type: Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true }
);

export const RecentlyViewed = mongoose.model<IRecentlyViewed>("RecentlyViewed", recentlyViewedSchema);
