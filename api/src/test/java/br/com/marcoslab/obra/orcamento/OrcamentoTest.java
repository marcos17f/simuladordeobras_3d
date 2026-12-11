package br.com.marcoslab.obra.orcamento;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import org.junit.jupiter.api.Test;

class OrcamentoTest {

    private final Precos precos = new Precos(30, 600, 1, 25, 50, 100, 40, 60, 20);

    private static Planta.Parede parede(String status, Planta.Abertura... ab) {
        return new Planta.Parede(0, 0, 4, 0, status, List.of(ab));
    }

    @Test
    void descontaVaosEContaBlocos() {
        var planta = new Planta(List.of(parede("nova", new Planta.Abertura("porta", 1, 1))), 3);
        var alvenaria = Orcamento.calcular(planta, precos).etapas().get(3);
        assertEquals(Math.ceil(9.9 * 25 * 1.05), alvenaria.itens().get(0).quantidade());
    }

    @Test
    void paredeADemolirSoEntraNaDemolicao() {
        var r = Orcamento.calcular(new Planta(List.of(parede("demolir")), 3), precos);
        assertEquals(360, r.total());
    }

    @Test
    void recusaPrecoNegativo() {
        assertThrows(IllegalArgumentException.class, () -> new Precos(-1, 0, 0, 0, 0, 0, 0, 0, 0));
    }
}
