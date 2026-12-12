import { describe, expect, it } from "vitest";
import { desfazer, novo, refazer, registrar, sobrescrever } from "../historico";
import { ajustar, daIA, escalar, moverCanto, normalizarDados, paredeRepetida, PRECOS, vazio } from "../planta";
import type { Parede } from "../types";

const w = (id: string, x1: number, z1: number, x2: number, z2: number): Parede =>
  ({ id, x1, z1, x2, z2, status: "nova", aberturas: [] });

describe("moverCanto", () => {
  it("move juntas todas as paredes que dividem o canto", () => {
    const d = { ...vazio(), paredes: [w("a", 0, 0, 5, 0), w("b", 5, 0, 5, 4), w("c", 0, 4, 0, 0)] };
    const r = moverCanto(d, { x: 0, z: 0 }, { x: -1, z: 1 });
    expect([r.paredes[0].x1, r.paredes[0].z1]).toEqual([-1, 1]);
    expect([r.paredes[2].x2, r.paredes[2].z2]).toEqual([-1, 1]);
    expect(r.paredes[1]).toEqual(d.paredes[1]);
  });

  it("mantém a abertura dentro da parede que encolheu", () => {
    const p = { ...w("a", 0, 0, 5, 0), aberturas: [{ tipo: "porta" as const, pos: 4, largura: 0.9 }] };
    const r = moverCanto({ ...vazio(), paredes: [p] }, { x: 5, z: 0 }, { x: 2, z: 0 });
    const a = r.paredes[0].aberturas[0];
    expect(a.pos + a.largura).toBeLessThanOrEqual(2 + 1e-9);
  });
});

describe("ajustar", () => {
  it("limita a largura ao tamanho da parede", () => {
    expect(ajustar({ tipo: "janela", pos: 0, largura: 3 }, 1).largura).toBeCloseTo(0.9);
  });

  it("não deixa abertura ultrapassar paredes menores que 0.1 m", () => {
    const a = ajustar({ tipo: "porta", pos: 0.5, largura: 0.9 }, 0.05);
    expect(a.pos + a.largura).toBeLessThanOrEqual(0.05 + 1e-9);
    expect(a.pos).toBeGreaterThanOrEqual(0);
  });
});

describe("normalizarDados", () => {
  it("preenche campos faltantes e faz merge profundo de preços", () => {
    const d = normalizarDados({ altura: 99, precos: { bloco: 2.5 }, ambientes: null });
    expect(d.altura).toBe(2.8);
    expect(d.precos.bloco).toBe(2.5);
    expect(d.precos.concretoM3).toBe(PRECOS.concretoM3);
    expect(d.ambientes).toEqual([]);
    expect(d.paredes).toEqual([]);
  });

  it("retorna vazio seguro para entradas não-objeto", () => {
    expect(normalizarDados(null)).toEqual(vazio());
    expect(normalizarDados([])).toEqual(vazio());
  });
});

describe("daIA e escalar", () => {
  it("filtra entradas inválidas da IA e converte pixels para metros", () => {
    const r = daIA({
      metrosPorPixel: 0.01,
      paredes: [
        { x1: 0, y1: 0, x2: 500, y2: 0, aberturas: [{ tipo: "janela", pos: 100, largura: 120 }, { tipo: "porta", pos: 0, largura: -5 }] },
        { x1: 0, y1: 0, x2: 1, y2: 0 }, // muito curta (<= 3px)
        { x1: Number.NaN, y1: 0, x2: 100, y2: 0 },
      ],
    }, 1000);
    expect(r.temCota).toBe(true);
    expect(r.mpp).toBe(0.01);
    expect(r.paredes).toHaveLength(1);
    expect(r.paredes[0].x2).toBeCloseTo(5);
    expect(r.paredes[0].aberturas).toHaveLength(1);
    expect(r.paredes[0].aberturas[0]).toEqual({ tipo: "janela", pos: 1, largura: 1.2 });
  });

  it("escala paredes, aberturas, ambientes e fundo proporcionalmente", () => {
    const d = {
      ...vazio(),
      fundo: { src: "x", w: 100, h: 100, mpp: 0.1 },
      ambientes: [{ id: "a", nome: "Sala", x: 2, z: 3 }],
      paredes: [{ ...w("p", 0, 0, 4, 0), aberturas: [{ tipo: "porta" as const, pos: 1, largura: 0.8 }] }],
    };
    const r = escalar(d, 2);
    expect(r.fundo?.mpp).toBeCloseTo(0.2);
    expect(r.ambientes[0]).toEqual({ id: "a", nome: "Sala", x: 4, z: 6 });
    expect(r.paredes[0].x2).toBeCloseTo(8);
    expect(r.paredes[0].aberturas[0]).toEqual({ tipo: "porta", pos: 2, largura: 1.6 });
  });
});

describe("histórico", () => {
  it("desfaz e refaz", () => {
    let h = registrar(registrar(novo(1), 2), 3);
    h = desfazer(h);
    expect(h.presente).toBe(2);
    h = refazer(h);
    expect(h.presente).toBe(3);
  });

  it("nova edição descarta o refazer", () => {
    const h = registrar(desfazer(registrar(novo(1), 2)), 9);
    expect(h.futuro).toEqual([]);
    expect(desfazer(h).presente).toBe(1);
  });

  it("arraste sobrescrito vira um único passo de desfazer", () => {
    let h = registrar(novo(1), 2);
    h = sobrescrever(sobrescrever(h, 3), 4);
    expect(desfazer(h).presente).toBe(1);
  });

  it("não quebra sem passado ou futuro", () => {
    const h = novo(1);
    expect(desfazer(h)).toBe(h);
    expect(refazer(h)).toBe(h);
  });
});

describe("paredeRepetida", () => {
  const ps = [w("a", 0, 0, 5, 0)];
  it("reconhece a mesma parede nos dois sentidos", () => {
    expect(paredeRepetida(ps, { x: 0, z: 0 }, { x: 5, z: 0 })).toBe(true);
    expect(paredeRepetida(ps, { x: 5, z: 0 }, { x: 0, z: 0 })).toBe(true);
  });
  it("aceita parede diferente", () => {
    expect(paredeRepetida(ps, { x: 0, z: 0 }, { x: 5, z: 1 })).toBe(false);
  });
});
