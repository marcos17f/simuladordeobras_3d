package br.com.marcoslab.obra.projeto;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Todas as rotas filtram pelo dono: projeto de outro usuário responde 404, como se não existisse. */
@RestController
@RequestMapping("/api/projetos")
public class ProjetoController {

    public record Entrada(String nome, String dados) {}
    public record Link(String token) {}

    private final ProjetoRepository repo;
    private final ObjectMapper json;

    public ProjetoController(ProjetoRepository repo, ObjectMapper json) {
        this.repo = repo;
        this.json = json;
    }

    @GetMapping
    public List<ProjetoRepository.Resumo> listar(Principal eu) {
        return repo.findAllByDonoOrderByAtualizadoEmDesc(eu.getName());
    }

    @GetMapping("/{id}")
    public Projeto buscar(@PathVariable Long id, Principal eu) {
        return repo.findByIdAndDono(id, eu.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Projeto criar(@RequestBody Entrada e, Principal eu) {
        var p = new Projeto();
        p.setDono(eu.getName());
        return salvar(p, e);
    }

    @PutMapping("/{id}")
    public Projeto atualizar(@PathVariable Long id, @RequestBody Entrada e, Principal eu) {
        return salvar(buscar(id, eu), e);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id, Principal eu) {
        repo.delete(buscar(id, eu));
    }

    /** Gera (ou troca) o link somente leitura; o link antigo deixa de valer. */
    @PostMapping("/{id}/link")
    public Link gerarLink(@PathVariable Long id, Principal eu) {
        var token = UUID.randomUUID().toString().replace("-", "");
        trocarToken(id, eu, token);
        return new Link(token);
    }

    @DeleteMapping("/{id}/link")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revogarLink(@PathVariable Long id, Principal eu) {
        trocarToken(id, eu, null);
    }

    /** Atualiza só a coluna do token: regravar o projeto inteiro poderia apagar um salvamento simultâneo. */
    private void trocarToken(Long id, Principal eu, String token) {
        if (repo.definirToken(id, eu.getName(), token) == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    private Projeto salvar(Projeto p, Entrada e) {
        if (e.nome() == null || e.nome().isBlank() || e.nome().length() > 120)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um nome de até 120 letras");
        if (e.dados() != null && e.dados().length() > 4_000_000)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Projeto grande demais");
        if (e.dados() != null) {
            try {
                if (!json.readTree(e.dados()).isObject())
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dados do projeto inválidos");
            } catch (JsonProcessingException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dados do projeto inválidos");
            }
        }
        p.setNome(e.nome().trim());
        p.setDados(e.dados());
        return repo.save(p);
    }
}
