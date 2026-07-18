// Catálogo editável usado pelo formulário, painel admin e seed do Supabase.
// A matriz de trilhas vem do site KOSMAI para manter consistência.
// @ts-ignore - arquivo JS reaproveitado do site institucional.
import { ecosystemData } from "./ecosystemData";

export type CatalogTrack = {
  slug: string;
  audienceGroup: string;
  title: string;
  learningOutcome: string;
};

export type CatalogGroup = {
  audience: string;
  summary: string;
  tracks: CatalogTrack[];
};

export const AREAS = [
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
] as const;

export const SECTORS = [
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
] as const;

export const AUDIENCES = [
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
] as const;

export const FORMATS = [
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
] as const;

export const AVAILABILITY = [
  "Total",
  "Imediata",
  "Parcial",
  "Pontual",
  "Muito restrita",
  "Sem disponibilidade atualmente"
] as const;

export const MODALITIES = ["Presencial", "Online", "Híbrida"] as const;

export const TRAVEL_AVAILABILITY = ["Sim", "Não", "Eventualmente"] as const;

export const PIPELINE_STATUSES = [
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
] as const;

export const RELATIONSHIP_STATUSES = [
  "Novo",
  "Em avaliação",
  "Relacionamento ativo",
  "Em standby",
  "Encerrado"
] as const;

export const FIT_OPTIONS = ["Alto", "Médio", "Baixo", "Não avaliado"] as const;
export const PRIORITY_OPTIONS = ["Alta", "Média", "Baixa", "Não definida"] as const;

export const DISCARD_REASONS = [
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
] as const;

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const TRACK_GROUPS: CatalogGroup[] = ecosystemData.map((group: any) => ({
  audience: group.audience,
  summary: group.summary,
  tracks: group.tracks.map((track: any) => ({
    slug: `${slugify(group.audience)}__${slugify(track.title)}`,
    audienceGroup: group.audience,
    title: track.title,
    learningOutcome: track.outcome
  }))
}));

export const TRACKS = TRACK_GROUPS.flatMap((group) => group.tracks);

export const AUDIENCE_OPTIONS = AUDIENCES.map((name) => ({
  slug: slugify(name),
  name
}));

export const FORMAT_OPTIONS = FORMATS.map((name) => ({
  slug: slugify(name),
  name
}));

export const SECTOR_OPTIONS = SECTORS.map((name) => ({
  slug: slugify(name),
  name
}));
