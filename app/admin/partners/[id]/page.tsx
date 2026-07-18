import { PartnerDetail } from "@/components/PartnerDetail";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

const ADMIN_COOKIE = "kosmai_ecosystem_admin";

function isLoggedIn() {
  const expected = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || "kosmai-local-admin";
  return cookies().get(ADMIN_COOKIE)?.value === expected;
}

export default function PartnerPage({ params }: { params: { id: string } }) {
  if (process.env.KOSMAI_APP_SURFACE === "form") {
    notFound();
  }

  if (!isLoggedIn()) {
    redirect("/admin/login");
  }

  return <PartnerDetail partnerId={params.id} />;
}
