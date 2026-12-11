import { describe, expect, it } from "vitest";
import { sol } from "../sol";

describe("sol", () => {
  it("é mais forte e mais alto ao meio-dia do que de manhã cedo", () => {
    const meioDia = sol(12), manha = sol(7);
    expect(meioDia.intensidade).toBeGreaterThan(manha.intensidade);
    expect(meioDia.pos[1]).toBeGreaterThan(manha.pos[1]);
  });

  it("à noite a luz é fraca e o céu é escuro", () => {
    const noite = sol(0), dia = sol(12);
    expect(noite.intensidade).toBeLessThan(0.2);
    expect(noite.ceu).not.toBe(dia.ceu);
    expect(dia.ceu).toBe("#cfe0f2");
  });

  it("nunca põe o sol abaixo do chão", () => {
    for (let h = 0; h <= 24; h += 0.5) expect(sol(h).pos[1]).toBeGreaterThan(0);
  });
});
