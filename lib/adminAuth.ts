import { timingSafeEqual } from "crypto";

export function safeCompareSecret(
  provided: string | null | undefined,
  expected: string | null | undefined
): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function getExpectedAdminPasscode(): string {
  return (
    process.env.ADMIN_PASSCODE?.trim() ||
    process.env.NEXT_PUBLIC_ADMIN_PASSCODE?.trim() ||
    "collegesach2026"
  );
}

export function isAdminRequestAuthorized(request: Request): boolean {
  const provided = request.headers.get("x-admin-passcode")?.trim();
  return safeCompareSecret(provided, getExpectedAdminPasscode());
}
