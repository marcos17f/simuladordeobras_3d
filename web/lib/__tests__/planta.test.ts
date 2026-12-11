import { describe, expect, it } from "vitest";
import { desfazer, novo, refazer, registrar, sobrescrever } from "../historico";
import { ajustar, moverCanto, paredeRepetida, vazio } from "../planta";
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
