import type { NextRequest } from "next/server";

export const ADMIN_COOKIE = "kosmai_ecosystem_admin";

export function adminSessionValue() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || "kosmai-local-admin";
}

export function isAdminRequest(request: NextRequest) {
  return request.cookies.get(ADMIN_COOKIE)?.value === adminSessionValue();
}

