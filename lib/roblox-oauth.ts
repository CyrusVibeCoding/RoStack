import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";

const OAUTH_BASE = "https://apis.roblox.com/oauth/v1";
export const ROBLOX_STATE_COOKIE = "rostack-roblox-oauth";
export const ROBLOX_CALLBACK_PATH = "/account/roblox/callback";

export type RobloxOAuthState = { state: string; verifier: string; userId: string };

export type RobloxUserInfo = {
  robloxUserId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string | null;
};

export function robloxOAuthConfig() {
  const clientId = process.env.ROBLOX_CLIENT_ID;
  const clientSecret = process.env.ROBLOX_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

// Roblox requires an exact match with a redirect URL registered on the OAuth app.
export function robloxRedirectUri(request: NextRequest) {
  if (process.env.ROBLOX_REDIRECT_URI) return process.env.ROBLOX_REDIRECT_URI;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  return `${proto}://${host}${ROBLOX_CALLBACK_PATH}`;
}

export function createAuthorization(clientId: string, redirectUri: string, userId: string) {
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const url = new URL(OAUTH_BASE + "/authorize");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "openid profile",
    response_type: "code",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  return { url, cookie: { state, verifier, userId } satisfies RobloxOAuthState };
}

export function parseStateCookie(value: string | undefined): RobloxOAuthState | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    if (typeof parsed?.state === "string" && typeof parsed?.verifier === "string" && typeof parsed?.userId === "string") {
      return parsed;
    }
  } catch {}
  return null;
}

export async function exchangeCode(code: string, verifier: string, redirectUri: string) {
  const config = robloxOAuthConfig();
  if (!config) throw new Error("Roblox OAuth is not configured.");
  const response = await fetch(OAUTH_BASE + "/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri,
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Roblox token exchange failed with " + response.status);
  const tokens = await response.json();
  if (typeof tokens.access_token !== "string") throw new Error("Roblox returned no access token.");
  return { accessToken: tokens.access_token as string, refreshToken: typeof tokens.refresh_token === "string" ? tokens.refresh_token as string : null };
}

export async function fetchUserInfo(accessToken: string): Promise<RobloxUserInfo> {
  const response = await fetch(OAUTH_BASE + "/userinfo", {
    headers: { Authorization: "Bearer " + accessToken },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Roblox userinfo failed with " + response.status);
  const info = await response.json();
  const robloxUserId = Number(info.sub);
  if (!/^[0-9]{1,19}$/.test(String(info.sub)) || !Number.isSafeInteger(robloxUserId) || robloxUserId <= 0) {
    throw new Error("Roblox returned an invalid user ID.");
  }
  const username = typeof info.preferred_username === "string" ? info.preferred_username.slice(0, 32) : String(robloxUserId);
  const displayName = typeof info.nickname === "string" && info.nickname ? info.nickname.slice(0, 64) : username;
  const avatarUrl = typeof info.picture === "string" && info.picture.startsWith("https://") && info.picture.length <= 2048 ? info.picture : null;
  const createdAt = typeof info.created_at === "number" ? new Date(info.created_at * 1000).toISOString() : null;
  return { robloxUserId, username, displayName, avatarUrl, createdAt };
}

// RoStack only needs a one-time identity read, so the Roblox session is revoked right away.
export async function revokeRefreshToken(token: string) {
  const config = robloxOAuthConfig();
  if (!config) return;
  await fetch(OAUTH_BASE + "/token/revoke", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token, client_id: config.clientId, client_secret: config.clientSecret }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  }).catch(() => undefined);
}
