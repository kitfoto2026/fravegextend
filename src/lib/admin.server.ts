import { createHmac, timingSafeEqual } from "node:crypto";
import { getCookie, setCookie, deleteCookie } from "@tanstack/react-start/server";

const COOKIE = "fv_admin";
const MAX_AGE = 60 * 60 * 8;

function secret() {
  const value = process.env["ADMIN_PASSWORD"];
  if (!value) throw new Error("Admin password not configured");
  return value;
}
function sign(payload: string) {
  return createHmac("sha256", "fv-admin:" + secret()).update(payload).digest("hex");
}
function same(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export function checkPassword(password: string) {
  return same(sign("pw:" + password), sign("pw:" + secret()));
}
export function startSession() {
  const exp = String(Date.now() + MAX_AGE * 1000);
  setCookie(COOKIE, exp + "." + sign(exp), {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: MAX_AGE,
  });
}
export function endSession() {
  deleteCookie(COOKIE, { path: "/" });
}
export function isAdmin() {
  const raw = getCookie(COOKIE);
  if (!raw) return false;
  const [exp, sig, extra] = raw.split(".");
  if (!exp || !sig || extra || !/^\d+$/.test(exp) || !Number.isFinite(Number(exp)) || Number(exp) <= Date.now()) return false;
  return same(sig, sign(exp));
}
export function requireAdmin() {
  if (!isAdmin()) throw new Error("Unauthorized");
}
