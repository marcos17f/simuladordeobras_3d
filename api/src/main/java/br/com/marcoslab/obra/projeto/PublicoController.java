package br.com.marcoslab.obra.projeto;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.core.JsonProcessingException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Visão do cliente: só nome e planta, sem preços nem a foto de fundo. */
@RestController
@RequestMapping("/api/publico")
public class PublicoController {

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
        var dados = json.readTree(p.getDados() == null ? "{}" : p.getDados());
        if (dados instanceof ObjectNode o) o.remove(java.util.List.of("precos", "fundo"));
        return new Vista(p.getNome(), dados);
    }
}
