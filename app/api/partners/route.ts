import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { isLocalMode } from "@/lib/dataMode";
import { createLocalPartner, listLocalPartners } from "@/lib/localStore";
import { getSupabaseAdmin } from "@/lib/supabase";
import { partnerSubmissionSchema } from "@/lib/validators";

export const runtime = "nodejs";

function readJsonArray(formData: FormData, key: string) {
  const raw = formData.get(key);
  if (!raw) return [];
  try {
    return JSON.parse(String(raw));
  } catch {
    return [];
  }
}

function readJsonObject(formData: FormData, key: string) {
  const raw = formData.get(key);
  if (!raw) return {};
  try {
    return JSON.parse(String(raw));
  } catch {
    return {};
  }
}

export async function POST(request: NextRequest) {
  if (process.env.KOSMAI_APP_SURFACE === "admin") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const formData = await request.formData();

  const parsed = partnerSubmissionSchema.safeParse({
    type: String(formData.get("type") || "person"),
    name: String(formData.get("name") || ""),
    role: String(formData.get("role") || ""),
    company: String(formData.get("company") || ""),
    city: String(formData.get("city") || ""),
    country: String(formData.get("country") || ""),
    email: String(formData.get("email") || ""),
    phone: String(formData.get("phone") || ""),
    linkedin: String(formData.get("linkedin") || ""),
    website: String(formData.get("website") || ""),
    bio: String(formData.get("bio") || ""),
    areas: readJsonArray(formData, "areas"),
    sectorSlugs: readJsonArray(formData, "sectorSlugs"),
    trackSlugs: readJsonArray(formData, "trackSlugs"),
    audienceSlugs: readJsonArray(formData, "audienceSlugs"),
    formatSlugs: readJsonArray(formData, "formatSlugs"),
    modality: readJsonArray(formData, "modality"),
    otherSector: String(formData.get("otherSector") || ""),
    otherTrack: String(formData.get("otherTrack") || ""),
    otherFormat: String(formData.get("otherFormat") || ""),
    experienceText: String(formData.get("experienceText") || ""),
    materialsText: String(formData.get("materialsText") || ""),
    availability: String(formData.get("availability") || ""),
    travelAvailability: String(formData.get("travelAvailability") || ""),
    authorizations: readJsonObject(formData, "authorizations")
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Revise os campos obrigatórios antes de enviar." }, { status: 400 });
  }

  const payload = parsed.data;
  const photo = formData.get("photo");

  if (isLocalMode()) {
    const partner = await createLocalPartner(payload, photo instanceof File ? photo : null);
    return NextResponse.json({ ok: true, partnerId: partner.id, mode: "local" });
  }

  const supabase = getSupabaseAdmin();
  const { data: partner, error: partnerError } = await supabase
    .from("partners")
    .insert({
      type: payload.type,
      name: payload.name,
      role: payload.role,
      company: payload.company,
      city: payload.city,
      country: payload.country,
      email: payload.email,
      phone: payload.phone,
      linkedin: payload.linkedin,
      website: payload.website,
      bio: payload.bio,
      availability: payload.availability,
      modality: payload.modality,
      travel_availability: payload.travelAvailability,
      experience_text: payload.experienceText,
      other_sector_suggestion: payload.otherSector,
      other_track_suggestion: payload.otherTrack,
      other_format_suggestion: payload.otherFormat
    })
    .select("id")
    .single();

  if (partnerError || !partner) {
    return NextResponse.json({ error: partnerError?.message || "Não foi possível salvar o parceiro." }, { status: 500 });
  }

  if (photo instanceof File && photo.size > 0) {
    const extension = photo.name.split(".").pop() || "jpg";
    const objectPath = `${partner.id}/${Date.now()}.${extension}`;
    const upload = await supabase.storage.from("partner-assets").upload(objectPath, photo, {
      contentType: photo.type || "image/jpeg",
      upsert: true
    });
    if (!upload.error) {
      const publicUrl = supabase.storage.from("partner-assets").getPublicUrl(objectPath).data.publicUrl;
      await supabase.from("partners").update({ photo_url: publicUrl }).eq("id", partner.id);
    }
  }

  if (payload.areas.length) {
    await supabase.from("partner_areas").insert(payload.areas.map((area) => ({ partner_id: partner.id, area_name: area })));
  }

  if (payload.materialsText) {
    await supabase.from("partner_materials").insert({
      partner_id: partner.id,
      materials_text: payload.materialsText
    });
  }

  await supabase.from("authorizations").insert({
    partner_id: partner.id,
    use_photo: payload.authorizations.usePhoto,
    use_bio: payload.authorizations.useBio,
    show_on_site: payload.authorizations.showOnSite,
    use_in_proposals: payload.authorizations.useInProposals,
    allow_contact: payload.authorizations.allowContact
  });

  await supabase.from("internal_review").insert({
    partner_id: partner.id,
    origin: "Formulário público",
    pipeline_status: "Questionário respondido",
    relationship_status: "Novo",
    fit_kosmai: "Não avaliado",
    priority: "Não definida"
  });

  if (payload.trackSlugs.length) {
    const { data: tracks } = await supabase.from("tracks").select("id, slug").in("slug", payload.trackSlugs);
    if (tracks?.length) {
      await supabase.from("partner_tracks").insert(
        tracks.map((track) => ({
          partner_id: partner.id,
          track_id: track.id,
          declared_by_partner: true
        }))
      );
    }
  }

  if (payload.sectorSlugs.length) {
    const { data: sectors } = await supabase.from("sectors").select("id, slug").in("slug", payload.sectorSlugs);
    if (sectors?.length) {
      await supabase.from("partner_sectors").insert(
        sectors.map((sector) => ({
          partner_id: partner.id,
          sector_id: sector.id,
          declared_by_partner: true
        }))
      );
    }
  }

  if (payload.audienceSlugs.length) {
    const { data: audiences } = await supabase.from("audiences").select("id, slug").in("slug", payload.audienceSlugs);
    if (audiences?.length) {
      await supabase.from("partner_audiences").insert(
        audiences.map((audience) => ({
          partner_id: partner.id,
          audience_id: audience.id,
          declared_by_partner: true
        }))
      );
    }
  }

  if (payload.formatSlugs.length) {
    const { data: formats } = await supabase.from("formats").select("id, slug").in("slug", payload.formatSlugs);
    if (formats?.length) {
      await supabase.from("partner_formats").insert(
        formats.map((format) => ({
          partner_id: partner.id,
          format_id: format.id,
          declared_by_partner: true
        }))
      );
    }
  }

  return NextResponse.json({ ok: true, partnerId: partner.id });
}

export async function GET(request: NextRequest) {
  if (process.env.KOSMAI_APP_SURFACE === "form") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  if (isLocalMode()) {
    const partners = await listLocalPartners();
    return NextResponse.json({ partners });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("partners")
    .select(
      `
      *,
      internal_review(*),
      authorizations(*),
      partner_areas(area_name),
      partner_sectors(id, kosmai_validated, sectors(slug, name)),
      partner_tracks(id, kosmai_validated, tracks(slug, title, audience_group)),
      partner_audiences(id, kosmai_validated, audiences(slug, name)),
      partner_formats(id, kosmai_validated, formats(slug, name))
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ partners: data || [] });
}
