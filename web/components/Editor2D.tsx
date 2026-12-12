"use client";
import { useRef, useState } from "react";
import { ajustar, comprimento, escalar, moverCanto, novoId, paredeRepetida } from "@/lib/planta";
import type { Dados, Parede, Status } from "@/lib/types";

type Modo = "selecionar" | "parede" | "porta" | "janela" | "ambiente";
const COR: Record<Status, string> = { existente: "#5b6478", nova: "#c4603a", demolir: "#f2b134" };
type Ponto = { x: number; z: number };

export function enquadrar(d: Dados) {
  const xs = d.paredes.flatMap((p) => [p.x1, p.x2]);
  const zs = d.paredes.flatMap((p) => [p.z1, p.z2]);
  if (d.fundo) { xs.push(0, d.fundo.w * d.fundo.mpp); zs.push(0, d.fundo.h * d.fundo.mpp); }
  if (!xs.length) return { x: -1, z: -1, w: 12, h: 10 };
  const x = Math.min(...xs), z = Math.min(...zs);
  return { x: x - 1, z: z - 1, w: Math.max(...xs) - x + 2, h: Math.max(...zs) - z + 2 };
}

/** Cantos únicos: paredes que se tocam compartilham o mesmo ponto. */
function cantos(d: Dados): Ponto[] {
  const m = new Map<string, Ponto>();
  for (const p of d.paredes) for (const c of [{ x: p.x1, z: p.z1 }, { x: p.x2, z: p.z2 }]) m.set(`${c.x.toFixed(4)}:${c.z.toFixed(4)}`, c);
  return [...m.values()];
}

