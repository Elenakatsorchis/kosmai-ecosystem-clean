create extension if not exists pgcrypto;

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('person', 'organization')),
  name text not null,
  role text,
  company text,
  city text,
  country text,
  email text not null,
  phone text,
  linkedin text,
  website text,
  photo_url text,
  bio text,
  availability text,
  modality text[] default '{}',
  travel_availability text,
  experience_text text,
  other_sector_suggestion text,
  other_track_suggestion text,
  other_format_suggestion text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  audience_group text not null,
  title text not null,
  learning_outcome text,
  created_at timestamptz not null default now(),
  unique (audience_group, title)
);

create table if not exists public.partner_tracks (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  declared_by_partner boolean not null default true,
  kosmai_validated boolean not null default false,
  internal_notes text,
  unique (partner_id, track_id)
);

create table if not exists public.audiences (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique
);

create table if not exists public.partner_audiences (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  audience_id uuid not null references public.audiences(id) on delete cascade,
  declared_by_partner boolean not null default true,
  kosmai_validated boolean not null default false,
  internal_notes text,
  unique (partner_id, audience_id)
);

create table if not exists public.formats (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique
);

create table if not exists public.sectors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique
);

create table if not exists public.areas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique
);

create table if not exists public.pipeline_statuses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  position int not null default 0
);

create table if not exists public.discard_reasons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique
);

create table if not exists public.partner_formats (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  format_id uuid not null references public.formats(id) on delete cascade,
  declared_by_partner boolean not null default true,
  kosmai_validated boolean not null default false,
  internal_notes text,
  unique (partner_id, format_id)
);

create table if not exists public.partner_sectors (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  sector_id uuid not null references public.sectors(id) on delete cascade,
  declared_by_partner boolean not null default true,
  kosmai_validated boolean not null default false,
  internal_notes text,
  unique (partner_id, sector_id)
);

create table if not exists public.partner_areas (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  area_name text not null
);

create table if not exists public.partner_materials (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  materials_text text
);

create table if not exists public.authorizations (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null unique references public.partners(id) on delete cascade,
  use_photo boolean not null default false,
  use_bio boolean not null default false,
  show_on_site boolean not null default false,
  use_in_proposals boolean not null default false,
  allow_contact boolean not null default false
);

create table if not exists public.internal_review (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null unique references public.partners(id) on delete cascade,
  origin text default 'Formulário público',
  identified_by text,
  reason_for_interest text,
  pipeline_status text not null default 'Questionário respondido',
  relationship_status text default 'Novo',
  fit_kosmai text default 'Não avaliado',
  priority text default 'Não definida',
  knowledge_score int check (knowledge_score between 1 and 5),
  practical_experience_score int check (practical_experience_score between 1 and 5),
  didactics_score int check (didactics_score between 1 and 5),
  communication_score int check (communication_score between 1 and 5),
  strategic_vision_score int check (strategic_vision_score between 1 and 5),
  kosmai_alignment_score int check (kosmai_alignment_score between 1 and 5),
  average_score numeric(4,2),
  internal_notes text,
  discard_reason text,
  discard_notes text,
  validated_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.interactions (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  date date not null default current_date,
  interaction_type text,
  summary text,
  next_step text,
  next_step_date date,
  responsible text,
  created_at timestamptz not null default now()
);

create index if not exists partners_type_idx on public.partners(type);
create index if not exists partners_email_idx on public.partners(email);
create index if not exists tracks_slug_idx on public.tracks(slug);
create index if not exists sectors_slug_idx on public.sectors(slug);
create index if not exists areas_slug_idx on public.areas(slug);
create index if not exists pipeline_statuses_slug_idx on public.pipeline_statuses(slug);
create index if not exists discard_reasons_slug_idx on public.discard_reasons(slug);
create index if not exists internal_review_pipeline_idx on public.internal_review(pipeline_status);
create index if not exists partner_tracks_partner_idx on public.partner_tracks(partner_id);
create index if not exists partner_sectors_partner_idx on public.partner_sectors(partner_id);
create index if not exists partner_audiences_partner_idx on public.partner_audiences(partner_id);
create index if not exists partner_formats_partner_idx on public.partner_formats(partner_id);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists partners_set_updated_at on public.partners;
create trigger partners_set_updated_at
before update on public.partners
for each row execute function public.set_updated_at();

drop trigger if exists internal_review_set_updated_at on public.internal_review;
create trigger internal_review_set_updated_at
before update on public.internal_review
for each row execute function public.set_updated_at();

insert into storage.buckets (id, name, public)
values ('partner-assets', 'partner-assets', true)
on conflict (id) do nothing;
