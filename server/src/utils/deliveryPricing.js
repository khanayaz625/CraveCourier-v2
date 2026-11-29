/**
 * Delivery Fee & Pricing Policy Rules:
 * - First Order: Free delivery (₹0), regardless of distance.
 * - Subsequent Orders:
 *   - Up to 1 km: Free (₹0)
 *   - Between 1 km and 5 km: ₹20
 *   - Beyond 5 km: ₹20 + ₹10 for every additional 3 km (or part thereof)
 */
export function calculateDeliveryFeeByDistance(distanceKm, isFirstOrder = false) {
  if (isFirstOrder) return 0;

  const dist = Number(distanceKm);
  if (!Number.isFinite(dist) || dist < 0) return 20;
  if (dist <= 1.0) return 0;
  if (dist <= 5.0) return 20;

  const extraKm = dist - 5.0;
  const extraTiers = Math.ceil(extraKm / 3.0);
  return 20 + extraTiers * 10;
}

export async function isCustomerFirstOrder(OrderModel, userId) {
  if (!userId || !OrderModel) return false;
  const existingCount = await OrderModel.countDocuments({
    customer: userId,
    status: { $ne: 'cancelled' },
  });
  return existingCount === 0;
}
