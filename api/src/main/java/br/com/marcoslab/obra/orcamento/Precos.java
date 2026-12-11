package br.com.marcoslab.obra.orcamento;

/** Preços digitados pelo engenheiro. */
public record Precos(double demolicaoM2, double concretoM3, double bloco, double blocosPorM2,
                     double maoAlvenariaM2, double telhadoM2, double rebocoM2, double pisoM2, double pinturaM2) {
    public Precos {
        for (double v : new double[]{demolicaoM2, concretoM3, bloco, blocosPorM2, maoAlvenariaM2,
                telhadoM2, rebocoM2, pisoM2, pinturaM2}) {
            if (!(v >= 0) || Double.isInfinite(v)) throw new IllegalArgumentException("Preço inválido");
        }
    }
}
