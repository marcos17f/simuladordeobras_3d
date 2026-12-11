package br.com.marcoslab.obra.orcamento;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/orcamento")
public class OrcamentoController {

    public record Pedido(Planta planta, Precos precos) {}

    @PostMapping
    public Orcamento.Resultado calcular(@RequestBody Pedido pedido) {
        if (pedido.planta() == null || pedido.precos() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie a planta e os preços");
        return Orcamento.calcular(pedido.planta(), pedido.precos());
    }
}