export default function Editor2D({ dados, mudar }: { dados: Dados; mudar: (d: Dados, passo?: boolean) => void }) {
  const [modo, setModo] = useState<Modo>("selecionar");
  const [sel, setSel] = useState<string | null>(null);
  const [inicio, setInicio] = useState<Ponto | null>(null);
  const [medida, setMedida] = useState("");
  const [vista, setVista] = useState(() => enquadrar(dados));
  const svg = useRef<SVGSVGElement>(null);
  const arrasto = useRef<{ em: Ponto; primeiro: boolean } | null>(null);
  // último estado calculado: dois pointermove seguidos podem chegar antes de o React renderizar
  const vivo = useRef(dados);
  vivo.current = dados;
  const parede = dados.paredes.find((p) => p.id === sel);

  function ponto(e: React.PointerEvent): Ponto | null {
    const ctm = svg.current?.getScreenCTM();
    if (!ctm) return null;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: q.x, z: q.y };
  }

  /** Gruda em cantos existentes; senão, grade de 10 cm e linha reta. */
  function grudar(q: Ponto, ignorar?: Ponto): Ponto {
    const raio = vista.w * 0.015;
    for (const p of vivo.current.paredes)
      for (const c of [{ x: p.x1, z: p.z1 }, { x: p.x2, z: p.z2 }])
        if (Math.hypot(c.x - q.x, c.z - q.z) < raio && !(ignorar && Math.hypot(c.x - ignorar.x, c.z - ignorar.z) < 1e-4)) return c;
    const r = { x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10 };
    if (inicio) {
      if (Math.abs(r.x - inicio.x) < raio) r.x = inicio.x;
      if (Math.abs(r.z - inicio.z) < raio) r.z = inicio.z;
    }
    return r;
  }

  const trocar = (p: Parede) => mudar({ ...dados, paredes: dados.paredes.map((w) => (w.id === p.id ? p : w)) });

  function nomear(x: number, z: number, id?: string) {
    const atual = dados.ambientes.find((a) => a.id === id);
    const nome = prompt("Nome do ambiente (vazio para remover)", atual?.nome ?? "")?.trim().slice(0, 40);
    if (nome === undefined) return;
    if (!id) return nome ? mudar({ ...dados, ambientes: [...dados.ambientes, { id: novoId(), nome, x, z }] }) : undefined;
    mudar({ ...dados, ambientes: nome ? dados.ambientes.map((a) => (a.id === id ? { ...a, nome } : a)) : dados.ambientes.filter((a) => a.id !== id) });
  }

  function mover(e: React.PointerEvent) {
    const a = arrasto.current;
    if (!a) return;
    const p = ponto(e);
    if (!p) return;
    const q = grudar(p, a.em);
    if (q.x === a.em.x && q.z === a.em.z) return;
    const proximo = moverCanto(vivo.current, a.em, q);
    if (proximo.paredes.some((w) => comprimento(w) < 0.05)) return; // evita colapsar parede para comprimento zero
    vivo.current = proximo;
    mudar(vivo.current, a.primeiro);
    arrasto.current = { em: q, primeiro: false };
  }

  function clicarFundo(e: React.PointerEvent) {
    if (modo === "ambiente") { const q = ponto(e); if (q) nomear(q.x, q.z); return; }
    if (modo !== "parede") return setSel(null);
    const p = ponto(e);
    if (!p) return;
    const q = grudar(p);
    if (!inicio) return setInicio(q);
    if (Math.hypot(q.x - inicio.x, q.z - inicio.z) > 0.1) {
      if (!paredeRepetida(dados.paredes, inicio, q)) mudar({ ...dados, paredes: [...dados.paredes, { id: novoId(), x1: inicio.x, z1: inicio.z, x2: q.x, z2: q.z, status: "nova", aberturas: [] }] });
      setInicio(q); // continua desenhando a partir do último canto
    }
  }

  function clicarParede(e: React.PointerEvent, p: Parede) {
    if (modo === "parede") return;
    e.stopPropagation();
    setSel(p.id);
    if (modo === "porta" || modo === "janela") {
      const q = ponto(e), total = comprimento(p);
      if (!q || total < 0.1) return;
      const t = ((q.x - p.x1) * (p.x2 - p.x1) + (q.z - p.z1) * (p.z2 - p.z1)) / total;
      const largura = modo === "porta" ? 0.9 : 1.4;
      trocar({ ...p, aberturas: [...p.aberturas, ajustar({ tipo: modo, pos: t - largura / 2, largura }, total)] });
    }
  }

  function calibrar() {
    const real = Number(medida.replace(",", "."));
    if (!parede || !(real > 0.2 && real < 500)) return;
    const novo = escalar(dados, real / comprimento(parede));
    mudar(novo);
    setVista(enquadrar(novo));
    setMedida("");
  }

  const traco = vista.w * 0.011;
  return (
    <>
      <div className="linha">
        {(["selecionar", "parede", "porta", "janela", "ambiente"] as Modo[]).map((m) => (
          <button key={m} className={modo === m ? "on" : ""} onClick={() => { setModo(m); setInicio(null); }}>
            {m === "parede" ? "Desenhar parede" : m[0].toUpperCase() + m.slice(1)}
          </button>
        ))}
        {inicio && <button onClick={() => setInicio(null)}>Terminar linha</button>}
        <button onClick={() => setVista(enquadrar(dados))}>Enquadrar</button>
        <button onClick={() => setVista((v) => ({ x: v.x + v.w * 0.1, z: v.z + v.h * 0.1, w: v.w * 0.8, h: v.h * 0.8 }))} aria-label="Aproximar">+</button>
        <button onClick={() => setVista((v) => ({ x: v.x - v.w * 0.125, z: v.z - v.h * 0.125, w: v.w * 1.25, h: v.h * 1.25 }))} aria-label="Afastar">−</button>
      </div>

      {parede && (
        <div className="card linha">
          <b>Parede de {comprimento(parede).toFixed(2)} m</b>
          <select value={parede.status} onChange={(e) => trocar({ ...parede, status: e.target.value as Status })} aria-label="Situação">
            <option value="existente">Existente</option>
            <option value="nova">Nova</option>
            <option value="demolir">Demolir</option>
          </select>
          <input value={medida} onChange={(e) => setMedida(e.target.value)} placeholder="Medida real (m)" size={14} inputMode="decimal" />
          <button onClick={calibrar}>Calibrar planta</button>
          <button disabled={!parede.aberturas.length} onClick={() => trocar({ ...parede, aberturas: parede.aberturas.slice(0, -1) })}>Tirar abertura</button>
          <button onClick={() => { mudar({ ...dados, paredes: dados.paredes.filter((p) => p.id !== parede.id) }); setSel(null); }}>Excluir parede</button>
        </div>
      )}

      <div className="card tela">
        <svg ref={svg} viewBox={`${vista.x} ${vista.z} ${vista.w} ${vista.h}`} onPointerDown={clicarFundo} onPointerMove={mover}
          onPointerUp={() => { arrasto.current = null; }} onPointerCancel={() => { arrasto.current = null; }} style={{ touchAction: "none" }}>
          {dados.fundo && (
            <image href={dados.fundo.src} x={0} y={0} width={dados.fundo.w * dados.fundo.mpp} height={dados.fundo.h * dados.fundo.mpp} opacity={0.55} />
          )}
          {dados.paredes.map((p) => {
            const total = comprimento(p) || 1, ux = (p.x2 - p.x1) / total, uz = (p.z2 - p.z1) / total;
            return (
              <g key={p.id} onPointerDown={(e) => clicarParede(e, p)} style={{ cursor: "pointer" }}>
                <line x1={p.x1} y1={p.z1} x2={p.x2} y2={p.z2} stroke={COR[p.status]} strokeWidth={p.id === sel ? traco * 1.8 : traco} strokeLinecap="round" />
                {p.aberturas.map((a, i) => (
                  <line key={i} x1={p.x1 + ux * a.pos} y1={p.z1 + uz * a.pos} x2={p.x1 + ux * (a.pos + a.largura)} y2={p.z1 + uz * (a.pos + a.largura)}
                    stroke={a.tipo === "porta" ? "#fff" : "#4aa3df"} strokeWidth={traco * 0.7} />
                ))}
                <text x={(p.x1 + p.x2) / 2} y={(p.z1 + p.z2) / 2 - traco} fontSize={vista.w * 0.018} textAnchor="middle" fill="#17203a">
                  {total.toFixed(2)} m
                </text>
              </g>
            );
          })}
          {dados.ambientes.map((a) => (
            <text key={a.id} x={a.x} y={a.z} fontSize={vista.w * 0.026} fontWeight={700} textAnchor="middle" fill="#1b6b4a"
              onPointerDown={(e) => { if (modo !== "ambiente") return; e.stopPropagation(); nomear(a.x, a.z, a.id); }}
              style={{ cursor: modo === "ambiente" ? "pointer" : "default" }}>{a.nome}</text>
          ))}
          {modo === "selecionar" && cantos(dados).map((c) => (
            <circle key={`${c.x}:${c.z}`} cx={c.x} cy={c.z} r={traco * 1.1} fill="#fff" stroke="#17203a" strokeWidth={traco * 0.3} style={{ cursor: "move" }}
              onPointerDown={(e) => {
                e.stopPropagation();
                svg.current?.setPointerCapture?.(e.pointerId);
                arrasto.current = { em: c, primeiro: true };
              }} />
          ))}
          {inicio && <circle cx={inicio.x} cy={inicio.z} r={traco} fill="#e08a00" />}
        </svg>
      </div>
      <p className="mut">Amarelo = demolir · laranja = nova · cinza = existente · azul = janela · branco = porta.</p>
    </>
  );
}
