package br.com.marcoslab.obra.orcamento;

import java.util.List;

/** Planta em metros. status da parede: existente | nova | demolir. */
public record Planta(List<Parede> paredes, double altura) {
    public Planta {
        paredes = paredes == null ? List.of() : paredes;
        if (paredes.size() > 500) throw new IllegalArgumentException("Máximo de 500 paredes");
        if (!(altura >= 2 && altura <= 6)) altura = 2.8;
    }

    public record Parede(double x1, double z1, double x2, double z2, String status, List<Abertura> aberturas) {
        public Parede {
            aberturas = aberturas == null ? List.of() : aberturas;
            status = status == null ? "existente" : status;
        }

        public double comprimento() {
            return Math.hypot(x2 - x1, z2 - z1);
        }
    }

    /** tipo: porta | janela. */
    public record Abertura(String tipo, double pos, double largura) {
        public double area() {
            return largura * ("janela".equals(tipo) ? 1.1 : 2.1);
        }
    }
}
