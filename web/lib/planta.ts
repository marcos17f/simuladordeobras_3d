import type { Abertura, Dados, Parede, Precos } from "./types";

export const novoId = () => Math.random().toString(36).slice(2, 9);
export const comprimento = (p: Parede) => Math.hypot(p.x2 - p.x1, p.z2 - p.z1);

// Valores de exemplo: o engenheiro troca pelos dele.
export const PRECOS: Precos = {
  demolicaoM2: 35, concretoM3: 650, bloco: 1.2, blocosPorM2: 25, maoAlvenariaM2: 45,
  telhadoM2: 140, rebocoM2: 38, pisoM2: 90, pinturaM2: 22,
};
export const vazio = (): Dados => ({ paredes: [], altura: 2.8, precos: PRECOS, fundo: null });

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
export function ajustar(a: Abertura, total: number): Abertura {
  const largura = Math.min(a.largura, Math.max(total - 0.1, 0.1));
  return { ...a, largura, pos: Math.max(0, Math.min(a.pos, total - largura)) };
}

/** Multiplica toda a planta para a medida real bater (calibração). */
export function escalar(d: Dados, f: number): Dados {
  return {
    ...d,
    fundo: d.fundo && { ...d.fundo, mpp: d.fundo.mpp * f },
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
