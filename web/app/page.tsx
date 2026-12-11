"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { vazio } from "@/lib/planta";

type Resumo = { id: number; nome: string; atualizadoEm: string };

export default function Inicio() {
  const [lista, setLista] = useState<Resumo[]>([]);
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const router = useRouter();

  useEffect(() => {
    api<Resumo[]>("/api/projetos").then(setLista).catch((e) => setErro(e.message));
  }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    try {
      const p = await api<{ id: number }>("/api/projetos", {
        method: "POST", body: JSON.stringify({ nome, dados: JSON.stringify(vazio()) }),
      });
      router.push(`/projetos/${p.id}`);
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  async function sair() {
    await api("/api/auth/sair", { method: "POST" }).catch(() => undefined);
    router.push("/login");
  }

  async function excluir(p: Resumo) {
    if (!confirm(`Excluir o projeto "${p.nome}"? Não dá para desfazer.`)) return;
    try {
      await api(`/api/projetos/${p.id}`, { method: "DELETE" });
      setLista((l) => l.filter((x) => x.id !== p.id));
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  return (
    <main>
      <div className="linha"><h1>Obra 3D</h1><button onClick={sair}>Sair</button></div>
      <form className="card linha" onSubmit={criar}>
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome da obra" aria-label="Nome da obra" required maxLength={120} />
        <button className="on">Novo projeto</button>
      </form>
      {erro && <p className="erro">{erro}</p>}
      <div className="card">
        {lista.length === 0 && <p className="mut">Nenhum projeto ainda.</p>}
        {lista.map((p) => (
          <p key={p.id}>
            <Link href={`/projetos/${p.id}`}>{p.nome}</Link>{" "}
            <span className="mut">· {new Date(p.atualizadoEm).toLocaleDateString("pt-BR")}</span>{" "}
            <button onClick={() => excluir(p)} aria-label={`Excluir ${p.nome}`}>Excluir</button>
          </p>
        ))}
      </div>
    </main>
  );
}
