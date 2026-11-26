import { Order } from "../models/Order.js";

function normalizeSavedShipping(raw) {
  if (!raw || typeof raw !== "object") {
    return {
      address: "",
      landmark: "",
      locality: "",
      city: "",
      state: "",
      pinCode: "",
    };
  }
  return {
    address: String(raw.address || "").trim(),
    landmark: String(raw.landmark || "").trim(),
    locality: String(raw.locality || "").trim(),
    city: String(raw.city || "").trim(),
    state: String(raw.state || "").trim(),
    pinCode: String(raw.pinCode || "").trim(),
  };
}

export async function buildCustomerCheckoutPayload(user) {
  let mobile = String(user.mobile || "").trim();
  let savedShipping = normalizeSavedShipping(user.savedShipping?.toObject?.() ?? user.savedShipping);

  if (!savedShipping.address) {
    const last = await Order.findOne({ customerUserId: user._id })
      .sort({ createdAt: -1 })
      .select("customer shippingAddress")
      .lean();
    if (last?.shippingAddress?.address) {
      mobile = mobile || String(last.customer?.mobile || "").trim();
      savedShipping = normalizeSavedShipping(last.shippingAddress);
    }
  }

  return {
    id: user._id,
    email: user.email,
    name: user.name,
    mobile,
    savedShipping,
  };
}

export async function persistCustomerCheckoutDetails(userId, { customer, shippingAddress }) {
  const savedShipping = normalizeSavedShipping({
    address: shippingAddress.address,
    landmark: shippingAddress.landmark,
    locality: shippingAddress.locality,
    city: shippingAddress.city,
    state: shippingAddress.state,
    pinCode: shippingAddress.pinCode,
  });

  return {
    mobile: String(customer.mobile || "").trim(),
    savedShipping,
  };
}