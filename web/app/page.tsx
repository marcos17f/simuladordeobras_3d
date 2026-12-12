"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Topo from "@/components/Topo";
import { api } from "@/lib/api";
import { vazio } from "@/lib/planta";

type Resumo = { id: number; nome: string; atualizadoEm: string };

export default function Inicio() {
  const [lista, setLista] = useState<Resumo[]>([]);
  const [carregou, setCarregou] = useState(false);
  const [nome, setNome] = useState("");
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState("");
  const router = useRouter();

  useEffect(() => {
    api<Resumo[]>("/api/projetos").then(setLista).catch((e) => setErro(e.message)).finally(() => setCarregou(true));
  }, []);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    if (criando) return;
    setCriando(true);
    setErro("");
    try {
      const p = await api<{ id: number }>("/api/projetos", {
        method: "POST", body: JSON.stringify({ nome, dados: JSON.stringify(vazio()) }),
      });
      router.push(`/projetos/${p.id}`);
    } catch (err) {
      setErro((err as Error).message);
      setCriando(false);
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
    <>
      <Topo><button className="topo-btn" onClick={sair}>Sair</button></Topo>
      <main>
        <section className="novo card">
          <div>
            <h1>Meus projetos</h1>
            <p className="mut">Dê um nome à obra para começar. Depois envie a planta.</p>
          </div>
          <form className="linha" onSubmit={criar}>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome da obra" aria-label="Nome da obra" required maxLength={120} />
            <button className="on" disabled={criando}>{criando ? "Criando..." : "Novo projeto"}</button>
          </form>
        </section>
        {erro && <p className="erro" role="alert">{erro}</p>}
        {carregou && lista.length === 0 && !erro && (
          <div className="vazio card"><b>Nenhum projeto ainda</b><span className="mut">Crie o primeiro acima.</span></div>
        )}
        <div className="projetos">
          {lista.map((p) => (
            <article key={p.id} className="projeto card">
              <Link href={`/projetos/${p.id}`} className="projeto-nome">{p.nome}</Link>
              <span className="mut">Atualizado em {new Date(p.atualizadoEm).toLocaleDateString("pt-BR")}</span>
              <div className="linha">
                <Link href={`/projetos/${p.id}`} className="btn on" aria-label={`Abrir ${p.nome}`}>Abrir</Link>
                <button onClick={() => excluir(p)} aria-label={`Excluir ${p.nome}`}>Excluir</button>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
