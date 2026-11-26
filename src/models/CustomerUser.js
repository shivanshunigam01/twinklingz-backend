import mongoose from "mongoose";

const savedShippingSchema = new mongoose.Schema(
  {
    address: { type: String, trim: true, default: "" },
    landmark: { type: String, trim: true, default: "" },
    locality: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    pinCode: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const customerUserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, trim: true, default: "" },
    savedShipping: { type: savedShippingSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export const CustomerUser =
  mongoose.models.CustomerUser || mongoose.model("CustomerUser", customerUserSchema);
