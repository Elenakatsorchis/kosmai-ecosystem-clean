import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { AUDIENCE_OPTIONS, FORMAT_OPTIONS, SECTOR_OPTIONS, TRACKS } from "@/lib/catalog";
import { partnerSubmissionSchema } from "@/lib/validators";
import type { z } from "zod";

type PartnerSubmission = z.infer<typeof partnerSubmissionSchema>;

type LocalDatabase = {
  partners: LocalPartner[];
};

type LocalPartner = Record<string, any> & {
  id: string;
  name: string;
  email: string;
  internal_review: Record<string, any>[];
  authorizations: Record<string, any>[];
  partner_tracks: Record<string, any>[];
  partner_sectors: Record<string, any>[];
  partner_audiences: Record<string, any>[];
  partner_formats: Record<string, any>[];
};

type ValidationPatch = {
  id: string;
  kosmai_validated: boolean;
};

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "local-db.json");
const uploadDir = path.join(process.cwd(), "public", "uploads", "local");

async function ensureLocalDatabase() {
  await mkdir(dataDir, { recursive: true });
  try {
    await readFile(dbPath, "utf8");
  } catch {
    await writeFile(dbPath, JSON.stringify({ partners: [] }, null, 2), "utf8");
  }
}

async function readDatabase(): Promise<LocalDatabase> {
  await ensureLocalDatabase();
  const raw = await readFile(dbPath, "utf8");
  const parsed = JSON.parse(raw) as LocalDatabase;
  return { partners: Array.isArray(parsed.partners) ? parsed.partners : [] };
}

async function writeDatabase(database: LocalDatabase) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dbPath, JSON.stringify(database, null, 2), "utf8");
}

function now() {
  return new Date().toISOString();
}

function bySlug<T extends { slug: string }>(items: T[], slug: string) {
  return items.find((item) => item.slug === slug);
}

function relationId(partnerId: string, slug: string) {
  return `${partnerId}__${slug}`;
}

async function saveLocalPhoto(partnerId: string, photo: File | null) {
  if (!(photo instanceof File) || photo.size === 0) return "";

  await mkdir(uploadDir, { recursive: true });
  const extension = path.extname(photo.name || "") || ".jpg";
  const filename = `${partnerId}-${Date.now()}${extension.toLowerCase()}`.replace(/[^a-z0-9_.-]/gi, "-");
  const targetPath = path.join(uploadDir, filename);
  const buffer = Buffer.from(await photo.arrayBuffer());
  await writeFile(targetPath, buffer);
  return `/uploads/local/${filename}`;
}

function buildLocalPartner(id: string, payload: PartnerSubmission, photoUrl: string): LocalPartner {
  const createdAt = now();

  return {
    id,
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
    photo_url: photoUrl,
    bio: payload.bio,
    availability: payload.availability,
    modality: payload.modality,
    travel_availability: payload.travelAvailability,
    experience_text: payload.experienceText,
    other_sector_suggestion: payload.otherSector,
    other_track_suggestion: payload.otherTrack,
    other_format_suggestion: payload.otherFormat,
    created_at: createdAt,
    updated_at: createdAt,
    partner_areas: payload.areas.map((area) => ({
      id: relationId(id, area),
      partner_id: id,
      area_name: area
    })),
    partner_materials: payload.materialsText
      ? [
          {
            id: randomUUID(),
            partner_id: id,
            materials_text: payload.materialsText
          }
        ]
      : [],
    authorizations: [
      {
        id: randomUUID(),
        partner_id: id,
        use_photo: payload.authorizations.usePhoto,
        use_bio: payload.authorizations.useBio,
        show_on_site: payload.authorizations.showOnSite,
        use_in_proposals: payload.authorizations.useInProposals,
        allow_contact: payload.authorizations.allowContact
      }
    ],
    internal_review: [
      {
        id: randomUUID(),
        partner_id: id,
        origin: "Formulário público",
        identified_by: "",
        reason_for_interest: "",
        pipeline_status: "Questionário respondido",
        relationship_status: "Novo",
        fit_kosmai: "Não avaliado",
        priority: "Não definida",
        knowledge_score: null,
        practical_experience_score: null,
        didactics_score: null,
        communication_score: null,
        strategic_vision_score: null,
        kosmai_alignment_score: null,
        average_score: null,
        internal_notes: "",
        discard_reason: "",
        discard_notes: "",
        validated_at: null,
        updated_at: createdAt
      }
    ],
    partner_tracks: payload.trackSlugs
      .map((slug) => bySlug(TRACKS, slug))
      .filter(Boolean)
      .map((track: any) => ({
        id: relationId(id, track.slug),
        partner_id: id,
        track_id: track.slug,
        declared_by_partner: true,
        kosmai_validated: false,
        internal_notes: "",
        tracks: {
          id: track.slug,
          slug: track.slug,
          title: track.title,
          audience_group: track.audienceGroup,
          learning_outcome: track.learningOutcome
        }
      })),
    partner_sectors: payload.sectorSlugs
      .map((slug) => bySlug(SECTOR_OPTIONS, slug))
      .filter(Boolean)
      .map((sector: any) => ({
        id: relationId(id, sector.slug),
        partner_id: id,
        sector_id: sector.slug,
        declared_by_partner: true,
        kosmai_validated: false,
        internal_notes: "",
        sectors: {
          id: sector.slug,
          slug: sector.slug,
          name: sector.name
        }
      })),
    partner_audiences: payload.audienceSlugs
      .map((slug) => bySlug(AUDIENCE_OPTIONS, slug))
      .filter(Boolean)
      .map((audience: any) => ({
        id: relationId(id, audience.slug),
        partner_id: id,
        audience_id: audience.slug,
        declared_by_partner: true,
        kosmai_validated: false,
        internal_notes: "",
        audiences: {
          id: audience.slug,
          slug: audience.slug,
          name: audience.name
        }
      })),
    partner_formats: payload.formatSlugs
      .map((slug) => bySlug(FORMAT_OPTIONS, slug))
      .filter(Boolean)
      .map((format: any) => ({
        id: relationId(id, format.slug),
        partner_id: id,
        format_id: format.slug,
        declared_by_partner: true,
        kosmai_validated: false,
        internal_notes: "",
        formats: {
          id: format.slug,
          slug: format.slug,
          name: format.name
        }
      })),
    interactions: []
  };
}

