import type { Abertura, Dados, Parede, Precos } from "./types";

export const novoId = () => Math.random().toString(36).slice(2, 9);
export const comprimento = (p: Parede) => Math.hypot(p.x2 - p.x1, p.z2 - p.z1);

// Valores de exemplo: o engenheiro troca pelos dele.
export const PRECOS: Precos = {
  demolicaoM2: 35, concretoM3: 650, bloco: 1.2, blocosPorM2: 25, maoAlvenariaM2: 45,
  telhadoM2: 140, rebocoM2: 38, pisoM2: 90, pinturaM2: 22,
};
export const vazio = (): Dados => ({ paredes: [], altura: 2.8, precos: { ...PRECOS }, fundo: null, ambientes: [] });

/** Garante estrutura válida mesmo para JSONs antigos ou parciais vindos do banco. */
export function normalizarDados(raw: unknown): Dados {
  const base = vazio();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const d = raw as Partial<Dados>;
  const altura = typeof d.altura === "number" && Number.isFinite(d.altura) && d.altura >= 2 && d.altura <= 6 ? d.altura : base.altura;
  const precos = { ...PRECOS };
  if (d.precos && typeof d.precos === "object") {
    for (const k of Object.keys(PRECOS) as (keyof Precos)[]) {
      const v = d.precos[k];
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) precos[k] = v;
    }
  }
  return {
    paredes: Array.isArray(d.paredes) ? d.paredes : [],
    altura,
    precos,
    fundo: d.fundo && typeof d.fundo === "object" ? d.fundo : null,
    ambientes: Array.isArray(d.ambientes) ? d.ambientes : [],
  };
}

const p = (x1: number, z1: number, x2: number, z2: number, status: Parede["status"] = "existente",
  aberturas: Abertura[] = []): Parede => ({ id: novoId(), x1, z1, x2, z2, status, aberturas });
const porta = (pos: number): Abertura => ({ tipo: "porta", pos, largura: 0.9 });
const janela = (pos: number): Abertura => ({ tipo: "janela", pos, largura: 1.4 });

export const exemplo = (): Dados => ({
  ...vazio(),
  paredes: [
    p(0, 0, 7, 0, "demolir"),
    p(7, 0, 7, 6, "existente", [janela(2)]),
    p(7, 6, 0, 6, "existente", [porta(1), janela(4)]),
    p(0, 6, 0, 0, "existente", [janela(2)]),
    p(0, 0, 0, -3, "nova"),
    p(0, -3, 7, -3, "nova", [janela(1.2), janela(4.5)]),
    p(7, -3, 7, 0, "nova"),
    p(3.5, -3, 3.5, 0, "nova", [porta(1.6)]),
    p(0, 3, 7, 3, "nova", [porta(1), porta(4.5)]),
  ],
});

/** Mantém a abertura dentro da parede. */
/** Já existe uma parede entre estes dois pontos (em qualquer sentido)? Evita contar duas vezes a parede que dois cômodos dividem. */
export function paredeRepetida(ps: Parede[], a: { x: number; z: number }, b: { x: number; z: number }, tol = 0.05): boolean {
  const igual = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z) < tol;
  return ps.some((p) => (igual(p.x1, p.z1, a) && igual(p.x2, p.z2, b)) || (igual(p.x1, p.z1, b) && igual(p.x2, p.z2, a)));
}

/** Mantém a abertura dentro da parede. */
export function ajustar(a: Abertura, total: number): Abertura {
  const maxLarg = total > 0.2 ? total - 0.1 : Math.max(total * 0.8, 0);
  const largura = Math.min(Math.max(a.largura, 0), maxLarg);
  return { ...a, largura, pos: Math.max(0, Math.min(a.pos, total - largura)) };
}

/** Move um canto e todos os cantos de outras paredes que estavam no mesmo ponto, mantendo-as unidas. */
export function moverCanto(d: Dados, de: { x: number; z: number }, para: { x: number; z: number }): Dados {
  const igual = (x: number, z: number) => Math.hypot(x - de.x, z - de.z) < 1e-4;
  return {
    ...d,
    paredes: d.paredes.map((w) => {
      const a = igual(w.x1, w.z1), b = igual(w.x2, w.z2);
      if (!a && !b) return w;
      const m = { ...w, ...(a && { x1: para.x, z1: para.z }), ...(b && { x2: para.x, z2: para.z }) };
      return { ...m, aberturas: m.aberturas.map((o) => ajustar(o, comprimento(m))) };
    }),
  };
}

/** Multiplica toda a planta para a medida real bater (calibração). */
export function escalar(d: Dados, f: number): Dados {
  return {
    ...d,
    fundo: d.fundo && { ...d.fundo, mpp: d.fundo.mpp * f },
    ambientes: d.ambientes.map((a) => ({ ...a, x: a.x * f, z: a.z * f })),
    paredes: d.paredes.map((w) => ({
      ...w, x1: w.x1 * f, z1: w.z1 * f, x2: w.x2 * f, z2: w.z2 * f,
      aberturas: w.aberturas.map((a) => ({ ...a, pos: a.pos * f, largura: a.largura * f })),
    })),
  };
}

type RespostaIA = {
  metrosPorPixel?: number | null;
  paredes: { x1: number; y1: number; x2: number; y2: number; aberturas?: { tipo: string; pos: number; largura: number }[] }[];
};

/** Converte o que a IA leu (pixels) em paredes em metros, descartando entradas ruins. */
export function daIA(r: RespostaIA, larguraPx: number): { paredes: Parede[]; mpp: number; temCota: boolean } {
  const temCota = typeof r.metrosPorPixel === "number" && r.metrosPorPixel > 0;
  const mpp = temCota ? (r.metrosPorPixel as number) : 10 / larguraPx; // sem cota: supõe 10 m de largura
  const num = (...v: number[]) => v.every(Number.isFinite);
  const paredes = r.paredes
    .filter((w) => num(w.x1, w.y1, w.x2, w.y2) && Math.hypot(w.x2 - w.x1, w.y2 - w.y1) > 3)
    .slice(0, 500)
    .map((w) => {
      const parede = p(w.x1 * mpp, w.y1 * mpp, w.x2 * mpp, w.y2 * mpp);
      parede.aberturas = (w.aberturas ?? [])
        .filter((a) => num(a.pos, a.largura) && a.largura > 0)
        .map((a) => ajustar({ tipo: a.tipo === "janela" ? "janela" : "porta", pos: a.pos * mpp, largura: a.largura * mpp }, comprimento(parede)));
      return parede;
    });
  return { paredes, mpp, temCota };
}
