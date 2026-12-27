import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig } from "@/lib/supabase/config";
import { authCookieOptions } from "@/lib/supabase/session-cookie";

// Private beta gate. Access: app_metadata.beta_access === true, or a RoStack administrator.
const gateHeader = "x-rostack-gate";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const read = request.method === "GET" || request.method === "HEAD";
  if (read && /^\/(?:previews\/|avatars\/|_vercel\/|icon\.svg$|favicon\.ico$)/.test(pathname)) return NextResponse.next();

  const persistent = request.cookies.get("rostack-remember")?.value !== "session";
  const written: { name: string; value: string; options: Parameters<typeof authCookieOptions>[0] }[] = [];
  const extra: Record<string, string> = {};
  let signedIn = false;
  let member = false;
  const config = supabaseConfig();
  if (config) {
    const supabase = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(entries, headers) {
          for (const entry of entries) {
            request.cookies.set(entry.name, entry.value);
            written.push(entry);
          }
          Object.assign(extra, headers ?? {});
        },
      },
    });
    // getUser asks the Auth server, so granting or revoking access applies on the next request.
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      signedIn = true;
      member = data.user.app_metadata?.beta_access === true
        || (await supabase.rpc("rostack_is_admin")).data === true;
    }
  }

  const auth = pathname.startsWith("/auth/");
  const landing = pathname === "/" || pathname === "/coming-soon";
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(gateHeader); // never trust a value sent by the browser
  if (landing) requestHeaders.set(gateHeader, member ? "member-landing" : "landing");
  else if (!member && auth) requestHeaders.set(gateHeader, "auth");
  const forward = { request: { headers: requestHeaders } };

  let response: NextResponse;
  if (member || auth || (landing && read)) {
    response = NextResponse.next(forward);
  } else if (read && !pathname.startsWith("/api/")) {
    const target = signedIn ? "/?access=pending" : pathname === "/dashboard" || pathname === "/home" ? "/auth/login" : "/";
    response = NextResponse.redirect(new URL(target, request.url));
  } else {
    response = NextResponse.json({ error: "Private beta access required." }, { status: 403 });
  }

  for (const { name, value, options } of written) response.cookies.set(name, value, authCookieOptions(options, persistent));
  for (const [key, value] of Object.entries(extra)) response.headers.set(key, value);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
