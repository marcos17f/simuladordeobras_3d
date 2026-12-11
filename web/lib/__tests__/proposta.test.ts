import { describe, expect, it } from "vitest";
import { linhasDaProposta } from "../proposta";

describe("linhasDaProposta", () => {
  it("lista os itens de cada etapa seguidos do subtotal", () => {
    const linhas = linhasDaProposta({
      total: 300,
      etapas: [
        { id: "a", nome: "Demolição", total: 100, itens: [{ descricao: "Parede", quantidade: 2, unidade: "m²", unitario: 50, total: 100 }] },
        { id: "b", nome: "Fundação", total: 200, itens: [] },
      ],
    });
    expect(linhas).toHaveLength(3);
    expect(linhas[0][0]).toBe("Parede");
    expect(linhas[1][0]).toBe("Subtotal: Demolição");
    expect(linhas[1][3]).toContain("100,00");
    expect(linhas[2][0]).toBe("Subtotal: Fundação");
  });
});
