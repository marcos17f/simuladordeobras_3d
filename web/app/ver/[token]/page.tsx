"use client";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { vazio } from "@/lib/planta";
import type { Dados } from "@/lib/types";
import { ETAPAS } from "@/components/Cena3D";

const Cena3D = dynamic(() => import("@/components/Cena3D"), { ssr: false });

/** Visão do cliente: só olha o 3D por etapas. Sem login, sem edição e sem preços. */
export default function Ver() {
  const { token } = useParams<{ token: string }>();
  const [obra, setObra] = useState<{ nome: string; dados: Dados } | null>(null);
  const [etapa, setEtapa] = useState(ETAPAS.length - 1);
  const [erro, setErro] = useState("");

  useEffect(() => {
    api<{ nome: string; dados: Partial<Dados> }>(`/api/publico/${token}`)
      .then((r) => setObra({ nome: r.nome, dados: { ...vazio(), ...r.dados } }))
      .catch(() => setErro("Link inválido ou desativado."));
  }, [token]);

  if (!obra) return <main><p className={erro ? "erro" : "mut"}>{erro || "Carregando..."}</p></main>;
  return (
    <main>
      <h2>{obra.nome}</h2>
      <div className="etapas">
        {ETAPAS.map(([k, n], i) => <button key={k} className={i === etapa ? "on" : ""} onClick={() => setEtapa(i)}>{n}</button>)}
      </div>
      <Cena3D dados={obra.dados} etapa={etapa} />
    </main>
  );
}
