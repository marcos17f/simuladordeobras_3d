package br.com.marcoslab.obra.projeto;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class ProjetoControllerTest {

    private final ProjetoRepository repo = mock(ProjetoRepository.class);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new ProjetoController(repo)).build();

    @Test
    void excluiProjetoExistente() throws Exception {
        when(repo.existsById(1L)).thenReturn(true);
        mvc.perform(delete("/api/projetos/1")).andExpect(status().isNoContent());
        verify(repo).deleteById(1L);
    }

    @Test
    void excluirInexistenteDa404() throws Exception {
        mvc.perform(delete("/api/projetos/9")).andExpect(status().isNotFound());
        verify(repo, never()).deleteById(any());
    }
}
