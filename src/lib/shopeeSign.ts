// src/lib/shopeeSign.ts
import crypto from "crypto";

/** สร้างลายเซ็น Shopee OpenAPI v2 (HMAC-SHA256)
 * - ถ้าเป็น shop-level endpoint ให้ใส่ accessToken + shopId
 *   base = partner_id + path + timestamp + access_token + shop_id
 * - ถ้าเป็น partner-level endpoint (เช่น auth) ไม่ต้องใส่สองตัวท้าย
 *   base = partner_id + path + timestamp
 */
export function signShopeeV2(opts: {
  path: string;
  timestamp: number;                 // Math.floor(Date.now()/1000)
  partnerId: number | string;
  partnerKey: string;
  accessToken?: string;              // required for shop-level endpoints
  shopId?: number | string;          // required for shop-level endpoints
}): string {
  const { path, timestamp, partnerId, partnerKey, accessToken, shopId } = opts;
  const base =
    accessToken && shopId
      ? `${partnerId}${path}${timestamp}${accessToken}${shopId}`
      : `${partnerId}${path}${timestamp}`;
  return crypto.createHmac("sha256", partnerKey).update(base).digest("hex");
}

/** Helper: ประกอบ URL พร้อม query ที่ต้องมีเสมอ (Sandbox เป็นค่า default) */
export function buildShopeeUrl(opts: {
  host?: string;                     // default = sandbox
  path: string;
  partnerId: number | string;
  partnerKey: string;
  accessToken?: string;
  shopId?: number | string;
  extraQuery?: Record<string, any>;
}) {
  const host = opts.host ?? "https://partner.test-stable.shopeemobile.com";
  const timestamp = Math.floor(Date.now() / 1000);

  const sign = signShopeeV2({
    path: opts.path,
    timestamp,
    partnerId: opts.partnerId,
    partnerKey: opts.partnerKey,
    accessToken: opts.accessToken,
    shopId: opts.shopId,
  });

  const q: Record<string, any> = {
    partner_id: opts.partnerId,
    timestamp,
    sign,
    ...(opts.shopId ? { shop_id: opts.shopId } : {}),
    ...(opts.accessToken ? { access_token: opts.accessToken } : {}),
    ...(opts.extraQuery || {}),
  };

  const search = new URLSearchParams(
    Object.entries(q).map(([k, v]) => [k, String(v)])
  ).toString();

  return `${host}${opts.path}?${search}`;
}
