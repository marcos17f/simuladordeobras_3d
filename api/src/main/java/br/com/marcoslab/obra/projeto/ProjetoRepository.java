package br.com.marcoslab.obra.projeto;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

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

    /** Devolve quantas linhas mudaram: 0 = o projeto não existe ou não é do usuário. */
    @Transactional
    @Modifying
    @Query("update Projeto p set p.tokenLeitura = :token where p.id = :id and p.dono = :dono")
    int definirToken(@Param("id") Long id, @Param("dono") String dono, @Param("token") String token);
}
