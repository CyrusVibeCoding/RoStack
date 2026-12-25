export type CallbackIntent =
  | { kind: "pkce"; code: string; destination: "/account" | "/auth/update" }
  | { kind: "otp"; tokenHash: string; type: "email" | "recovery"; destination: "/account" | "/auth/update" };

export function callbackIntent(query: URLSearchParams): CallbackIntent | null {
  const code = query.get("code");
  const tokenHash = query.get("token_hash");
  const type = query.get("type");

  if (code && !tokenHash) {
    return { kind: "pkce", code, destination: query.get("flow") === "recovery" ? "/auth/update" : "/account" };
  }
  if (!code && tokenHash && (type === "email" || type === "recovery")) {
    return { kind: "otp", tokenHash, type, destination: type === "recovery" ? "/auth/update" : "/account" };
  }
  return null;
}
