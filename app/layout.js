import "./globals.css";

export const metadata = {
  title: "Cadastro de Formações — Equipe de Currículo / SRE",
  description:
    "Registro de participantes das formações e informes da equipe técnica de currículo da Superintendência Regional de Ensino.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <div className="crest">SRE</div>
            <div>
              <h1>Equipe Técnica de Currículo</h1>
              <p>Superintendência Regional de Ensino · Formações e Informes</p>
            </div>
            <div className="spacer" />
            <a className="nav" href="/admin">Administrador</a>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
