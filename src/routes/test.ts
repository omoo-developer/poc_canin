import { Router } from "express";
import { getAccessToken } from "../lib/lazadaAuth";

const router = Router();

router.get("/lazada-token", async (req, res) => {
  try {
    const data = await getAccessToken(
      process.env.LAZADA_APP_KEY || "",
      process.env.LAZADA_APP_SECRET || "",
      req.query.code as string
    );
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
