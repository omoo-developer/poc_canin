import { Router } from "express";
import { buildAuthUrl, exchangeCodeForToken } from "../lib/tiktokAuth";

const router = Router();

router.get("/start", (req, res) => {
  const authUrl = buildAuthUrl(process.env.TTK_CLIENT_KEY || "");
  return res.redirect(authUrl);
});

router.get("/callback", async (req, res) => {
  try {
    const code = String(req.query.code || "");
    if (!code) return res.status(400).send("missing code");
    const data = await exchangeCodeForToken({
      clientKey: process.env.TTK_CLIENT_KEY || "",
      clientSecret: process.env.TTK_CLIENT_SECRET || "",
      code
    });

    // Save tokens per shop_id in your DB (for POC, log it)
    console.log("[TTK TOKEN]", JSON.stringify(data, null, 2));

    // TODO: persist {shop_id, access_token, refresh_token, expires_at}
    return res.send("TikTok Shop authorized! You can close this window.");
  } catch (e: any) {
    console.error(e);
    res.status(500).send(e.message);
  }
});

export default router;
