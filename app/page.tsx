import { PublicPartnerForm } from "@/components/PublicPartnerForm";
import { redirect } from "next/navigation";

export default function HomePage() {
  if (process.env.KOSMAI_APP_SURFACE === "admin") {
    redirect("/admin");
  }

  return <PublicPartnerForm />;
}
