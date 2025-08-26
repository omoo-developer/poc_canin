import { NormalizedOrder } from "../types";

export function normalizeLazada(payload: any): NormalizedOrder {
  const first = payload?.data?.orders?.[0] || payload?.data || payload;
  const items = first?.items || first?.item_list || [];
  return {
    platform: "lazada",
    order_id: String(first?.order_id || first?.order_number || ""),
    buyer: {
      phone: first?.buyer_phone || "",
      email: first?.buyer_email || "",
      name: first?.buyer_name || ""
    },
    items: items.map((it: any) => ({
      sku: it?.sku || it?.sku_id || "",
      name: it?.name || it?.item_name || "",
      qty: Number(it?.quantity ?? 1),
      price: Number(it?.price ?? it?.item_price ?? 0)
    })),
    status: first?.status || "PAID",
    paid_at: first?.paid_time || first?.created_at || new Date().toISOString()
  };
}

export function normalizeShopee(payload: any): NormalizedOrder {
  const ord = payload?.orders?.[0] || payload;
  const items = ord?.items || ord?.item_list || [];
  return {
    platform: "shopee",
    order_id: String(ord?.order_sn || ord?.order_id || ""),
    buyer: {
      phone: ord?.recipient_address?.phone || ord?.buyer_phone || "",
      email: ord?.buyer_email || "",
      name: ord?.recipient_address?.name || ord?.buyer_username || ""
    },
    items: items.map((it: any) => ({
      sku: it?.item_sku || it?.model_sku || "",
      name: it?.item_name || it?.model_name || "",
      qty: Number(it?.quantity ?? it?.model_quantity_purchased ?? 1),
      price: Number(it?.item_price ?? it?.model_discounted_price ?? 0)
    })),
    status: ord?.order_status || "PAID",
    paid_at: ord?.pay_time || ord?.update_time || new Date().toISOString()
  };
}
