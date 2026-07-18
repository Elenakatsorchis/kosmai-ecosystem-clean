"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  AREAS,
  AUDIENCE_OPTIONS,
  AVAILABILITY,
  FORMAT_OPTIONS,
  MODALITIES,
  SECTOR_OPTIONS,
  TRACK_GROUPS,
  TRAVEL_AVAILABILITY
} from "@/lib/catalog";

type AuthKey = "usePhoto" | "useBio" | "showOnSite" | "useInProposals" | "allowContact";

const initialAuthorizations: Record<AuthKey, boolean> = {
  usePhoto: false,
  useBio: false,
  showOnSite: false,
  useInProposals: false,
  allowContact: false
};

export function PublicPartnerForm() {
  const [type, setType] = useState("person");
  const [trackSlugs, setTrackSlugs] = useState<string[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [sectorSlugs, setSectorSlugs] = useState<string[]>([]);
  const [audienceSlugs, setAudienceSlugs] = useState<string[]>([]);
  const [formatSlugs, setFormatSlugs] = useState<string[]>([]);
  const [modality, setModality] = useState<string[]>([]);
  const [authorizations, setAuthorizations] = useState(initialAuthorizations);
  const [bioCount, setBioCount] = useState(0);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const progress = useMemo(() => {
    const checks = [
      trackSlugs.length > 0,
      areas.length > 0,
      sectorSlugs.length > 0,
      audienceSlugs.length > 0,
      formatSlugs.length > 0,
      modality.length > 0,
      Object.values(authorizations).some(Boolean)
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [areas.length, audienceSlugs.length, authorizations, formatSlugs.length, modality.length, sectorSlugs.length, trackSlugs.length]);

  function toggle(value: string, list: string[], setList: (next: string[]) => void) {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");

    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("type", type);
    data.set("areas", JSON.stringify(areas));
    data.set("sectorSlugs", JSON.stringify(sectorSlugs));
    data.set("trackSlugs", JSON.stringify(trackSlugs));
    data.set("audienceSlugs", JSON.stringify(audienceSlugs));
    data.set("formatSlugs", JSON.stringify(formatSlugs));
    data.set("modality", JSON.stringify(modality));
    data.set("authorizations", JSON.stringify(authorizations));

    const response = await fetch("/api/partners", {
      method: "POST",
      body: data
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setStatus("error");
      setMessage(payload.error || "Não foi possível enviar o formulário. Tente novamente.");
      return;
    }

    form.reset();
    setTrackSlugs([]);
    setAreas([]);
    setSectorSlugs([]);
    setAudienceSlugs([]);
    setFormatSlugs([]);
    setModality([]);
    setAuthorizations(initialAuthorizations);
    setBioCount(0);
    setStatus("success");
    setMessage("Obrigada. As informações foram recebidas e serão analisadas pela KOSMAI.");
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand-lockup" href="/">
          <img className="brand-mark" src="/logos/kosmai-icon.svg" alt="KOSMAI" />
          <span>
            <span className="brand-name">KOSMAI</span>
            <span className="brand-signature">Inteligência humana para adoção de IA</span>
          </span>
        </a>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow">Ecossistema de Conhecimento</div>
          <h1>Formulário de Integração ao Ecossistema de Conhecimento KOSMAI</h1>
          <p className="lead">
            A KOSMAI atua como curadora e orquestradora de um ecossistema multidisciplinar de conhecimento voltado
            ao desenvolvimento das capacidades humanas e organizacionais necessárias para prosperar na era da
            Inteligência Artificial.
          </p>
        </div>
        <aside className="hero-card">
          <strong>5-10</strong>
          <span>
            minutos de preenchimento. O envio não representa contratação, credenciamento automático ou compromisso de
            participação em projetos específicos.
          </span>
        </aside>
      </section>

      <div className="container">
        <form className="form-layout" onSubmit={handleSubmit}>
          <aside className="progress-panel">
            <h2>Preenchimento</h2>
            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <div className="progress-list">
              <span className="progress-item">
                <span>Trilhas</span>
                <strong>{trackSlugs.length}</strong>
              </span>
              <span className="progress-item">
                <span>Áreas</span>
                <strong>{areas.length}</strong>
              </span>
              <span className="progress-item">
                <span>Setores</span>
                <strong>{sectorSlugs.length}</strong>
              </span>
              <span className="progress-item">
                <span>Públicos</span>
                <strong>{audienceSlugs.length}</strong>
              </span>
              <span className="progress-item">
                <span>Formatos</span>
                <strong>{formatSlugs.length}</strong>
              </span>
            </div>
          </aside>

          <div className="form-stack">
            <section className="section">
              <h2>Contexto</h2>
              <p>
                Este formulário tem como objetivo conhecer melhor sua experiência, áreas de atuação e possíveis formas
                de contribuição para futuras jornadas de aprendizagem, desenvolvimento, governança e transformação
                organizacional.
              </p>
            </section>

            <section className="section">
              <h2>Identificação</h2>
              <div className="field-grid">
                <div className="field">
                  <label>Tipo de integrante</label>
                  <select className="select" value={type} onChange={(event) => setType(event.target.value)}>
                    <option value="person">Pessoa Física</option>
                    <option value="organization">Organização</option>
                  </select>
                </div>
                <Input name="name" label="Nome completo ou nome da organização" required />
                <Input name="role" label="Cargo atual" />
                <Input name="company" label="Empresa atual" />
                <Input name="city" label="Cidade" />
                <Input name="country" label="País" />
                <Input name="email" label="E-mail" type="email" required />
                <Input name="phone" label="Telefone / WhatsApp" />
                <Input name="linkedin" label="LinkedIn" />
                <Input name="website" label="Site" />
                <div className="field full">
                  <label>Foto profissional ou logotipo</label>
                  <input className="input" type="file" name="photo" accept="image/*" />
                </div>
              </div>
            </section>

            <section className="section">
              <h2>Mini bio</h2>
              <p className="hint">
                Compartilhe uma breve apresentação profissional ou institucional destacando sua experiência, áreas de
                atuação e principais temas nos quais possui expertise.
              </p>
              <div className="field-grid">
                <div className="field full">
                  <textarea
                    className="textarea"
                    name="bio"
                    maxLength={1000}
                    onChange={(event) => setBioCount(event.target.value.length)}
                  />
                  <span className="hint">{bioCount}/1000 caracteres</span>
                </div>
              </div>
            </section>

            <ChoiceSection title="Principais áreas de atuação">
              <CheckboxGrid values={[...AREAS]} selected={areas} onToggle={(value) => toggle(value, areas, setAreas)} />
            </ChoiceSection>

            <ChoiceSection
              title="Setores com experiência comprovada na aplicação de IA"
              description="Selecione os setores nos quais você ou sua organização possuem experiência prática e comprovada na aplicação de Inteligência Artificial."
            >
              <CheckboxGrid
                values={SECTOR_OPTIONS.map((item) => item.name)}
                selected={SECTOR_OPTIONS.filter((item) => sectorSlugs.includes(item.slug)).map((item) => item.name)}
                onToggle={(name) => {
                  const slug = SECTOR_OPTIONS.find((item) => item.name === name)?.slug || name;
                  toggle(slug, sectorSlugs, setSectorSlugs);
                }}
              />
              <div className="field-grid">
                <Input name="otherSector" label="Outro setor" full />
              </div>
            </ChoiceSection>

            <section className="section">
              <h2>Trilhas KOSMAI</h2>
              <p>Selecione todas as trilhas em que você ou sua organização podem contribuir.</p>
              {TRACK_GROUPS.map((group) => (
                <details className="track-group" key={group.audience} open>
                  <summary>{group.audience}</summary>
                  <div className="track-options">
                    {group.tracks.map((track) => (
                      <label className="option" key={track.slug}>
                        <input
                          type="checkbox"
                          checked={trackSlugs.includes(track.slug)}
                          onChange={() => toggle(track.slug, trackSlugs, setTrackSlugs)}
                        />
                        {track.title}
                      </label>
                    ))}
                  </div>
                </details>
              ))}
              <div className="field-grid">
                <Input name="otherTrack" label="Outra trilha ou tema sugerido" full />
              </div>
            </section>

            <ChoiceSection title="Públicos com os quais possui experiência">
              <CheckboxGrid
                values={AUDIENCE_OPTIONS.map((item) => item.name)}
                selected={AUDIENCE_OPTIONS.filter((item) => audienceSlugs.includes(item.slug)).map((item) => item.name)}
                onToggle={(name) => {
                  const slug = AUDIENCE_OPTIONS.find((item) => item.name === name)?.slug || name;
                  toggle(slug, audienceSlugs, setAudienceSlugs);
                }}
              />
            </ChoiceSection>

            <ChoiceSection title="Formatos que pode entregar">
              <CheckboxGrid
                values={FORMAT_OPTIONS.map((item) => item.name)}
                selected={FORMAT_OPTIONS.filter((item) => formatSlugs.includes(item.slug)).map((item) => item.name)}
                onToggle={(name) => {
                  const slug = FORMAT_OPTIONS.find((item) => item.name === name)?.slug || name;
                  toggle(slug, formatSlugs, setFormatSlugs);
                }}
              />
              <div className="field-grid">
                <Input name="otherFormat" label="Outro formato" full />
              </div>
            </ChoiceSection>

            <section className="section">
              <h2>Experiência e materiais</h2>
              <div className="field-grid">
                <Textarea
                  name="experienceText"
                  label="Principais experiências, projetos ou realizações relacionadas aos temas selecionados"
                  full
                />
                <Textarea
                  name="materialsText"
                  label="Links que ajudem a conhecer melhor seu trabalho"
                  full
                />
              </div>
            </section>

            <section className="section">
              <h2>Disponibilidade</h2>
              <div className="field-grid">
                <RadioGroup name="availability" label="Disponibilidade" values={[...AVAILABILITY]} />
                <RadioGroup name="travelAvailability" label="Disponibilidade para viagens" values={[...TRAVEL_AVAILABILITY]} />
                <div className="field full">
                  <span className="label">Modalidade preferencial</span>
                  <CheckboxGrid values={[...MODALITIES]} selected={modality} onToggle={(value) => toggle(value, modality, setModality)} />
                </div>
              </div>
            </section>

            <section className="section">
              <h2>Autorizações</h2>
              <div className="option-grid">
                {[
                  ["usePhoto", "Autorizo a KOSMAI a utilizar minha foto/logotipo em materiais institucionais"],
                  ["useBio", "Autorizo a KOSMAI a utilizar minha mini bio em materiais institucionais"],
                  ["showOnSite", "Autorizo a KOSMAI a divulgar meu perfil no site"],
                  ["useInProposals", "Autorizo a KOSMAI a divulgar meu perfil em propostas comerciais"],
                  ["allowContact", "Autorizo a KOSMAI a entrar em contato para futuras oportunidades"]
                ].map(([key, label]) => (
                  <label className="option" key={key}>
                    <input
                      type="checkbox"
                      checked={authorizations[key as AuthKey]}
                      onChange={() =>
                        setAuthorizations((current) => ({
                          ...current,
                          [key]: !current[key as AuthKey]
                        }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="actions">
                <span className={status === "error" ? "message error" : status === "success" ? "message" : "hint"}>
                  {message || "As informações serão analisadas pela KOSMAI para identificação de oportunidades de colaboração."}
                </span>
                <button className="button" type="submit" disabled={status === "sending"}>
                  {status === "sending" ? "Enviando..." : "Enviar formulário"}
                </button>
              </div>
            </section>
          </div>
        </form>
      </div>
    </main>
  );
}

function Input({
  name,
  label,
  type = "text",
  required = false,
  full = false
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  full?: boolean;
}) {
  return (
    <div className={full ? "field full" : "field"}>
      <label htmlFor={name}>{label}</label>
      <input className="input" id={name} name={name} type={type} required={required} />
    </div>
  );
}

function Textarea({ name, label, full = false }: { name: string; label: string; full?: boolean }) {
  return (
    <div className={full ? "field full" : "field"}>
      <label htmlFor={name}>{label}</label>
      <textarea className="textarea" id={name} name={name} />
    </div>
  );
}

function ChoiceSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
      {children}
    </section>
  );
}

function CheckboxGrid({
  values,
  selected,
  onToggle
}: {
  values: string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="option-grid">
      {values.map((value) => (
        <label className="option" key={value}>
          <input type="checkbox" checked={selected.includes(value)} onChange={() => onToggle(value)} />
          {value}
        </label>
      ))}
    </div>
  );
}

function RadioGroup({ name, label, values }: { name: string; label: string; values: string[] }) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="option-grid">
        {values.map((value) => (
          <label className="option" key={value}>
            <input type="radio" name={name} value={value} />
            {value}
          </label>
        ))}
      </div>
    </div>
  );
}
