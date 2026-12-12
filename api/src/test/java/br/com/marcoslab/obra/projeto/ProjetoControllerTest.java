package br.com.marcoslab.obra.projeto;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.security.Principal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class ProjetoControllerTest {

    private final ProjetoRepository repo = mock(ProjetoRepository.class);
    private final ProjetoController c = new ProjetoController(repo, new ObjectMapper());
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
        assertEquals(HttpStatus.NOT_FOUND, status(() -> c.revogarLink(1L, beto)));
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
    void linkMudaSoOTokenSemRegravarOProjeto() {
        when(repo.definirToken(eq(1L), eq("ana@x.com"), anyString())).thenReturn(1);
        var token = c.gerarLink(1L, ana).token();
        assertEquals(32, token.length());
        verify(repo).definirToken(1L, "ana@x.com", token);
        verify(repo, never()).save(any());

        when(repo.definirToken(1L, "ana@x.com", null)).thenReturn(1);
        c.revogarLink(1L, ana);
        verify(repo).definirToken(1L, "ana@x.com", null);
    }

    @Test
    void recusaNomeVazio() {
        assertEquals(HttpStatus.BAD_REQUEST, status(() -> c.criar(new ProjetoController.Entrada(" ", null), ana)));
    }

    @Test
    void recusaDadosQueNaoSaoJsonOuNaoSaoObjeto() {
        assertEquals(HttpStatus.BAD_REQUEST, status(() -> c.criar(new ProjetoController.Entrada("Casa", "{quebrado"), ana)));
        assertEquals(HttpStatus.BAD_REQUEST, status(() -> c.criar(new ProjetoController.Entrada("Casa", "[]"), ana)));
        assertEquals(HttpStatus.BAD_REQUEST, status(() -> c.criar(new ProjetoController.Entrada("Casa", "\"texto\""), ana)));
        verify(repo, never()).save(any());
    }
}
