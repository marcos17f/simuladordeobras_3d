package br.com.marcoslab.obra.projeto;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Visão do cliente: só nome e os campos seguros da planta, sem preços nem a foto de fundo. */
@RestController
@RequestMapping("/api/publico")
public class PublicoController {

    private static final List<String> CAMPOS_PUBLICOS = List.of("paredes", "altura", "ambientes");

    public record Vista(String nome, Object dados) {}

    private final ProjetoRepository repo;
    private final ObjectMapper json;

    public PublicoController(ProjetoRepository repo, ObjectMapper json) {
        this.repo = repo;
        this.json = json;
    }

    @GetMapping("/{token}")
    public Vista ver(@PathVariable String token) throws JsonProcessingException {
        var p = repo.findByTokenLeitura(token).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var bruto = json.readTree(p.getDados() == null ? "{}" : p.getDados());
        var seguro = json.createObjectNode();
        if (bruto.isObject()) {
            for (String campo : CAMPOS_PUBLICOS) {
                if (bruto.has(campo)) seguro.set(campo, bruto.get(campo));
            }
        }
        return new Vista(p.getNome(), seguro);
    }
}
