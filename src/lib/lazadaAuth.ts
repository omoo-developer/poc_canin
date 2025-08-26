import crypto from "crypto";
import fetch from "node-fetch"; // npm i node-fetch@2

// Lazada ต้องการการ sign parameter ด้วย HMAC-SHA256
export function signLazada(params: Record<string, string>, appSecret: string) {
  // sort keys
  const keys = Object.keys(params).sort();
  const base = keys.reduce((acc, k) => acc + k + params[k], "");
  return crypto.createHmac("sha256", appSecret).update(base).digest("hex").toUpperCase();
}

// Example: request access_token
export async function getAccessToken(appKey: string, appSecret: string, code: string) {
  const params: Record<string, string> = {
    app_key: appKey,
    sign_method: "sha256",
    timestamp: Date.now().toString(),
    code,
  };

  const sign = signLazada(params, appSecret);
  const search = new URLSearchParams({ ...params, sign }).toString();
  const url = `https://auth.lazada.com/rest/auth/token/create?${search}`;

  const res = await fetch(url, { method: "POST" });
  if (!res.ok) throw new Error(`Lazada error ${res.status}`);
  return res.json();
}
