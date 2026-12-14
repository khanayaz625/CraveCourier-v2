/**
 * Delivery Fee & Minimum Order Policy Rules:
 * - Minimum Order Target: ₹100
 *   - If net subtotal < ₹100: deliveryFee + handlingFee brings total to at least ₹100.
 * - Orders >= ₹100:
 *   - New User (First Order): Free delivery (₹0), regardless of distance.
 *   - Returning User (Subsequent Orders):
 *     - Up to 5 km: ₹20
 *     - Beyond 5 km: ₹20 + ₹5 for every additional 2 km (or part thereof)
 */
export function calculateDeliveryFeeByDistance(distanceKm, isFirstOrder = false, itemTotal = 100) {
  const total = Number(itemTotal) || 0;
  if (total >= 100 && isFirstOrder) return 0;

  const dist = Number(distanceKm);
  if (!Number.isFinite(dist) || dist < 0 || dist <= 5.0) return 20;

  const extraKm = dist - 5.0;
  const extraTiers = Math.ceil(extraKm / 2.0);
  return 20 + extraTiers * 5;
}

export function calculateOrderCharges({
  distanceKm = 0,
  isFirstOrder = false,
  itemTotal = 0,
  couponDiscount = 0,
}) {
  const safeItemTotal = Math.max(0, Number(itemTotal) || 0);
  const safeDiscount = Math.max(0, Number(couponDiscount) || 0);
  const netSubtotal = Math.max(0, Math.round((safeItemTotal - safeDiscount) * 100) / 100);

  if (safeItemTotal <= 0) {
    return { deliveryFee: 0, handlingFee: 0, tax: 0, grandTotal: 0 };
  }

  const deliveryFee = calculateDeliveryFeeByDistance(distanceKm, isFirstOrder, netSubtotal);
  const handlingFee =
    netSubtotal < 100
      ? Math.max(0, Math.round((100 - (netSubtotal + deliveryFee)) * 100) / 100)
      : 0;
  const tax = 0;
  const grandTotal = Math.max(
    0,
    Math.round((netSubtotal + deliveryFee + handlingFee + tax) * 100) / 100
  );

  return { deliveryFee, handlingFee, tax, grandTotal };
}

export async function isCustomerFirstOrder(OrderModel, userId) {
  if (!userId || !OrderModel) return false;
  const existingCount = await OrderModel.countDocuments({
    customer: userId,
    status: { $ne: 'cancelled' },
  });
  return existingCount === 0;
}
