import mongoose, { Document, Schema } from "mongoose";

export type AdminNotificationType = "new_order" | "low_stock" | "system";

export interface IAdminNotification extends Document {
  type: AdminNotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<IAdminNotification>(
  {
    type: { type: String, enum: ["new_order", "low_stock", "system"], required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const AdminNotification = mongoose.model<IAdminNotification>("AdminNotification", notificationSchema);