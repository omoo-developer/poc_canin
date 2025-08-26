import { Router } from "express";
import { calcPoints, findLineUserId, savePointTxn } from "../lib/points";
import { sendLineServiceMsg } from "../lib/line";

const router = Router();

router.post("/", async (req, res) => {
  // TODO: add signature verification if you enable it in portal
  const order = normalizeTikTok(req.body);
  const points = calcPoints(order);

  if (points > 0) {
    const userId = await findLineUserId(order.buyer);
    await savePointTxn({ userId, orderId: order.order_id, platform: order.platform, points });
    if (userId) {
      await sendLineServiceMsg(
        userId,
        `You earned +${points} pts for ${order.items?.[0]?.name || "your order"} 🎉`
      );
    }
  }
  res.sendStatus(200);
});

export default router;

function normalizeTikTok(payload: any) {
  const ev = payload?.data || payload?.order || payload;
  const items = ev?.items || ev?.item_list || [];
  return {
    platform: "tiktok" as const,
    order_id: String(ev?.order_id || ev?.order_sn || ""),
    buyer: {
      phone: ev?.buyer?.phone || ev?.receiver?.phone || "",
      email: ev?.buyer?.email || "",
      name: ev?.buyer?.name || ev?.receiver?.name || ""
    },
    items: items.map((it: any) => ({
      sku: it?.sku || it?.seller_sku || "",
      name: it?.name || it?.product_name || "",
      qty: Number(it?.quantity ?? 1),
      price: Number(it?.price ?? it?.pay_price ?? 0)
    })),
    status: ev?.status || "PAID",
    paid_at: ev?.paid_time || ev?.update_time || new Date().toISOString()
  };
}
