export type DataMode = "local" | "supabase";

export function getDataMode(): DataMode {
  const requestedMode = process.env.KOSMAI_DATA_MODE;

  if (requestedMode === "supabase") return "supabase";
  if (requestedMode === "local") return "local";

  const hasSupabaseConfig = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  return hasSupabaseConfig ? "supabase" : "local";
}

export function isLocalMode() {
  return getDataMode() === "local";
}
