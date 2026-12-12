"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Topo from "@/components/Topo";
import { api } from "@/lib/api";
import { normalizarDados } from "@/lib/planta";
import type { Dados } from "@/lib/types";
import Visualizador3D from "@/components/Visualizador3D";

/** Visão do cliente: só olha o 3D por etapas. Sem login, sem edição e sem preços. */
export default function Ver() {
  const { token } = useParams<{ token: string }>();
  const [obra, setObra] = useState<{ nome: string; dados: Dados } | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    api<{ nome: string; dados: unknown }>(`/api/publico/${token}`)
      .then((r) => setObra({ nome: r.nome, dados: normalizarDados(r.dados) }))
      .catch(() => setErro("Link inválido ou desativado."));
  }, [token]);

  if (!obra) return <main><p className={erro ? "erro" : "mut"}>{erro || "Carregando..."}</p></main>;
  return (
    <>
    <Topo publico><span className="topo-chip">Visualização do projeto</span></Topo>
    <main>
      <Visualizador3D dados={obra.dados} titulo={obra.nome} altura="calc(100vh - 100px)" />
    </main>
    </>
  );
}
