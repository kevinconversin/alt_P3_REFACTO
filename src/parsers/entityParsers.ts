import { parseCsv } from './csvParser';
import { Customer, Order, Product, Promotion, ShippingZone } from '../models';


function parseCustomers(path: string): Record<string, Customer> {
  const { rows } = parseCsv(path);
  return Object.fromEntries(rows.map(parts => [parts[0], {
    id: parts[0],
    name: parts[1],
    level: parts[2] || 'BASIC',
    shipping_zone: parts[3] || 'ZONE1',
    currency: parts[4] || 'EUR',
  }]));
}

function parseProducts(path: string): Record<string, Product> {
  const { rows } = parseCsv(path);
  return Object.fromEntries(rows.map(parts => [parts[0], {
    id: parts[0],
    name: parts[1],
    category: parts[2],
    price: parseFloat(parts[3]),
    weight: parseFloat(parts[4] || "1.0"),
    taxable: parts[5].toLowerCase() === 'true',
  }]));
}

function parseShippingZones(path: string): Record<string, ShippingZone> {
  const { rows } = parseCsv(path);
  return Object.fromEntries(rows.map(parts => [parts[0], {
    zone: parts[0],
    base: parseFloat(parts[1]),
    per_kg: parseFloat(parts[2]),
  }]));
}

function parsePromotions(path: string): Record<string, Promotion> {
  const { rows } = parseCsv(path);
  return Object.fromEntries(rows.map(parts => [parts[0], {
    code: parts[0],
    type: parts[1],
    value: parts[2],
    active: parts[3] !== 'false',
  }]));
}

function parseOrders(path: string): Record<string, Order> {
  const { rows } = parseCsv(path);
  return Object.fromEntries(rows.map(parts => [parts[0], {
    id: parts[0],
    customer_id: parts[1],
    product_id: parts[2],
    qty: parseInt(parts[3]),
    unit_price: parseFloat(parts[4]),
    date: parts[5],
    promo_code: parts[6] || '',
    time: parts[7] || '12:00',
  }]));
}

export { parseCustomers, parseProducts, parseShippingZones, parsePromotions, parseOrders };