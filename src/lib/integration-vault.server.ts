import { createHash, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];
function encryptionKey() {
  const secret = process.env["INTEGRATION_ENCRYPTION_KEY"];
  if (!secret) throw new Error("Armazenamento seguro não configurado");
  return createHash("sha256").update(secret).digest();
}
export function encryptCredential(value: string) {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(".");
}
export function decryptCredential(value: string) {
  const [version, iv, tag, data] = value.split(".");
  if (version !== "v1" || !iv || !tag || !data) throw new Error("Credencial inválida");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}
export async function readSecret(db: Admin, key: string) {
  const { data, error } = await db.from("integration_secrets").select("value").eq("key", key).maybeSingle();
  if (error) throw new Error("Falha no armazenamento seguro");
  return data ? decryptCredential(data.value) : "";
}
export async function writeSecret(db: Admin, key: string, value: string) {
  const { error } = await db.from("integration_secrets").upsert({ key, value: encryptCredential(value), updated_at: new Date().toISOString() });
  if (error) throw new Error("Não foi possível salvar a credencial");
}
