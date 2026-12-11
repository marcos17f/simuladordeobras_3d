package br.com.marcoslab.obra.projeto;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.security.Principal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class ProjetoControllerTest {

    private final ProjetoRepository repo = mock(ProjetoRepository.class);
    private final ProjetoController c = new ProjetoController(repo);
    private final Principal ana = () -> "ana@x.com";
    private final Principal beto = () -> "beto@x.com";

    private static HttpStatus status(Runnable r) {
        return (HttpStatus) assertThrows(ResponseStatusException.class, r::run).getStatusCode();
    }

    @Test
    void criaProjetoComODonoLogado() {
        when(repo.save(any())).thenAnswer(i -> i.getArgument(0));
        var p = c.criar(new ProjetoController.Entrada(" Casa ", "{}"), ana);
        assertEquals("ana@x.com", p.getDono());
        assertEquals("Casa", p.getNome());
    }

    @Test
    void outroUsuarioNaoEnxergaNemMexe() {
        when(repo.findByIdAndDono(1L, "beto@x.com")).thenReturn(Optional.empty());
        assertEquals(HttpStatus.NOT_FOUND, status(() -> c.buscar(1L, beto)));
        assertEquals(HttpStatus.NOT_FOUND, status(() -> c.excluir(1L, beto)));
        assertEquals(HttpStatus.NOT_FOUND, status(() -> c.gerarLink(1L, beto)));
        verify(repo, never()).delete(any());
        verify(repo, never()).save(any());
    }

    @Test
    void listaSoOsDoUsuario() {
        when(repo.findAllByDonoOrderByAtualizadoEmDesc("ana@x.com")).thenReturn(List.of());
        c.listar(ana);
        verify(repo).findAllByDonoOrderByAtualizadoEmDesc("ana@x.com");
        verifyNoMoreInteractions(repo);
    }

    @Test
    void linkNovoTrocaOAntigoERevogarLimpa() {
        var p = new Projeto();
        p.setTokenLeitura("antigo");
        when(repo.findByIdAndDono(1L, "ana@x.com")).thenReturn(Optional.of(p));
        when(repo.save(any())).thenAnswer(i -> i.getArgument(0));
        var novo = c.gerarLink(1L, ana).token();
        assertNotEquals("antigo", novo);
        assertEquals(32, novo.length());
        c.revogarLink(1L, ana);
        assertNull(p.getTokenLeitura());
    }

    @Test
    void recusaNomeVazio() {
        assertEquals(HttpStatus.BAD_REQUEST, status(() -> c.criar(new ProjetoController.Entrada(" ", null), ana)));
    }
}
