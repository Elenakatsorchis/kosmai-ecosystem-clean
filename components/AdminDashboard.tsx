"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AUDIENCE_OPTIONS, AVAILABILITY, FIT_OPTIONS, FORMAT_OPTIONS, PIPELINE_STATUSES, SECTOR_OPTIONS, TRACKS } from "@/lib/catalog";

type PartnerRow = any;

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

export function AdminDashboard() {
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    q: "",
    type: "",
    status: "",
    availability: "",
    fit: "",
    validated: "",
    trackSlug: "",
    sectorSlug: "",
    audienceSlug: "",
    formatSlug: "",
    showOnSite: ""
  });

  useEffect(() => {
    fetch("/api/partners")
      .then((response) => response.json())
      .then((payload) => setPartners(payload.partners || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return partners.filter((partner) => {
      const review = first(partner.internal_review);
      const q = filters.q.toLowerCase();
      const searchable = [partner.name, partner.email, partner.company, partner.city, partner.country]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const allValidated = [
        ...(partner.partner_tracks || []),
        ...(partner.partner_sectors || []),
        ...(partner.partner_audiences || []),
        ...(partner.partner_formats || [])
      ].some((item: any) => item.kosmai_validated);
      const auth = first(partner.authorizations);
      const hasTrack = !filters.trackSlug || (partner.partner_tracks || []).some((item: any) => item.tracks?.slug === filters.trackSlug);
      const hasSector = !filters.sectorSlug || (partner.partner_sectors || []).some((item: any) => item.sectors?.slug === filters.sectorSlug);
      const hasAudience =
        !filters.audienceSlug || (partner.partner_audiences || []).some((item: any) => item.audiences?.slug === filters.audienceSlug);
      const hasFormat = !filters.formatSlug || (partner.partner_formats || []).some((item: any) => item.formats?.slug === filters.formatSlug);
      const showOnSite = filters.showOnSite === "yes" ? Boolean(auth?.show_on_site) : filters.showOnSite === "no" ? !auth?.show_on_site : true;

      return (
        (!q || searchable.includes(q)) &&
        (!filters.type || partner.type === filters.type) &&
        (!filters.status || review?.pipeline_status === filters.status) &&
        (!filters.availability || partner.availability === filters.availability) &&
        (!filters.fit || review?.fit_kosmai === filters.fit) &&
        (!filters.validated || (filters.validated === "yes" ? allValidated : !allValidated)) &&
        hasTrack &&
        hasSector &&
        hasAudience &&
        hasFormat &&
        showOnSite
      );
    });
  }, [filters, partners]);

  const stats = useMemo(() => {
    const statusCount = (status: string) =>
      partners.filter((partner) => first(partner.internal_review)?.pipeline_status === status).length;
    return {
      total: partners.length,
      persons: partners.filter((partner) => partner.type === "person").length,
      organizations: partners.filter((partner) => partner.type === "organization").length,
      confirmed: statusCount("Confirmado"),
      active: statusCount("Parceiro ativo"),
      ambassadors: statusCount("Embaixador KOSMAI"),
      notInterested: statusCount("Não interessado"),
      discarded: statusCount("Descartado")
    };
  }, [partners]);

  const gaps = useMemo(() => {
    const used = new Set<string>();
    partners.forEach((partner) => {
      (partner.partner_tracks || []).forEach((item: any) => {
        if (item.tracks?.slug) used.add(item.tracks.slug);
      });
    });
    return TRACKS.filter((track) => !used.has(track.slug)).slice(0, 12);
  }, [partners]);

  const distributions = useMemo(() => {
    function countBy(values: string[]) {
      return Object.entries(
        values.reduce<Record<string, number>>((acc, value) => {
          acc[value] = (acc[value] || 0) + 1;
          return acc;
        }, {})
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8);
    }

    return {
      audiences: countBy(
        partners.flatMap((partner) => (partner.partner_audiences || []).map((item: any) => item.audiences?.name).filter(Boolean))
      ),
      tracks: countBy(partners.flatMap((partner) => (partner.partner_tracks || []).map((item: any) => item.tracks?.title).filter(Boolean))),
      sectors: countBy(partners.flatMap((partner) => (partner.partner_sectors || []).map((item: any) => item.sectors?.name).filter(Boolean))),
      formats: countBy(partners.flatMap((partner) => (partner.partner_formats || []).map((item: any) => item.formats?.name).filter(Boolean)))
    };
  }, [partners]);

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <a className="brand-lockup" href="/">
          <img className="brand-mark" src="/logos/kosmai-icon.svg" alt="KOSMAI" />
          <span>
            <span className="brand-name">KOSMAI</span>
            <span className="brand-signature">Gestão do Ecossistema</span>
          </span>
        </a>
        <form action="/api/admin/logout" method="post">
          <button className="button ghost" type="submit">
            Sair
          </button>
        </form>
      </header>

      <section className="admin-main">
        <div className="eyebrow">Painel interno</div>
        <h1>Curadoria, validação e gestão dos integrantes do ecossistema.</h1>

        <div className="metric-grid">
          <Metric label="Total de parceiros" value={stats.total} />
          <Metric label="Pessoas" value={stats.persons} />
          <Metric label="Organizações" value={stats.organizations} />
          <Metric label="Confirmados" value={stats.confirmed} />
          <Metric label="Parceiros ativos" value={stats.active} />
          <Metric label="Embaixadores" value={stats.ambassadors} />
          <Metric label="Não interessados" value={stats.notInterested} />
          <Metric label="Descartados" value={stats.discarded} />
        </div>

        <div className="section">
          <h2>Filtros</h2>
          <div className="toolbar">
            <input
              className="input"
              placeholder="Buscar por nome, empresa, e-mail..."
              value={filters.q}
              onChange={(event) => setFilters({ ...filters, q: event.target.value })}
            />
            <Select label="Tipo" value={filters.type} options={["person", "organization"]} onChange={(type) => setFilters({ ...filters, type })} />
            <Select label="Status" value={filters.status} options={[...PIPELINE_STATUSES]} onChange={(status) => setFilters({ ...filters, status })} />
            <Select label="Disponibilidade" value={filters.availability} options={[...AVAILABILITY]} onChange={(availability) => setFilters({ ...filters, availability })} />
            <Select label="Fit KOSMAI" value={filters.fit} options={[...FIT_OPTIONS]} onChange={(fit) => setFilters({ ...filters, fit })} />
            <Select label="Trilha" value={filters.trackSlug} options={TRACKS.map((track) => track.slug)} labels={Object.fromEntries(TRACKS.map((track) => [track.slug, track.title]))} onChange={(trackSlug) => setFilters({ ...filters, trackSlug })} />
            <Select label="Setor" value={filters.sectorSlug} options={SECTOR_OPTIONS.map((sector) => sector.slug)} labels={Object.fromEntries(SECTOR_OPTIONS.map((sector) => [sector.slug, sector.name]))} onChange={(sectorSlug) => setFilters({ ...filters, sectorSlug })} />
            <Select label="Público" value={filters.audienceSlug} options={AUDIENCE_OPTIONS.map((audience) => audience.slug)} labels={Object.fromEntries(AUDIENCE_OPTIONS.map((audience) => [audience.slug, audience.name]))} onChange={(audienceSlug) => setFilters({ ...filters, audienceSlug })} />
            <Select label="Formato" value={filters.formatSlug} options={FORMAT_OPTIONS.map((format) => format.slug)} labels={Object.fromEntries(FORMAT_OPTIONS.map((format) => [format.slug, format.name]))} onChange={(formatSlug) => setFilters({ ...filters, formatSlug })} />
          </div>
          <div className="actions">
            <div className="nav-actions">
              <Select
                label="Validação"
                value={filters.validated}
                options={["yes", "no"]}
                labels={{ yes: "Com validação", no: "Sem validação" }}
                onChange={(validated) => setFilters({ ...filters, validated })}
              />
              <Select
                label="Exibição no site"
                value={filters.showOnSite}
                options={["yes", "no"]}
                labels={{ yes: "Exibir no site", no: "Não exibir" }}
                onChange={(showOnSite) => setFilters({ ...filters, showOnSite })}
              />
            </div>
            <div className="nav-actions">
              {["partners", "tracks", "sectors", "audiences", "formats", "reviews"].map((type) => (
                <a className="button ghost" href={`/api/export/${type}`} key={type}>
                  CSV {type}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="section">
          <h2>Distribuição do ecossistema</h2>
          <div className="metric-grid">
            <Distribution title="Parceiros por público" items={distributions.audiences} />
            <Distribution title="Parceiros por trilha" items={distributions.tracks} />
            <Distribution title="Parceiros por setor" items={distributions.sectors} />
            <Distribution title="Parceiros por formato" items={distributions.formats} />
          </div>
        </div>

        <div className="section">
          <h2>Lista de parceiros</h2>
          {loading ? (
            <p>Carregando parceiros...</p>
          ) : (
            <div className="partner-list-stack">
              {filtered.length ? (
                <div className="partner-card-grid" aria-label="Parceiros cadastrados">
                  {filtered.map((partner) => {
                    const review = first(partner.internal_review);
                    return (
                      <Link className="partner-card" href={`/admin/partners/${partner.id}`} key={partner.id}>
                        {partner.photo_url ? (
                          <img className="partner-avatar" src={partner.photo_url} alt={`Foto ou logotipo de ${partner.name}`} />
                        ) : (
                          <span className="partner-avatar placeholder" aria-hidden="true">
                            {initials(partner.name) || "K"}
                          </span>
                        )}
                        <span className="partner-card-main">
                          <strong>{partner.name}</strong>
                          <span>{[partner.role, partner.company].filter(Boolean).join(" • ") || partner.email}</span>
                          <small>{review?.pipeline_status || "Sem status"} · {review?.fit_kosmai || "Não avaliado"}</small>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <p>Nenhum parceiro encontrado com os filtros selecionados.</p>
              )}

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Parceiro</th>
                      <th>Tipo</th>
                      <th>Status</th>
                      <th>Fit</th>
                      <th>Trilhas</th>
                      <th>Formatos</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((partner) => {
                      const review = first(partner.internal_review);
                      return (
                        <tr key={partner.id}>
                          <td>
                            <div className="partner-table-name">
                              {partner.photo_url ? (
                                <img className="partner-avatar small" src={partner.photo_url} alt={`Foto ou logotipo de ${partner.name}`} />
                              ) : (
                                <span className="partner-avatar small placeholder" aria-hidden="true">
                                  {initials(partner.name) || "K"}
                                </span>
                              )}
                              <span>
                                <strong>{partner.name}</strong>
                                <br />
                                <span className="hint">{partner.email}</span>
                              </span>
                            </div>
                          </td>
                          <td>{partner.type === "person" ? "Pessoa" : "Organização"}</td>
                          <td>{review?.pipeline_status || "Sem status"}</td>
                          <td>{review?.fit_kosmai || "Não avaliado"}</td>
                          <td>
                            <Tags values={(partner.partner_tracks || []).map((item: any) => item.tracks?.title).filter(Boolean).slice(0, 4)} />
                          </td>
                          <td>
                            <Tags values={(partner.partner_formats || []).map((item: any) => item.formats?.name).filter(Boolean).slice(0, 4)} />
                          </td>
                          <td>
                            <Link className="text-link" href={`/admin/partners/${partner.id}`}>
                              Abrir
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="section">
          <h2>Gaps de trilhas sem parceiros</h2>
          <p>Primeiras trilhas sem parceiros declarados no momento.</p>
          <div className="tag-list">
            {gaps.map((track) => (
              <span className="tag" key={track.slug}>
                {track.title}
              </span>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

function Distribution({ title, items }: { title: string; items: [string, number][] }) {
  return (
    <div className="metric">
      <span>{title}</span>
      <div className="tag-list">
        {items.length ? (
          items.map(([label, value]) => (
            <span className="tag" key={label}>
              {label}: {value}
            </span>
          ))
        ) : (
          <span className="hint">Sem dados ainda</span>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="metric">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function Select({
  label,
  value,
  options,
  labels = {},
  onChange
}: {
  label: string;
  value: string;
  options: readonly string[];
  labels?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <select className="select" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{label}</option>
      {options.map((option) => (
        <option value={option} key={option}>
          {labels[option] || option}
        </option>
      ))}
    </select>
  );
}

function Tags({ values }: { values: string[] }) {
  if (!values.length) return <span className="hint">-</span>;
  return (
    <div className="tag-list">
      {values.map((value) => (
        <span className="tag" key={value}>
          {value}
        </span>
      ))}
    </div>
  );
}
