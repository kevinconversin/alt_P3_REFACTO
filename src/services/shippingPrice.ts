const SHIPPING_LIMIT = 50;

export const calculateShipping = (subtotal: number, weight: number, zone: string, zoneConfig: { base: number; per_kg: number } | undefined) => {
  if (subtotal >= SHIPPING_LIMIT) {
    return weight > 20 ? (weight - 20) * 0.25 : 0.0;
  }

  const { base, per_kg } = zoneConfig || { base: 5.0, per_kg: 0.5 };
  let cost = base;

  if (weight > 10) cost += (weight - 10) * per_kg;
  else if (weight > 5) cost += (weight - 5) * 0.3;

  return zone === "ZONE3" || zone === "ZONE4" ? cost * 1.2 : cost;
};
