package br.com.marcoslab.obra.orcamento;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orcamento")
public class OrcamentoController {

    public record Pedido(Planta planta, Precos precos) {}

    @PostMapping
    public Orcamento.Resultado calcular(@RequestBody Pedido pedido) {
        return Orcamento.calcular(pedido.planta(), pedido.precos());
    }
}
