export function applyWeekendBonus (currentDiscount: number, dateString: string): number {
  if (!dateString || currentDiscount <= 0) return currentDiscount;

  const date = new Date(dateString);
  const dayOfWeek = date.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  if (isWeekend) {
    return currentDiscount * 1.05;
  }

  return currentDiscount;
};