// src/lib/tiktokAuth.ts
import crypto from "crypto";
import fetch from "node-fetch"; // npm i node-fetch@2

// Adjust to the correct Open Platform base for your region/env
const AUTH_BASE   = process.env.TTK_AUTH_BASE   || "https://auth.tiktok-shops.com";
const OPEN_BASE   = process.env.TTK_OPEN_BASE   || "https://open-api.tiktokglobalshop.com";
const REDIRECT_URI= process.env.TTK_REDIRECT_URI|| "https://<your-domain>/oauth/tiktok/callback";

// Scopes you need (start minimal; add as needed)
const DEFAULT_SCOPES = [
  // read-only for orders/inventory etc. (names vary by region; set in portal)
  "order.read", "product.read"
].join(",");

// Optional: PKCE (many regions don’t require, but safe to have)
function randomStr(n=32) { return crypto.randomBytes(n).toString("hex"); }

export function buildAuthUrl(clientKey: string, state?: string, scopes?: string) {
  const url = new URL("/oauth/authorize", AUTH_BASE);
  url.searchParams.set("client_key", clientKey);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes || DEFAULT_SCOPES);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  url.searchParams.set("state", state || randomStr(8));
  return url.toString();
}

export async function exchangeCodeForToken(opts: {
  clientKey: string;
  clientSecret: string;
  code: string;
}) {
  const url = `${AUTH_BASE}/oauth/token`;
  const body = {
    client_key: opts.clientKey,
    client_secret: opts.clientSecret,
    grant_type: "authorized_code",
    code: opts.code,
    redirect_uri: REDIRECT_URI
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`TokTok token HTTP ${res.status}`);
  return res.json(); // expect { access_token, refresh_token, shop_id, expires_in, ... }
}

export async function refreshAccessToken(opts: {
  clientKey: string;
  clientSecret: string;
  refreshToken: string;
}) {
  const url = `${AUTH_BASE}/oauth/token/refresh`;
  const body = {
    client_key: opts.clientKey,
    client_secret: opts.clientSecret,
    grant_type: "refresh_token",
    refresh_token: opts.refreshToken
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`TokTok refresh HTTP ${res.status}`);
  return res.json();
}
