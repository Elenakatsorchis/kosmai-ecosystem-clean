import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ecosystemData } from "../lib/ecosystemData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(__dirname, "..", "supabase", "seed.sql");

const areas = [
  "Estratégia",
  "Governança Corporativa",
  "Inteligência Artificial",
  "Transformação Digital",
  "Transformação Organizacional",
  "Capital Humano",
  "Liderança",
  "Inovação",
  "Marketing",
  "Comercial e Vendas",
  "Finanças",
  "Tecnologia",
  "Dados e Analytics",
  "Cybersecurity",
  "LGPD e Privacidade",
  "Compliance",
  "Educação Corporativa",
  "Outro"
];

const audiences = [
  "Conselho de Administração",
  "Comitês",
  "Sócios e Acionistas",
  "C-Level",
  "Diretores",
  "Gestores",
  "RH",
  "Marketing",
  "Comercial",
  "Finanças",
  "Tecnologia",
  "Operações",
  "Colaboradores em Geral"
];

const formats = [
  "Keynote",
  "Palestra",
  "Executive Briefing",
  "Board Program",
  "Workshop",
  "Bootcamp",
  "Learning Sprint",
  "Mentoria",
  "Advisory",
  "Consultoria",
  "Painel",
  "Mesa-redonda",
  "Webinar",
  "Curso ao vivo",
  "Curso gravado",
  "Academia Corporativa",
  "Lab / Experiência Imersiva"
];

const sectors = [
  "Agronegócio",
  "Automotivo",
  "Bancos e Serviços Financeiros",
  "Bens de Consumo",
  "Construção e Infraestrutura",
  "Educação",
  "Energia",
  "Farmacêutico",
  "Governo e Setor Público",
  "Indústria",
  "Jurídico",
  "Logística e Transporte",
  "Manufatura",
  "Mineração",
  "Saúde",
  "Seguros",
  "Tecnologia",
  "Telecomunicações",
  "Varejo e E-commerce",
  "Outro"
];

const pipelineStatuses = [
  "Mapeado",
  "Contatado",
  "Reunião agendada",
  "Interessado",
  "Questionário enviado",
  "Questionário respondido",
  "Confirmado",
  "Parceiro ativo",
  "Embaixador KOSMAI",
  "Não interessado",
  "Descartado"
];

const discardReasons = [
  "Conteúdo superficial",
  "Conhecimento insuficiente",
  "Pouca experiência prática",
  "Excesso de viés comercial",
  "Não alinhado à KOSMAI",
  "Perfil excessivamente acadêmico",
  "Perfil excessivamente técnico",
  "Reputação questionável",
  "Comunicação e apresentação insuficientes",
  "Didática insuficiente",
  "Baixa capacidade para público executivo",
  "Conteúdo repetitivo",
  "Sem disponibilidade",
  "Não teve interesse",
  "Conflito comercial",
  "Outro"
];

function sql(value) {
  return String(value ?? "").replace(/'/g, "''");
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function insertSimpleTable(tableName, values) {
  return [
    `insert into public.${tableName} (slug, name) values`,
    values.map((name, index) => `  ('${slugify(name)}', '${sql(name)}')${index === values.length - 1 ? "" : ","}`).join("\n") +
      "\non conflict (slug) do update set name = excluded.name;"
  ].join("\n");
}

const tracks = ecosystemData.flatMap((group) =>
  group.tracks.map((track) => ({
    slug: `${slugify(group.audience)}__${slugify(track.title)}`,
    audienceGroup: group.audience,
    title: track.title,
    outcome: track.outcome
  }))
);

const lines = [
  "-- Seed estrutural do Ecossistema de Conhecimento KOSMAI.",
  "-- Execute depois de supabase/schema.sql.",
  "-- Este arquivo não cria parceiros fictícios.",
  "",
  insertSimpleTable("areas", areas),
  "",
  insertSimpleTable("audiences", audiences),
  "",
  insertSimpleTable("formats", formats),
  "",
  insertSimpleTable("sectors", sectors),
  "",
  "insert into public.pipeline_statuses (slug, name, position) values",
  pipelineStatuses
    .map((name, index) => `  ('${slugify(name)}', '${sql(name)}', ${index + 1})${index === pipelineStatuses.length - 1 ? "" : ","}`)
    .join("\n") + "\non conflict (slug) do update set name = excluded.name, position = excluded.position;",
  "",
  insertSimpleTable("discard_reasons", discardReasons),
  "",
  "insert into public.tracks (slug, audience_group, title, learning_outcome) values",
  tracks
    .map(
      (track, index) =>
        `  ('${track.slug}', '${sql(track.audienceGroup)}', '${sql(track.title)}', '${sql(track.outcome)}')${
          index === tracks.length - 1 ? "" : ","
        }`
    )
    .join("\n") +
    "\non conflict (slug) do update set audience_group = excluded.audience_group, title = excluded.title, learning_outcome = excluded.learning_outcome;"
];

fs.writeFileSync(out, `${lines.join("\n")}\n`, "utf8");
console.log(`Seed estrutural gerado em ${out}`);
