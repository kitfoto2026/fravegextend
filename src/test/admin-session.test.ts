import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
const cookies = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn(), remove: vi.fn() }));
vi.mock("@tanstack/react-start/server", () => ({ getCookie: cookies.get, setCookie: cookies.set, deleteCookie: cookies.remove }));
import { checkPassword, startSession, isAdmin, requireAdmin } from "@/lib/admin.server";
beforeEach(() => { vi.resetAllMocks(); vi.stubEnv("ADMIN_PASSWORD", "test-only-password"); });
describe("Password-only administration", () => {
  it("accepts only the configured password", () => {
    expect(checkPassword("test-only-password")).toBe(true);
    expect(checkPassword("incorrect-password")).toBe(false);
  });
  it("sets a protected cookie usable in the preview iframe", () => {
    startSession();
    expect(cookies.set).toHaveBeenCalledWith("fv_admin", expect.any(String), expect.objectContaining({ httpOnly: true, secure: true, sameSite: "none" }));
    cookies.get.mockReturnValue(cookies.set.mock.calls[0]?.[1]);
    expect(isAdmin()).toBe(true);
  });
  it("rejects forged, expired and malformed sessions", () => {
    for (const expiry of ["1", "NaN", "Infinity"]) {
      const signature = createHmac("sha256", "fv-admin:test-only-password").update(expiry).digest("hex");
      cookies.get.mockReturnValue(expiry + "." + signature);
      expect(isAdmin()).toBe(false);
    }
    cookies.get.mockReturnValue(String(Date.now() + 10000) + ".forged");
    expect(() => requireAdmin()).toThrow("Unauthorized");
  });
});