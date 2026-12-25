import assert from "node:assert/strict";
import test from "node:test";
import { callbackIntent } from "../lib/supabase/callback.ts";
import { authCookieOptions } from "../lib/supabase/session-cookie.ts";
import { usernamePattern, validPassword } from "../lib/supabase/validation.ts";

const intent = (query) => callbackIntent(new URLSearchParams(query));

test("PKCE confirmation and recovery use fixed internal destinations", () => {
  assert.equal(intent("code=fixture&next=https://example.invalid").destination, "/account");
  assert.equal(intent("code=fixture&flow=recovery").destination, "/auth/update");
});

test("OTP flow derives its destination from the verified token type", () => {
  assert.equal(intent("token_hash=fixture&type=email&flow=recovery").destination, "/account");
  assert.equal(intent("token_hash=fixture&type=recovery").destination, "/auth/update");
  assert.equal(intent("token_hash=fixture&type=invite"), null);
  assert.equal(intent("code=fixture&token_hash=fixture&type=email"), null);
  assert.equal(intent("next=//example.invalid"), null);
});

test("session-only cookies retain flags and preserve deletion", () => {
  const options = { maxAge: 3600, path: "/", sameSite: "lax", secure: true };
  assert.deepEqual(authCookieOptions(options, false), { path: "/", sameSite: "lax", secure: true });
  assert.deepEqual(authCookieOptions(options, true), options);
  assert.equal(authCookieOptions({ ...options, maxAge: 0 }, false).maxAge, 0);
  const expired = new Date(0);
  assert.equal(authCookieOptions({ expires: expired }, false).expires, expired);
});

test("username and password boundaries are validated", () => {
  assert.equal(usernamePattern.test("a_0"), true);
  assert.equal(usernamePattern.test("a".repeat(25)), false);
  assert.equal(usernamePattern.test("name\n"), false);
  assert.equal(validPassword("a".repeat(72)), true);
  assert.equal(validPassword("é".repeat(37)), false);
});
