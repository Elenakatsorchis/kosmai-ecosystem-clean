"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  DISCARD_REASONS,
  FIT_OPTIONS,
  PIPELINE_STATUSES,
  PRIORITY_OPTIONS,
  RELATIONSHIP_STATUSES
} from "@/lib/catalog";

function first<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] || null;
  return value || null;
}

function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function PartnerDetail({ partnerId }: { partnerId: string }) {
  const [partner, setPartner] = useState<any>(null);
  const [review, setReview] = useState<any>({});
  const [authorizations, setAuthorizations] = useState<any>({});
  const [trackValidations, setTrackValidations] = useState<Record<string, boolean>>({});
  const [sectorValidations, setSectorValidations] = useState<Record<string, boolean>>({});
  const [audienceValidations, setAudienceValidations] = useState<Record<string, boolean>>({});
  const [formatValidations, setFormatValidations] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    fetch(`/api/partners/${partnerId}`)
      .then((response) => response.json())
      .then((payload) => {
        const nextPartner = payload.partner;
        setPartner(nextPartner);
        setReview(first(nextPartner.internal_review) || {});
        setAuthorizations(first(nextPartner.authorizations) || {});
        setTrackValidations(Object.fromEntries((nextPartner.partner_tracks || []).map((item: any) => [item.id, item.kosmai_validated])));
        setSectorValidations(Object.fromEntries((nextPartner.partner_sectors || []).map((item: any) => [item.id, item.kosmai_validated])));
        setAudienceValidations(Object.fromEntries((nextPartner.partner_audiences || []).map((item: any) => [item.id, item.kosmai_validated])));
        setFormatValidations(Object.fromEntries((nextPartner.partner_formats || []).map((item: any) => [item.id, item.kosmai_validated])));
      });
  }, [partnerId]);

  const average = useMemo(() => {
    const fields = [
      "knowledge_score",
      "practical_experience_score",
      "didactics_score",
      "communication_score",
      "strategic_vision_score",
      "kosmai_alignment_score"
    ];
    const values = fields.map((field) => Number(review[field])).filter((value) => Number.isFinite(value) && value > 0);
    if (!values.length) return "-";
    return (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2);
  }, [review]);

  async function save(markValidated = false) {
    setStatus("saving");
    const response = await fetch(`/api/partners/${partnerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        internalReview: review,
        authorizations,
        markValidated,
        trackValidations: Object.entries(trackValidations).map(([id, kosmai_validated]) => ({ id, kosmai_validated })),
        sectorValidations: Object.entries(sectorValidations).map(([id, kosmai_validated]) => ({ id, kosmai_validated })),
        audienceValidations: Object.entries(audienceValidations).map(([id, kosmai_validated]) => ({ id, kosmai_validated })),
        formatValidations: Object.entries(formatValidations).map(([id, kosmai_validated]) => ({ id, kosmai_validated }))
      })
    });
    setStatus(response.ok ? "saved" : "error");
  }

  if (!partner) {
    return (
      <main className="admin-main">
        <p>Carregando parceiro...</p>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link className="brand-lockup" href="/admin">
          <img className="brand-mark" src="/logos/kosmai-icon.svg" alt="KOSMAI" />
          <span>
            <span className="brand-name">KOSMAI</span>
            <span className="brand-signature">Perfil do integrante</span>
          </span>
        </Link>
        <Link className="button ghost" href="/admin">
          Voltar ao painel
        </Link>
      </header>

      <section className="admin-main">
        <div className="eyebrow">Curadoria</div>
        <div className="partner-profile-hero">
          {partner.photo_url ? (
            <img className="partner-avatar large" src={partner.photo_url} alt={`Foto ou logotipo de ${partner.name}`} />
          ) : (
            <span className="partner-avatar large placeholder" aria-hidden="true">
              {initials(partner.name) || "K"}
            </span>
          )}
          <div>
            <h1>{partner.name}</h1>
            <p className="lead">{partner.bio || "Sem mini bio informada."}</p>
          </div>
        </div>

        <div className="detail-grid">
          <div className="form-stack">
            <Card title="Dados do formulário">
              <Detail label="Tipo" value={partner.type === "person" ? "Pessoa Física" : "Organização"} />
              <Detail label="Cargo / Empresa" value={[partner.role, partner.company].filter(Boolean).join(" • ")} />
              <Detail label="Localização" value={[partner.city, partner.country].filter(Boolean).join(" • ")} />
              <Detail label="E-mail" value={partner.email} />
              <Detail label="Telefone" value={partner.phone} />
              <Detail label="LinkedIn" value={partner.linkedin} />
              <Detail label="Site" value={partner.website} />
              <Detail label="Foto / logotipo" value={partner.photo_url} />
              <Detail label="Disponibilidade" value={partner.availability} />
              <Detail label="Modalidade" value={(partner.modality || []).join(", ")} />
              <Detail label="Viagens" value={partner.travel_availability} />
              <Detail label="Outro setor" value={partner.other_sector_suggestion} />
              <Detail label="Experiência" value={partner.experience_text} />
              <Detail label="Materiais" value={first(partner.partner_materials)?.materials_text} />
            </Card>

            <ValidationCard
              title="Trilhas declaradas"
              items={(partner.partner_tracks || []).map((item: any) => ({
                id: item.id,
                title: item.tracks?.title,
                subtitle: item.tracks?.audience_group,
                checked: trackValidations[item.id]
              }))}
              onToggle={(id) => setTrackValidations((current) => ({ ...current, [id]: !current[id] }))}
            />
            <ValidationCard
              title="Setores declarados"
              items={(partner.partner_sectors || []).map((item: any) => ({
                id: item.id,
                title: item.sectors?.name,
                checked: sectorValidations[item.id]
              }))}
              onToggle={(id) => setSectorValidations((current) => ({ ...current, [id]: !current[id] }))}
            />
            <ValidationCard
              title="Públicos declarados"
              items={(partner.partner_audiences || []).map((item: any) => ({
                id: item.id,
                title: item.audiences?.name,
                checked: audienceValidations[item.id]
              }))}
              onToggle={(id) => setAudienceValidations((current) => ({ ...current, [id]: !current[id] }))}
            />
            <ValidationCard
              title="Formatos declarados"
              items={(partner.partner_formats || []).map((item: any) => ({
                id: item.id,
                title: item.formats?.name,
                checked: formatValidations[item.id]
              }))}
              onToggle={(id) => setFormatValidations((current) => ({ ...current, [id]: !current[id] }))}
            />
          </div>

          <aside className="form-stack">
            <Card title="Campos internos KOSMAI">
              <Select label="Status pipeline" value={review.pipeline_status || ""} options={[...PIPELINE_STATUSES]} onChange={(value) => setReview({ ...review, pipeline_status: value })} />
              <Select label="Relacionamento" value={review.relationship_status || ""} options={[...RELATIONSHIP_STATUSES]} onChange={(value) => setReview({ ...review, relationship_status: value })} />
              <Select label="Fit KOSMAI" value={review.fit_kosmai || ""} options={[...FIT_OPTIONS]} onChange={(value) => setReview({ ...review, fit_kosmai: value })} />
              <Select label="Prioridade" value={review.priority || ""} options={[...PRIORITY_OPTIONS]} onChange={(value) => setReview({ ...review, priority: value })} />
              <Input label="Origem" value={review.origin || ""} onChange={(value) => setReview({ ...review, origin: value })} />
              <Input label="Identificado por" value={review.identified_by || ""} onChange={(value) => setReview({ ...review, identified_by: value })} />
              <Textarea label="Razão de interesse" value={review.reason_for_interest || ""} onChange={(value) => setReview({ ...review, reason_for_interest: value })} />
              <Select label="Motivo de descarte" value={review.discard_reason || ""} options={[...DISCARD_REASONS]} onChange={(value) => setReview({ ...review, discard_reason: value })} />
              <Textarea label="Notas internas" value={review.internal_notes || ""} onChange={(value) => setReview({ ...review, internal_notes: value })} />
              <Textarea label="Notas de descarte" value={review.discard_notes || ""} onChange={(value) => setReview({ ...review, discard_notes: value })} />
            </Card>

            <Card title={`Avaliação KOSMAI • média ${average}`}>
              <div className="score-grid">
                {[
                  ["knowledge_score", "Conhecimento"],
                  ["practical_experience_score", "Experiência prática"],
                  ["didactics_score", "Didática"],
                  ["communication_score", "Comunicação"],
                  ["strategic_vision_score", "Visão estratégica"],
                  ["kosmai_alignment_score", "Alinhamento"]
                ].map(([key, label]) => (
                  <Input
                    key={key}
                    label={label}
                    type="number"
                    value={review[key] || ""}
                    onChange={(value) => setReview({ ...review, [key]: value ? Number(value) : null })}
                  />
                ))}
              </div>
            </Card>

            <Card title="Autorizações">
              {[
                ["use_photo", "Uso de foto/logotipo"],
                ["use_bio", "Uso de mini bio"],
                ["show_on_site", "Exibir no site"],
                ["use_in_proposals", "Usar em propostas"],
                ["allow_contact", "Contato futuro"]
              ].map(([key, label]) => (
                <label className="option" key={key}>
                  <input
                    type="checkbox"
                    checked={Boolean(authorizations[key])}
                    onChange={() => setAuthorizations({ ...authorizations, [key]: !authorizations[key] })}
                  />
                  {label}
                </label>
              ))}
            </Card>

            <div className="actions">
              <button className="button secondary" type="button" onClick={() => save(false)}>
                Salvar
              </button>
              <button className="button" type="button" onClick={() => save(true)}>
                Salvar e marcar validado
              </button>
            </div>
            <span className={status === "error" ? "message error" : status === "saved" ? "message" : "hint"}>
              {status === "saving" ? "Salvando..." : status === "saved" ? "Alterações salvas." : status === "error" ? "Erro ao salvar." : ""}
            </span>
          </aside>
        </div>
      </section>
    </main>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="detail-card">
      <h2>{title}</h2>
      <div className="form-stack">{children}</div>
    </section>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <strong>{label}</strong>
      <p className="hint">{value || "-"}</p>
    </div>
  );
}

function ValidationCard({
  title,
  items,
  onToggle
}: {
  title: string;
  items: { id: string; title: string; subtitle?: string; checked: boolean }[];
  onToggle: (id: string) => void;
}) {
  return (
    <Card title={title}>
      {items.length ? (
        <div className="option-grid">
          {items.map((item) => (
            <label className="option" key={item.id}>
              <input type="checkbox" checked={Boolean(item.checked)} onChange={() => onToggle(item.id)} />
              <span>
                <strong>{item.title}</strong>
                {item.subtitle ? <span className="hint"> {item.subtitle}</span> : null}
              </span>
            </label>
          ))}
        </div>
      ) : (
        <p>Nenhum item declarado.</p>
      )}
    </Card>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <div className="field">
      <label>{label}</label>
      <select className="select" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Selecionar</option>
        {options.map((option) => (
          <option value={option} key={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text"
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <input className="input" type={type} min={type === "number" ? 1 : undefined} max={type === "number" ? 5 : undefined} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea className="textarea" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
