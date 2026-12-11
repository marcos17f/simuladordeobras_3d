package br.com.marcoslab.obra.projeto;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjetoRepository extends JpaRepository<Projeto, Long> {
    /** Projeção: a lista não carrega o JSON inteiro. */
    interface Resumo {
        Long getId();
        String getNome();
        Instant getAtualizadoEm();
    }

    List<Resumo> findAllByDonoOrderByAtualizadoEmDesc(String dono);

    Optional<Projeto> findByIdAndDono(Long id, String dono);

    Optional<Projeto> findByTokenLeitura(String tokenLeitura);
}
