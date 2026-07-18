import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

const ADMIN_COOKIE = "kosmai_ecosystem_admin";

function isLoggedIn() {
  const expected = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || "kosmai-local-admin";
  return cookies().get(ADMIN_COOKIE)?.value === expected;
}

export default function LoginPage() {
  if (process.env.KOSMAI_APP_SURFACE === "form") {
    notFound();
  }

  if (isLoggedIn()) {
    redirect("/admin");
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand-lockup" href="/">
          <img className="brand-mark" src="/logos/kosmai-icon.svg" alt="KOSMAI" />
          <span>
            <span className="brand-name">KOSMAI</span>
            <span className="brand-signature">Ecossistema de Conhecimento</span>
          </span>
        </a>
      </header>
      <section className="hero">
        <div>
          <div className="eyebrow">Área interna</div>
          <h1>Curadoria e gestão do ecossistema.</h1>
          <p className="lead">Acesso reservado para gestão dos integrantes do Ecossistema de Conhecimento KOSMAI.</p>
        </div>
        <form className="hero-card" action="/api/admin/login" method="post">
          <div className="field">
            <label htmlFor="password">Senha administrativa</label>
            <input className="input" id="password" name="password" type="password" required />
          </div>
          <div className="actions">
            <button className="button secondary" type="submit">
              Entrar
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
