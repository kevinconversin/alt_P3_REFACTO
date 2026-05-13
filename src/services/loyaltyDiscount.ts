export const calculateLoyaltyDiscount = (points: number): number => {
  if (points > 500) return Math.min(points * 0.15, 100.0);
  if (points > 100) return Math.min(points * 0.1, 50.0);
  return 0.0;
};