import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { isLocalMode } from "@/lib/dataMode";
import { getLocalPartner, updateLocalPartner } from "@/lib/localStore";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

function averageScore(review: Record<string, unknown>) {
  const fields = [
    "knowledge_score",
    "practical_experience_score",
    "didactics_score",
    "communication_score",
    "strategic_vision_score",
    "kosmai_alignment_score"
  ];
  const values = fields.map((field) => Number(review[field])).filter((value) => Number.isFinite(value) && value > 0);
  if (!values.length) return null;
  return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  if (process.env.KOSMAI_APP_SURFACE === "form") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  if (isLocalMode()) {
    const partner = await getLocalPartner(params.id);
    if (!partner) return NextResponse.json({ error: "Parceiro não encontrado." }, { status: 404 });
    return NextResponse.json({ partner });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("partners")
    .select(
      `
      *,
      internal_review(*),
      authorizations(*),
      partner_areas(*),
      partner_materials(*),
      partner_sectors(id, kosmai_validated, internal_notes, sectors(id, slug, name)),
      partner_tracks(id, kosmai_validated, internal_notes, tracks(id, slug, title, audience_group, learning_outcome)),
      partner_audiences(id, kosmai_validated, internal_notes, audiences(id, slug, name)),
      partner_formats(id, kosmai_validated, internal_notes, formats(id, slug, name)),
      interactions(*)
    `
    )
    .eq("id", params.id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ partner: data });
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (process.env.KOSMAI_APP_SURFACE === "form") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const payload = await request.json();
  const review = payload.internalReview || {};
  const reviewPatch = {
    ...review,
    average_score: averageScore(review),
    validated_at: payload.markValidated ? new Date().toISOString() : review.validated_at || null
  };

  if (isLocalMode()) {
    const partner = await updateLocalPartner(params.id, {
      ...payload,
      internalReview: reviewPatch
    });
    if (!partner) return NextResponse.json({ error: "Parceiro não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  const supabase = getSupabaseAdmin();
  const { error: reviewError } = await supabase.from("internal_review").update(reviewPatch).eq("partner_id", params.id);

  if (reviewError) {
    return NextResponse.json({ error: reviewError.message }, { status: 500 });
  }

  if (payload.authorizations) {
    await supabase.from("authorizations").update(payload.authorizations).eq("partner_id", params.id);
  }

  for (const item of payload.trackValidations || []) {
    await supabase.from("partner_tracks").update({ kosmai_validated: item.kosmai_validated }).eq("id", item.id);
  }
  for (const item of payload.sectorValidations || []) {
    await supabase.from("partner_sectors").update({ kosmai_validated: item.kosmai_validated }).eq("id", item.id);
  }
  for (const item of payload.audienceValidations || []) {
    await supabase.from("partner_audiences").update({ kosmai_validated: item.kosmai_validated }).eq("id", item.id);
  }
  for (const item of payload.formatValidations || []) {
    await supabase.from("partner_formats").update({ kosmai_validated: item.kosmai_validated }).eq("id", item.id);
  }

  return NextResponse.json({ ok: true });
}
