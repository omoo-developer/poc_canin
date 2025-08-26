import "dotenv/config";
import express from "express";
import shopeeRouter from "./routes/shopee";
import lazadaRouter from "./routes/lazada";
import testRouter from "./routes/test";
app.use("/test", testRouter);

import tiktokWebhook from "./routes/tiktok";
app.use("/webhook/tiktok", tiktokWebhook);

import tiktokOauthRouter from "./routes/tiktok-oauth";
app.use("/oauth/tiktok", tiktokOauthRouter);

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => res.json({ ok: true, service: "orders-to-points-poc" }));
app.get("/healthz", (_req, res) => res.send("ok"));

app.use("/webhook/shopee", shopeeRouter);
app.use("/webhook/lazada", lazadaRouter);

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`POC server running on :${port}`));

