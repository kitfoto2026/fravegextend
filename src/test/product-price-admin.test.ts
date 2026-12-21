import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  upsert: vi.fn(),
  from: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (data: unknown): unknown => data;
    const builder = {
      inputValidator: (validator: (data: unknown) => unknown) => {
        validate = validator;
        return builder;
      },
      handler: (handler: (args: { data: unknown }) => unknown) =>
        (args?: { data: unknown }) => handler({ data: validate(args?.data) }),
    };
    return builder;
  },
}));

vi.mock("@/lib/admin.server", () => ({
  requireAdmin: mocks.requireAdmin,
  checkPassword: vi.fn(),
  endSession: vi.fn(),
  isAdmin: vi.fn(),
  startSession: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: mocks.from },
}));

import { saveProductPrice } from "@/lib/admin.functions";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.from.mockReturnValue({ upsert: mocks.upsert });
  mocks.upsert.mockResolvedValue({ error: null });
});

describe("Admin price writes", () => {
  it("refuses a price change without the admin session before accessing the database", async () => {
    mocks.requireAdmin.mockImplementation(() => { throw new Error("Unauthorized"); });
    await expect(saveProductPrice({ data: { productId: "silla-ejecutiva-reclinable-apoyapies", price: 54321.25 } })).rejects.toThrow("Unauthorized");
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("saves only the selected product after verifying the admin session", async () => {
    await expect(saveProductPrice({ data: { productId: "silla-ejecutiva-reclinable-apoyapies", price: 54321.25 } })).resolves.toEqual({ ok: true, price: 54321.25 });
    expect(mocks.requireAdmin).toHaveBeenCalledOnce();
    expect(mocks.from).toHaveBeenCalledWith("product_prices");
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({ product_id: "silla-ejecutiva-reclinable-apoyapies", price: 54321.25 }));
  });

  it("refuses changes to a product outside the recovered catalog", async () => {
    await expect(saveProductPrice({ data: { productId: "missing-product", price: 100 } })).rejects.toThrow("Producto inexistente");
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
});