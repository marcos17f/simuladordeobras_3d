package br.com.marcoslab.obra.orcamento;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Estimativa de quantidades e custos por etapa. Java puro, sem Spring. */
public final class Orcamento {

    public record Item(String descricao, double quantidade, String unidade, double unitario, double total) {}
    public record Etapa(String id, String nome, List<Item> itens, double total) {}
    public record Resultado(List<Etapa> etapas, double total) {}

    private Orcamento() {}

    public static Resultado calcular(Planta planta, Precos p) {
        double h = planta.altura();
        double areaDemolir = 0, areaNova = 0, areaFicaTotal = 0, compNovo = 0;
        double minX = Double.MAX_VALUE, minZ = Double.MAX_VALUE, maxX = -Double.MAX_VALUE, maxZ = -Double.MAX_VALUE;
        Set<String> pilares = new HashSet<>();

        for (var w : planta.paredes()) {
            double vaos = w.aberturas().stream().mapToDouble(Planta.Abertura::area).sum();
            double area = Math.max(0, w.comprimento() * h - vaos);
            if (w.status().equals("demolir")) {
                areaDemolir += area;
                continue;
            }
            areaFicaTotal += area;
            if (w.status().equals("nova")) {
                areaNova += area;
                compNovo += w.comprimento();
                pilares.add(chave(w.x1(), w.z1()));
                pilares.add(chave(w.x2(), w.z2()));
            }
            minX = Math.min(minX, Math.min(w.x1(), w.x2()));
            maxX = Math.max(maxX, Math.max(w.x1(), w.x2()));
            minZ = Math.min(minZ, Math.min(w.z1(), w.z2()));
            maxZ = Math.max(maxZ, Math.max(w.z1(), w.z2()));
        }
        // área de piso aproximada pelo retângulo que envolve as paredes que ficam
        double piso = areaFicaTotal > 0 ? (maxX - minX) * (maxZ - minZ) : 0;

        List<Etapa> etapas = new ArrayList<>();
        etapas.add(etapa("demolicao", "Demolição", item("Demolição de parede", areaDemolir, "m²", p.demolicaoM2())));
        etapas.add(etapa("fundacao", "Fundação", item("Concreto do baldrame (20×30 cm)", compNovo * .20 * .30, "m³", p.concretoM3())));
        etapas.add(etapa("pilares", "Pilares", item("Concreto dos pilares (20×20 cm)", pilares.size() * .20 * .20 * h, "m³", p.concretoM3())));
        etapas.add(etapa("alvenaria", "Alvenaria",
                item("Blocos (com 5% de perda)", Math.ceil(areaNova * p.blocosPorM2() * 1.05), "un", p.bloco()),
                item("Mão de obra de alvenaria", areaNova, "m²", p.maoAlvenariaM2())));
        etapas.add(etapa("cinta", "Cinta", item("Concreto da cinta (15×18 cm)", compNovo * .15 * .18, "m³", p.concretoM3())));
        etapas.add(etapa("telhado", "Telhado", item("Cobertura (15% de inclinação)", piso * 1.15, "m²", p.telhadoM2())));
        etapas.add(etapa("reboco", "Reboco e piso",
                item("Reboco das paredes novas (2 faces)", areaNova * 2, "m²", p.rebocoM2()),
                item("Piso assentado", piso, "m²", p.pisoM2())));
        etapas.add(etapa("pintura", "Pintura", item("Pintura (2 faces)", areaFicaTotal * 2, "m²", p.pinturaM2())));

        double total = etapas.stream().mapToDouble(Etapa::total).sum();
        return new Resultado(etapas, arred(total));
    }

    private static String chave(double x, double z) {
        return Math.round(x * 10) + ":" + Math.round(z * 10);
    }

    private static Item item(String d, double qtd, String un, double unit) {
        double q = arred(qtd);
        return new Item(d, q, un, unit, arred(q * unit));
    }

    private static Etapa etapa(String id, String nome, Item... itens) {
        return new Etapa(id, nome, List.of(itens), arred(List.of(itens).stream().mapToDouble(Item::total).sum()));
    }

    private static double arred(double v) {
        return Math.round(v * 100) / 100.0;
    }
}
