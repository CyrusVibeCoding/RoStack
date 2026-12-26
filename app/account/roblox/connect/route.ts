import { NextResponse, type NextRequest } from "next/server";
import { accountContext } from "@/lib/catalog";
import { createAuthorization, ROBLOX_CALLBACK_PATH, ROBLOX_STATE_COOKIE, robloxOAuthConfig, robloxRedirectUri } from "@/lib/roblox-oauth";

export async function GET(request: NextRequest) {
  const { user } = await accountContext();
  if (!user) return NextResponse.redirect(new URL("/auth/login", request.url));
  const config = robloxOAuthConfig();
  if (!config) return NextResponse.redirect(new URL("/account?status=roblox-unavailable", request.url));

  const { url, cookie } = createAuthorization(config.clientId, robloxRedirectUri(request), user.id);
  const response = NextResponse.redirect(url);
  response.cookies.set(ROBLOX_STATE_COOKIE, JSON.stringify(cookie), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: ROBLOX_CALLBACK_PATH,
    maxAge: 600,
  });
  return response;
}
