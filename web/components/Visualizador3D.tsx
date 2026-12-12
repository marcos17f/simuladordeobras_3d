"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { ETAPAS } from "@/lib/etapas";
import { brl } from "@/lib/proposta";
import type { Dados } from "@/lib/types";

const Cena3D = dynamic(() => import("@/components/Cena3D"), { ssr: false });
const VELOCIDADES = [0.5, 1, 2, 4];
const LEGENDA = [["#ded8cc", "Existente (mantido)"], ["#f2b134", "A demolir"], ["#8e949e", "Concreto armado"], ["#c4603a", "Tijolo novo"], ["#3f5373", "Telhado novo"]];
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Visualizador em tela cheia, no estilo da referência: cena atrás e painéis de vidro por cima. */
export default function Visualizador3D({ dados, titulo, custos, altura = "calc(100vh - 150px)" }: {
  dados: Dados; titulo: string; custos?: Record<string, number>; altura?: string;
}) {
  const [etapa, setEtapa] = useState(ETAPAS.length - 1);
  const [tocando, setTocando] = useState(false);
  const [vel, setVel] = useState(1);
  const [oculto, setOculto] = useState(false);
  const [hora, setHora] = useState(660);
  const [sombras, setSombras] = useState(true);
  const [semTeto, setSemTeto] = useState(false);
  const [andando, setAndando] = useState(false);
  const teclas = useMemo(() => new Set<string>(), []);
  const ultima = ETAPAS.length - 1;
  const [id, nome, descricao] = ETAPAS[etapa];
  const custo = custos?.[id];

  useEffect(() => {
    if (!tocando) return;
    const t = setTimeout(() => (etapa < ultima ? setEtapa(etapa + 1) : setTocando(false)), 2200 / VELOCIDADES[vel]);
    return () => clearTimeout(t);
  }, [tocando, etapa, vel, ultima]);

  function iniciar() {
    if (!tocando && etapa === ultima) setEtapa(0);
    setTocando(!tocando);
  }

  const aoTeclar = useRef<(e: KeyboardEvent) => void>(() => {});
  aoTeclar.current = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element | null)?.closest?.("input, textarea, select, button")) return;
    const k = e.key;
    if (k === " ") { e.preventDefault(); iniciar(); }
    else if (k === "Enter") setAndando((a) => !a);
    else if (k.toLowerCase() === "h") setOculto((o) => !o);
    else if (k === "-") setVel((v) => Math.max(0, v - 1));
    else if (k === "+" || k === "=") setVel((v) => Math.min(VELOCIDADES.length - 1, v + 1));
    else if (!andando && k === "ArrowRight") { setTocando(false); setEtapa((s) => Math.min(ultima, s + 1)); }
    else if (!andando && k === "ArrowLeft") { setTocando(false); setEtapa((s) => Math.max(0, s - 1)); }
  };

  useEffect(() => {
    const f = (e: KeyboardEvent) => aoTeclar.current(e);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  const botao = (k: string, txt: string) => (
    <button
      onPointerDown={() => teclas.add(k)}
      onPointerUp={() => teclas.delete(k)}
      onPointerLeave={() => teclas.delete(k)}
      onPointerCancel={() => teclas.delete(k)}
      onBlur={() => teclas.delete(k)}
    >{txt}</button>
  );

  return (
    <div className={`viz ${oculto ? "oculto" : ""} ${andando ? "anda" : ""}`} style={{ height: altura }}>
      <Cena3D cheia dados={dados} etapa={etapa} andando={andando} semTeto={semTeto} hora={hora / 60} sombras={sombras} teclas={teclas} />

      <button className="viz-olho" onClick={() => setOculto(!oculto)} aria-pressed={oculto} title="Mostrar ou ocultar menus (H)" aria-label={oculto ? "Mostrar menus" : "Ocultar menus"}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{oculto && <path d="M3 3l18 18" />}
        </svg>
      </button>

      <div className="viz-marca">{titulo}<small>arraste para girar · roda = zoom · espaço = animar · setas = etapa · − + = velocidade · Enter = caminhar · H = ocultar menus</small></div>

      <div className="viz-legenda">
        {LEGENDA.map(([cor, txt]) => <div key={txt}><i style={{ background: cor }} />{txt}</div>)}
      </div>

      <details className="viz-opcoes">
        <summary>Opções</summary>
        <label>Hora do dia <output>{hhmm(hora)}</output>
          <input type="range" min={0} max={1439} value={hora} onChange={(e) => setHora(+e.target.value)} aria-label="Hora do dia" />
        </label>
        <label><input type="checkbox" checked={sombras} onChange={(e) => setSombras(e.target.checked)} /> Sombras do sol</label>
        <label><input type="checkbox" checked={semTeto} onChange={(e) => setSemTeto(e.target.checked)} /> Telhado transparente <small>(vista de cima)</small></label>
      </details>

      {andando && <div className="viz-pad" aria-label="Controles de caminhada">{botao("w", "▲")}<span>{botao("a", "◀")}{botao("s", "▼")}{botao("d", "▶")}</span></div>}

      <div className="viz-painel">
        <div className="viz-cab"><h2>{etapa + 1}. {nome}</h2>{custo !== undefined && <span>Custo desta etapa: {brl(custo)}</span>}</div>
        <p className="viz-desc">{descricao}</p>
        <div className="viz-linha">
          <button className="viz-play" onClick={iniciar}>{tocando ? "⏸ Pausar" : "▶ Animar"}</button>
          <button className="viz-btn viz-vel" onClick={() => setVel((vel + 1) % VELOCIDADES.length)} title="Velocidade da animação (− e +)" aria-label={`Velocidade ${VELOCIDADES[vel]}×`}>{VELOCIDADES[vel]}×</button>
          <input type="range" min={0} max={ultima} step={1} value={etapa} onChange={(e) => { setTocando(false); setEtapa(+e.target.value); }} aria-label="Etapa da obra" />
          <button className={`viz-btn viz-andar ${andando ? "ativo" : ""}`} onClick={() => setAndando(!andando)} title="Caminhar pela obra (Enter)">{andando ? "Sair" : "Caminhar"}</button>
        </div>
        <div className="viz-ticks">
          {ETAPAS.map(([k, n], i) => <button key={k} className={i === etapa ? "on" : i < etapa ? "feita" : ""} onClick={() => { setTocando(false); setEtapa(i); }}>{n}</button>)}
        </div>
      </div>
    </div>
  );
}
