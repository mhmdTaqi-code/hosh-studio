import crypto from "node:crypto";

const PASSWORD = process.env.ADMIN_PASSWORD || "hosh-admin";
const SECRET = process.env.ADMIN_SECRET || "hosh-dev-secret-change-me";
const TTL_MS = 1000 * 60 * 60 * 12;

export const COOKIE = "hosh_admin";
export const usingDefaults = !process.env.ADMIN_PASSWORD || !process.env.ADMIN_SECRET;

const sign = (payload) => crypto.createHmac("sha256", SECRET).update(payload).digest("hex");

export function checkPassword(input) {
  const a = Buffer.from(String(input ?? ""), "utf8");
  const b = Buffer.from(PASSWORD, "utf8");
  // Compare a fixed-width digest so differing lengths don't throw and don't leak length.
  return crypto.timingSafeEqual(crypto.createHash("sha256").update(a).digest(), crypto.createHash("sha256").update(b).digest());
}

export function issueToken() {
  const exp = String(Date.now() + TTL_MS);
  return `${exp}.${sign(exp)}`;
}

export function verifyToken(token) {
  if (typeof token !== "string" || !token.includes(".")) return false;
  const [exp, sig] = token.split(".");
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expected = sign(exp);
  if (sig?.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig, "utf8"), Buffer.from(expected, "utf8"));
}

export function requireAuth(req, res, next) {
  if (verifyToken(req.cookies?.[COOKIE])) return next();
  return res.status(401).json({ error: "unauthorized" });
}
