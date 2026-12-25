import { NextResponse, type NextRequest } from "next/server";
import { callbackIntent } from "@/lib/supabase/callback";
import { serverSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const intent = callbackIntent(request.nextUrl.searchParams);
  const supabase = intent ? await serverSupabase() : null;
  let destination = "/auth/login?status=invalid-link";

  if (supabase && intent) {
    const result = intent.kind === "pkce"
      ? await supabase.auth.exchangeCodeForSession(intent.code)
      : await supabase.auth.verifyOtp({ token_hash: intent.tokenHash, type: intent.type });
    if (!result.error) destination = intent.destination;
  }

  const response = NextResponse.redirect(new URL(destination, request.nextUrl.origin));
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