export async function createLocalPartner(payload: PartnerSubmission, photo: File | null) {
  const id = randomUUID();
  const photoUrl = await saveLocalPhoto(id, photo);
  const partner = buildLocalPartner(id, payload, photoUrl);

  const database = await readDatabase();
  database.partners.unshift(partner);
  await writeDatabase(database);
  return partner;
}

export async function listLocalPartners() {
  const database = await readDatabase();
  return database.partners.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

export async function getLocalPartner(partnerId: string) {
  const database = await readDatabase();
  return database.partners.find((partner) => partner.id === partnerId) || null;
}

function updateValidations(items: Record<string, any>[], validations: ValidationPatch[] = []) {
  const validationMap = new Map(validations.map((item) => [item.id, item.kosmai_validated]));
  return items.map((item) => (validationMap.has(item.id) ? { ...item, kosmai_validated: validationMap.get(item.id) } : item));
}

export async function updateLocalPartner(partnerId: string, payload: Record<string, any>) {
  const database = await readDatabase();
  const index = database.partners.findIndex((partner) => partner.id === partnerId);
  if (index === -1) return null;

  const partner = database.partners[index];
  partner.updated_at = now();
  partner.internal_review = [{ ...(partner.internal_review?.[0] || {}), ...(payload.internalReview || {}), partner_id: partnerId, updated_at: now() }];
  if (payload.authorizations) {
    partner.authorizations = [{ ...(partner.authorizations?.[0] || {}), ...payload.authorizations, partner_id: partnerId }];
  }
  partner.partner_tracks = updateValidations(partner.partner_tracks || [], payload.trackValidations);
  partner.partner_sectors = updateValidations(partner.partner_sectors || [], payload.sectorValidations);
  partner.partner_audiences = updateValidations(partner.partner_audiences || [], payload.audienceValidations);
  partner.partner_formats = updateValidations(partner.partner_formats || [], payload.formatValidations);

  database.partners[index] = partner;
  await writeDatabase(database);
  return partner;
}

export async function exportLocalRows(type: string) {
  const partners = await listLocalPartners();

  if (type === "partners") {
    return partners.map(({ internal_review, authorizations, partner_tracks, partner_sectors, partner_audiences, partner_formats, partner_areas, partner_materials, interactions, ...partner }) => ({
      ...partner,
      sectors: (partner_sectors || []).map((item: any) => item.sectors?.name).filter(Boolean).join("; ")
    }));
  }

  if (type === "tracks") {
    return partners.flatMap((partner) =>
      (partner.partner_tracks || []).map((item: any) => ({
        partner_id: partner.id,
        partner_name: partner.name,
        partner_email: partner.email,
        audience_group: item.tracks?.audience_group,
        track: item.tracks?.title,
        declared_by_partner: item.declared_by_partner,
        kosmai_validated: item.kosmai_validated
      }))
    );
  }

  if (type === "audiences") {
    return partners.flatMap((partner) =>
      (partner.partner_audiences || []).map((item: any) => ({
        partner_id: partner.id,
        partner_name: partner.name,
        partner_email: partner.email,
        audience: item.audiences?.name,
        declared_by_partner: item.declared_by_partner,
        kosmai_validated: item.kosmai_validated
      }))
    );
  }

  if (type === "sectors") {
    return partners.flatMap((partner) =>
      (partner.partner_sectors || []).map((item: any) => ({
        partner_id: partner.id,
        partner_name: partner.name,
        partner_email: partner.email,
        sector: item.sectors?.name,
        declared_by_partner: item.declared_by_partner,
        kosmai_validated: item.kosmai_validated
      }))
    );
  }

  if (type === "formats") {
    return partners.flatMap((partner) =>
      (partner.partner_formats || []).map((item: any) => ({
        partner_id: partner.id,
        partner_name: partner.name,
        partner_email: partner.email,
        format: item.formats?.name,
        declared_by_partner: item.declared_by_partner,
        kosmai_validated: item.kosmai_validated
      }))
    );
  }

  if (type === "reviews") {
    return partners.map((partner) => {
      const review = partner.internal_review?.[0] || {};
      return {
        partner_id: partner.id,
        partner_name: partner.name,
        partner_email: partner.email,
        pipeline_status: review.pipeline_status,
        relationship_status: review.relationship_status,
        fit_kosmai: review.fit_kosmai,
        priority: review.priority,
        knowledge_score: review.knowledge_score,
        practical_experience_score: review.practical_experience_score,
        didactics_score: review.didactics_score,
        communication_score: review.communication_score,
        strategic_vision_score: review.strategic_vision_score,
        kosmai_alignment_score: review.kosmai_alignment_score,
        average_score: review.average_score,
        internal_notes: review.internal_notes,
        discard_reason: review.discard_reason
      };
    });
  }

  return null;
}
