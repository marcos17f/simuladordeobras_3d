"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";

export default function Login() {
  const [criar, setCriar] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const router = useRouter();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api(`/api/auth/${criar ? "registrar" : "entrar"}`, { method: "POST", body: JSON.stringify({ email, senha }) });
      router.push("/");
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  return (
    <main>
      <h1>Obra 3D</h1>
      <form className="card" onSubmit={enviar}>
        <h2>{criar ? "Criar conta" : "Entrar"}</h2>
        <p><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" aria-label="E-mail" required autoComplete="email" /></p>
        <p><input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Senha (mínimo 8 caracteres)" aria-label="Senha" required minLength={8} maxLength={72} autoComplete={criar ? "new-password" : "current-password"} /></p>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="linha">
          <button className="on">{criar ? "Criar conta" : "Entrar"}</button>
          <button type="button" onClick={() => { setCriar(!criar); setErro(""); }}>{criar ? "Já tenho conta" : "Criar conta"}</button>
        </div>
      </form>
    </main>
  );
}
