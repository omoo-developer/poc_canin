import { Router } from "express";
import { normalizeLazada } from "../lib/normalizer";
import { calcPoints, findLineUserId, savePointTxn } from "../lib/points";
import { sendLineServiceMsg } from "../lib/line";

const router = Router();

router.post("/", async (req, res) => {
  const order = normalizeLazada(req.body);
  const points = calcPoints(order);
  if (points > 0) {
    const userId = await findLineUserId(order.buyer);
    await savePointTxn({ userId, orderId: order.order_id, platform: order.platform, points });
    if (userId) {
      await sendLineServiceMsg(
        userId,
        `คุณได้รับ +${points} แต้มจากการซื้อ ${order.items?.[0]?.name || "ออเดอร์"} 🎉`
      );
    }
  }
  res.sendStatus(200);
});

export default router;
