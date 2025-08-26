import express from "express";
import bodyParser from "body-parser";
import crypto from "crypto";

/** ---------- Types ---------- **/
type UnifiedOrder = {
  platform: "shopee"|"lazada"|"tiktok"|"offline";
  order_id: string;
  order_status: "PAID"|"CANCELLED"|"REFUNDED";
  order_ts: string;
  buyer: {
    platform_user_id?: string;
    phone_hash?: string;
    email_hash?: string;
    recipient_name?: string;
  };
  items: Array<{
    sku?: string; upc_ean?: string; name?: string;
    qty: number; unit_price?: number;
    brand?: string; is_kanin_brand?: boolean;
  }>;
  payment?: { total?: number; method?: string };
  shipping?: { city?: string };
  linkage?: { line_user_id?: string|null; ref_code?: string|null; match_confidence?: number };
  raw?: any;
};

/** ---------- ENV ---------- **/
const PORT = process.env.PORT || "8080";
const HMAC_SECRET = process.env.SHOOPEE_HMAC_SECRET || "";

/** ---------- Utils ---------- **/
const sha256Hex = (s?: string|null) =>
  s ? crypto.createHash("sha256").update(s.trim().toLowerCase()).digest("hex") : undefined;

function hmacIsValid(rawBody: string, sig?: string) {
  if (!HMAC_SECRET) return true;           // skip verify if no secret
  if (!sig) return false;
  const h = crypto.createHmac("sha256", HMAC_SECRET).update(rawBody, "utf8").digest("hex");
  return sig === h || sig === `sha256=${h}`;
}

function parseRef(note?: string): string|undefined {
  if (!note) return;
  const m = note.match(/(?:REF:|LINEREF:|KAN)[\s:-]*([A-Z0-9-]{6,})/i);
  return m?.[1]?.toUpperCase();
}

function mapStatusShopee(status?: string, cancel_reason?: string, return_status?: string): UnifiedOrder["order_status"] {
  const s = (status||"").toUpperCase();
  if (["COMPLETED","READY_TO_SHIP","PROCESSED","TO_RETURN"].includes(s)) return "PAID";
  if (["CANCELLED","CANCELLED_BY_SELLER","CANCELLED_BY_BUYER"].includes(s) || cancel_reason) return "CANCELLED";
  if (return_status && return_status.toUpperCase() !== "NO_RETURN") return "REFUNDED";
  return "PAID";
}

function resolveBrandFlags(name?: string) {
  const txt = (name||"").toLowerCase();
  const isKanin = /royal\s*canin|kanin/.test(txt);
  return { brand: isKanin ? "Royal Canin" : undefined, is_kanin_brand: isKanin };
}

/** ---------- Normalizer ---------- **/
function normalizeShopee(p: any): UnifiedOrder {
  const ts = (p.update_time || p.create_time || Math.floor(Date.now()/1000)) * 1000;
  const items = (p.item_list || p.items || []).map((it: any) => {
    const name = it.item_name || it.name;
    return {
      sku: it.item_sku || it.model_sku,
      upc_ean: it.barcode || undefined,
      name,
      qty: Number(it.model_quantity_purchased || it.qty || 1),
      unit_price: Number(it.model_original_price || it.amount || it.price || 0),
      ...resolveBrandFlags(name),
    };
  });

  return {
    platform: "shopee",
    order_id: p.ordersn || p.order_sn || p.orderid || "UNKNOWN",
    order_status: mapStatusShopee(p.status, p.cancel_reason, p.return_status),
    order_ts: new Date(ts).toISOString(),
    buyer: {
      platform_user_id: p.buyer_userid?.toString(),
      phone_hash: sha256Hex(p.recipient_address?.phone || p.buyer_phone),
      email_hash: sha256Hex(p.buyer_email),
      recipient_name: p.recipient_address?.name,
    },
    items,
    payment: { total: Number(p.amount || p.total_amount || 0), method: p.payment_method },
    shipping: { city: p.recipient_address?.city },
    linkage: { ref_code: parseRef(p.note || p.order_note || p.voucher || ""), match_confidence: 0 },
    raw: p,
  };
}

/** ---------- Idempotency (POC in-memory) ---------- **/
const seen = new Set<string>();
const isDup = (plat: string, id: string) => {
  const k = `${plat}:${id}`;
  if (seen.has(k)) return true;
  seen.add(k);
  return false;
};

/** ---------- App ---------- **/
const app = express();
// keep raw body for HMAC verify
app.use(bodyParser.json({ verify: (req: any, _res, buf) => (req.rawBody = buf.toString()) }));

app.post("/webhook/shopee", (req, res) => {
  const sig = req.header("X-Signature") || req.header("X-Shopee-Signature");
  const raw = (req as any).rawBody || JSON.stringify(req.body);
  if (!hmacIsValid(raw, sig)) return res.status(401).json({ error: "invalid_signature" });

  const unified = normalizeShopee(req.body);
  if (isDup(unified.platform, unified.order_id)) {
    return res.status(200).json({ status: "duplicate_ignored", order_id: unified.order_id });
  }
  console.log("[UnifiedOrder]", JSON.stringify(unified, null, 2));

  // TODO: match identity + award points + push LINE
  return res.status(202).json({ status: "accepted", order_id: unified.order_id });
});

app.get("/healthz", (_req, res) => res.send("ok"));
app.listen(Number(PORT), () => console.log(`Shopee webhook listening on :${PORT}`));
