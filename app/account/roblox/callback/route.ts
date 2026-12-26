import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { accountContext } from "@/lib/catalog";
import { storageAdmin } from "@/lib/supabase/admin";
import {
  exchangeCode, fetchUserInfo, parseStateCookie, revokeRefreshToken,
  ROBLOX_CALLBACK_PATH, ROBLOX_STATE_COOKIE, robloxRedirectUri,
} from "@/lib/roblox-oauth";

function sameValue(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function GET(request: NextRequest) {
  const finish = (status: string) => {
    const response = NextResponse.redirect(new URL("/account?status=" + status, request.url));
    response.cookies.set(ROBLOX_STATE_COOKIE, "", { path: ROBLOX_CALLBACK_PATH, maxAge: 0 });
    return response;
  };

  const params = request.nextUrl.searchParams;
  const saved = parseStateCookie(request.cookies.get(ROBLOX_STATE_COOKIE)?.value);
  const state = params.get("state");
  if (!saved || !state || !sameValue(saved.state, state)) return finish("roblox-failed");
  if (params.get("error")) return finish("roblox-cancelled");
  const code = params.get("code");
  if (!code) return finish("roblox-failed");

  const { user } = await accountContext();
  if (!user || user.id !== saved.userId) return finish("roblox-failed");

  try {
    const tokens = await exchangeCode(code, saved.verifier, robloxRedirectUri(request));
    const info = await fetchUserInfo(tokens.accessToken);
    if (tokens.refreshToken) await revokeRefreshToken(tokens.refreshToken);

    const admin = storageAdmin();
    const { error } = await admin.from("roblox_accounts").upsert({
      user_id: user.id,
      roblox_user_id: info.robloxUserId,
      username: info.username,
      display_name: info.displayName,
      avatar_url: info.avatarUrl,
      roblox_created_at: info.createdAt,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (error) {
      if (error.code === "23505") return finish("roblox-taken");
      throw new Error(error.message);
    }
    // Keep the public profile's Roblox username in sync with the verified account.
    if (/^[A-Za-z0-9_]{3,20}$/.test(info.username)) {
      await admin.from("profiles").update({ roblox_username: info.username }).eq("user_id", user.id);
    }
    return finish("roblox-linked");
  } catch (error) {
    console.error("Roblox account linking failed:", error instanceof Error ? error.message : error);
    return finish("roblox-failed");
  }
}
