import { createHmac, timingSafeEqual } from "node:crypto";
function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}
export function issueSession(id: string, secret: string, now = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({ id, expires: now + 604800000 }),
  ).toString("base64url");
  return payload + "." + sign(payload, secret);
}
export function verifySession(
  value: string,
  secret: string,
  now = Date.now(),
): string | null {
  try {
    const [payload, signature, extra] = value.split(".");
    if (extra || !payload || !signature || !/^[a-f0-9]{64}$/.test(signature))
      return null;
    const provided = Buffer.from(signature, "hex"),
      expected = Buffer.from(sign(payload, secret), "hex");
    if (
      provided.length !== expected.length ||
      !timingSafeEqual(provided, expected)
    )
      return null;
    const { id, expires } = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    );
    return typeof id === "string" &&
      typeof expires === "number" &&
      expires > now
      ? id
      : null;
  } catch {
    return null;
  }
}
