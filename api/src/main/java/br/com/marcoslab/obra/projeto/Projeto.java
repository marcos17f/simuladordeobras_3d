package br.com.marcoslab.obra.projeto;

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

    private Instant atualizadoEm;

    @PrePersist
    @PreUpdate
    void marcar() { atualizadoEm = Instant.now(); }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getDados() { return dados; }
    public void setDados(String dados) { this.dados = dados; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
}
