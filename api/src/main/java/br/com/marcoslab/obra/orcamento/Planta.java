package br.com.marcoslab.obra.orcamento;

import java.util.List;

/** Planta em metros. status da parede: existente | nova | demolir. */
public record Planta(List<Parede> paredes, double altura) {
    public Planta {
        if (paredes == null) paredes = List.of();
        if (paredes.size() > 500) throw new IllegalArgumentException("Máximo de 500 paredes");
        if (paredes.stream().anyMatch(java.util.Objects::isNull))
            throw new IllegalArgumentException("Parede inválida");
        paredes = List.copyOf(paredes);
        if (!(altura >= 2 && altura <= 6)) altura = 2.8;
    }

    public record Parede(double x1, double z1, double x2, double z2, String status, List<Abertura> aberturas) {
        public Parede {
            if (!Double.isFinite(x1) || !Double.isFinite(z1) || !Double.isFinite(x2) || !Double.isFinite(z2))
                throw new IllegalArgumentException("Coordenada inválida");
            if (aberturas == null) aberturas = List.of();
            if (aberturas.size() > 100 || aberturas.stream().anyMatch(java.util.Objects::isNull))
                throw new IllegalArgumentException("Aberturas inválidas");
            aberturas = List.copyOf(aberturas);
            status = status == null ? "existente" : status;
        }

        public double comprimento() {
            return Math.hypot(x2 - x1, z2 - z1);
        }
    }

    /** tipo: porta | janela. */
    public record Abertura(String tipo, double pos, double largura) {
        public Abertura {
            if (!Double.isFinite(pos) || !Double.isFinite(largura) || pos < 0 || largura < 0)
                throw new IllegalArgumentException("Abertura inválida");
        }

        public double area() {
            return largura * ("janela".equals(tipo) ? 1.1 : 2.1);
        }
    }
}
