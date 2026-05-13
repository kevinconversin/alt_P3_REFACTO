import { Order, Product } from "../models";

const TAX = 0.2;

export function calculateTax(
  items: Order[],
  products: Record<string, Product>,
  taxable: number,
): number {
  const allTaxable = items.every(
    item => !products[item.product_id] || products[item.product_id].taxable !== false
  );

  if (allTaxable) {
    return Math.round(taxable * TAX * 100) / 100;
  }

  const tax = items.reduce((sum, item) => {
    const prod = products[item.product_id];
    if (!prod || prod.taxable === false) return sum;
    return sum + item.qty * prod.price * TAX;
  }, 0);

  return Math.round(tax * 100) / 100;
}