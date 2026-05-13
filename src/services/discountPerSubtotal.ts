export function calculateTieredDiscount (subtotal: number, userLevel: string): number {
  if (subtotal > 1000 && userLevel === 'PREMIUM') {
    return subtotal * 0.20;
  }
  
  if (subtotal > 500) {
    return subtotal * 0.15;
  }

  if (subtotal > 100) {
    return subtotal * 0.10;
  }

  if (subtotal > 50) {
    return subtotal * 0.05;
  }

  return 0.0;
};