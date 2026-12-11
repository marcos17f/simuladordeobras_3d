package br.com.marcoslab.obra.projeto;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/projetos")
public class ProjetoController {

    public record Entrada(String nome, String dados) {}

    private final ProjetoRepository repo;

    public ProjetoController(ProjetoRepository repo) { this.repo = repo; }

    @GetMapping
    public List<ProjetoRepository.Resumo> listar() { return repo.findAllByOrderByAtualizadoEmDesc(); }

    @GetMapping("/{id}")
    public Projeto buscar(@PathVariable Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Projeto criar(@RequestBody Entrada e) { return salvar(new Projeto(), e); }

    @PutMapping("/{id}")
    public Projeto atualizar(@PathVariable Long id, @RequestBody Entrada e) { return salvar(buscar(id), e); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        if (!repo.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        repo.deleteById(id);
    }

    private Projeto salvar(Projeto p, Entrada e) {
        if (e.nome() == null || e.nome().isBlank() || e.nome().length() > 120)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um nome de até 120 letras");
        if (e.dados() != null && e.dados().length() > 4_000_000)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Projeto grande demais");
        p.setNome(e.nome().trim());
        p.setDados(e.dados());
        return repo.save(p);
    }
}
