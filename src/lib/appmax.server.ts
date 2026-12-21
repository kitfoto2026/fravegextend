import { createHmac, timingSafeEqual } from "node:crypto";
export function verifyAppmaxSignature(body: string, signature: string, secret: string) {
  if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  return timingSafeEqual(Buffer.from(signature.toLowerCase()), Buffer.from(expected));
}
