"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";

const PASSOS = [
  ["1", "Envie a planta", "Foto ou desenho da planta baixa"],
  ["2", "Veja em 3D", "A obra montada etapa por etapa"],
  ["3", "Tenha o orçamento", "Estimativa e proposta em PDF"],
];

export default function Login() {
  const [criar, setCriar] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const router = useRouter();

  function trocar(novo: boolean) {
    setCriar(novo);
    setErro("");
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    try {
      await api(`/api/auth/${criar ? "registrar" : "entrar"}`, { method: "POST", body: JSON.stringify({ email, senha }) });
      router.push("/");
    } catch (err) {
      setErro((err as Error).message);
      setEnviando(false);
    }
  }

  return (
    <main className="auth">
      <section className="auth-marca" aria-hidden="true">
        <div className="auth-logo">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" /><path d="M3 7l9 5 9-5M12 12v10" />
          </svg>
          <span>Obra 3D</span>
        </div>
        <h2>Da planta ao 3D, com orçamento por etapa.</h2>
        <ol>
          {PASSOS.map(([n, t, d]) => (
            <li key={n}><b>{n}</b><span><strong>{t}</strong><small>{d}</small></span></li>
          ))}
        </ol>
      </section>

      <section className="auth-form">
        <form className="auth-card" onSubmit={enviar}>
          <h1>{criar ? "Crie sua conta" : "Bem-vindo de volta"}</h1>
          <p className="mut">{criar ? "Leva menos de um minuto." : "Entre para ver seus projetos."}</p>

          <div className="auth-abas" role="tablist">
            <button type="button" role="tab" aria-selected={!criar} className={!criar ? "ativa" : ""} onClick={() => trocar(false)}>Entrar</button>
            <button type="button" role="tab" aria-selected={criar} className={criar ? "ativa" : ""} onClick={() => trocar(true)}>Criar conta</button>
          </div>

          <label>E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" required autoComplete="email" autoFocus />
          </label>
          <label>Senha
            <span className="auth-senha">
              <input type={ver ? "text" : "password"} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder={criar ? "Mínimo de 8 caracteres" : "Sua senha"} required minLength={8} maxLength={72} autoComplete={criar ? "new-password" : "current-password"} />
              <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver}>{ver ? "Ocultar" : "Mostrar"}</button>
            </span>
          </label>
          <label className="auth-ver">
            <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} /> Mostrar senha
          </label>

          {erro && <p className="auth-erro" role="alert">{erro}</p>}

          <button className="auth-enviar" disabled={enviando}>
            {enviando ? "Aguarde..." : criar ? "Criar conta" : "Entrar"}
          </button>
          <p className="mut auth-troca">
            {criar ? "Já tem conta?" : "Ainda não tem conta?"}{" "}
            <button type="button" className="link" onClick={() => trocar(!criar)}>{criar ? "Entrar" : "Criar conta"}</button>
          </p>
        </form>
      </section>
    </main>
  );
}
