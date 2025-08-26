import { NormalizedOrder } from "../types";

export function calcPoints(order: NormalizedOrder): number {
  const hasA = order.items.some(it => (it.sku || "").toUpperCase() === "A");
  if (hasA) return 50; // SKU A = +50 แต้ม
  const sum = order.items.reduce((s, it) => s + it.price * it.qty, 0);
  return Math.floor(sum / 10); // 1 แต้มต่อ 10 บาท
}

// === mock persistence (ค่อยเปลี่ยนเป็น DB จริง) ===
export async function findLineUserId(buyer: { phone?: string; email?: string }) {
  if (buyer.phone || buyer.email) return "Uxxxxxxxxxxxxxxxx"; // สมมติว่า bind แล้ว
  return null;
}
export async function savePointTxn(data: {
  userId: string | null;
  orderId: string;
  platform: string;
  points: number;
}) {
  console.log("[DB] POINT_TXN", data);
}
