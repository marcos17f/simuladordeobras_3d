package br.com.marcoslab.obra.projeto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class Projeto {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    /** JSON com planta, preços e imagem de fundo. */
    @Column(columnDefinition = "text")
    private String dados;

    /** E-mail do usuário dono do projeto. */
    @JsonIgnore
    @Column(length = 160)
    private String dono;

    /** Segredo do link somente leitura; nulo = sem link. */
    private String tokenLeitura;

    private Instant atualizadoEm;

    @PrePersist
    @PreUpdate
    void marcar() { atualizadoEm = Instant.now(); }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getDados() { return dados; }
    public void setDados(String dados) { this.dados = dados; }
    public String getDono() { return dono; }
    public void setDono(String dono) { this.dono = dono; }
    public String getTokenLeitura() { return tokenLeitura; }
    public void setTokenLeitura(String tokenLeitura) { this.tokenLeitura = tokenLeitura; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
}
