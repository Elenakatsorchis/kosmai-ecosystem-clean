import { z } from "zod";

export const partnerSubmissionSchema = z.object({
  type: z.enum(["person", "organization"]),
  name: z.string().min(2),
  role: z.string().optional().default(""),
  company: z.string().optional().default(""),
  city: z.string().optional().default(""),
  country: z.string().optional().default(""),
  email: z.string().email(),
  phone: z.string().optional().default(""),
  linkedin: z.string().optional().default(""),
  website: z.string().optional().default(""),
  bio: z.string().max(1000).optional().default(""),
  areas: z.array(z.string()).default([]),
  sectorSlugs: z.array(z.string()).default([]),
  trackSlugs: z.array(z.string()).default([]),
  audienceSlugs: z.array(z.string()).default([]),
  formatSlugs: z.array(z.string()).default([]),
  otherSector: z.string().optional().default(""),
  otherTrack: z.string().optional().default(""),
  otherFormat: z.string().optional().default(""),
  experienceText: z.string().optional().default(""),
  materialsText: z.string().optional().default(""),
  availability: z.string().optional().default(""),
  modality: z.array(z.string()).default([]),
  travelAvailability: z.string().optional().default(""),
  authorizations: z.object({
    usePhoto: z.boolean().default(false),
    useBio: z.boolean().default(false),
    showOnSite: z.boolean().default(false),
    useInProposals: z.boolean().default(false),
    allowContact: z.boolean().default(false)
  })
});
