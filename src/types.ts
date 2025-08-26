export type NormalizedOrder = {
  platform: "shopee" | "lazada";
  order_id: string;
  buyer: { phone?: string; email?: string; name?: string };
  items: Array<{ sku: string; name: string; qty: number; price: number }>;
  status: string;
  paid_at: string; // ISO
};
