import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { isLocalMode } from "@/lib/dataMode";
import { exportLocalRows } from "@/lib/localStore";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

const EXPORT_TYPES = ["partners", "tracks", "sectors", "partner_sectors", "audiences", "formats", "reviews"];

export async function GET(request: NextRequest, { params }: { params: { type: string } }) {
  if (process.env.KOSMAI_APP_SURFACE === "form") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const type = params.type === "partner_sectors" ? "sectors" : params.type;
  if (!EXPORT_TYPES.includes(type)) {
    return NextResponse.json({ error: "Exportação não encontrada." }, { status: 404 });
  }

  let rows: Record<string, unknown>[] = [];

  if (isLocalMode()) {
    rows = (await exportLocalRows(type)) || [];
  } else {
    const supabase = getSupabaseAdmin();

    if (type === "partners") {
      const { data, error } = await supabase.from("partners").select("*").order("created_at", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      rows = data || [];
    }

    if (type === "tracks") {
      const { data, error } = await supabase
        .from("partner_tracks")
        .select("partner_id, declared_by_partner, kosmai_validated, partners(name, email), tracks(audience_group, title)");
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      rows = (data || []).map((item: any) => ({
        partner_id: item.partner_id,
        partner_name: item.partners?.name,
        partner_email: item.partners?.email,
        audience_group: item.tracks?.audience_group,
        track: item.tracks?.title,
        declared_by_partner: item.declared_by_partner,
        kosmai_validated: item.kosmai_validated
      }));
    }

    if (type === "audiences") {
      const { data, error } = await supabase
        .from("partner_audiences")
        .select("partner_id, declared_by_partner, kosmai_validated, partners(name, email), audiences(name)");
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      rows = (data || []).map((item: any) => ({
        partner_id: item.partner_id,
        partner_name: item.partners?.name,
        partner_email: item.partners?.email,
        audience: item.audiences?.name,
        declared_by_partner: item.declared_by_partner,
        kosmai_validated: item.kosmai_validated
      }));
    }

    if (type === "sectors") {
      const { data, error } = await supabase
        .from("partner_sectors")
        .select("partner_id, declared_by_partner, kosmai_validated, partners(name, email), sectors(name)");
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      rows = (data || []).map((item: any) => ({
        partner_id: item.partner_id,
        partner_name: item.partners?.name,
        partner_email: item.partners?.email,
        sector: item.sectors?.name,
        declared_by_partner: item.declared_by_partner,
        kosmai_validated: item.kosmai_validated
      }));
    }

    if (type === "formats") {
      const { data, error } = await supabase
        .from("partner_formats")
        .select("partner_id, declared_by_partner, kosmai_validated, partners(name, email), formats(name)");
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      rows = (data || []).map((item: any) => ({
        partner_id: item.partner_id,
        partner_name: item.partners?.name,
        partner_email: item.partners?.email,
        format: item.formats?.name,
        declared_by_partner: item.declared_by_partner,
        kosmai_validated: item.kosmai_validated
      }));
    }

    if (type === "reviews") {
      const { data, error } = await supabase.from("internal_review").select("*, partners(name, email)").order("updated_at", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      rows = (data || []).map((item: any) => ({
        partner_id: item.partner_id,
        partner_name: item.partners?.name,
        partner_email: item.partners?.email,
        pipeline_status: item.pipeline_status,
        relationship_status: item.relationship_status,
        fit_kosmai: item.fit_kosmai,
        priority: item.priority,
        knowledge_score: item.knowledge_score,
        practical_experience_score: item.practical_experience_score,
        didactics_score: item.didactics_score,
        communication_score: item.communication_score,
        strategic_vision_score: item.strategic_vision_score,
        kosmai_alignment_score: item.kosmai_alignment_score,
        average_score: item.average_score,
        internal_notes: item.internal_notes,
        discard_reason: item.discard_reason
      }));
    }
  }

  const csv = toCsv(rows);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kosmai-${type}.csv"`
    }
  });
}
