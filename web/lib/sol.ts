const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = (c: number[]) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
const NOITE = [27, 36, 51], DIA = [207, 224, 242];

/** Posição e força da luz para uma hora do dia (0 a 24). Nasce às 6 h, pôr do sol às 18 h. */
export function sol(hora: number) {
  const a = ((hora - 6) / 12) * Math.PI;
  const altura = Math.sin(a); // 1 = sol a pino, negativo = noite
  const claro = Math.max(altura, 0);
  return {
    pos: [-Math.cos(a) * 20, Math.max(claro, 0.08) * 20, 10] as [number, number, number],
    intensidade: altura > 0 ? 0.4 + 1.4 * claro : 0.12,
    ambiente: 0.45 + 1.3 * claro,
    ceu: hex(mix(NOITE, DIA, Math.min(claro * 3, 1))),
  };
}
