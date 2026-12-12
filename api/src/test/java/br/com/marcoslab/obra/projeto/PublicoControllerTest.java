package br.com.marcoslab.obra.projeto;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class PublicoControllerTest {

    private final ProjetoRepository repo = mock(ProjetoRepository.class);
    private final PublicoController controller = new PublicoController(repo, new ObjectMapper());

    @Test
    void expoeApenasCamposPermitidosNaAllowlist() throws Exception {
        var projeto = new Projeto();
        projeto.setNome("Reforma Sala");
        projeto.setDados("""
                {
                  "paredes": [{"id": "1", "x1": 0, "z1": 0, "x2": 4, "z2": 0, "status": "nova", "aberturas": []}],
                  "altura": 3.0,
                  "ambientes": [{"id": "a", "nome": "Sala", "x": 2, "z": 2}],
                  "precos": {"bloco": 1.5},
                  "fundo": {"src": "data:image/jpeg;base64,abc"},
                  "notasInternas": "margem 40%"
                }
                """);
        when(repo.findByTokenLeitura("tok123")).thenReturn(Optional.of(projeto));

        var vista = controller.ver("tok123");
        assertEquals("Reforma Sala", vista.nome());
        JsonNode dados = (JsonNode) vista.dados();
        assertTrue(dados.has("paredes"));
        assertTrue(dados.has("altura"));
        assertTrue(dados.has("ambientes"));
        assertFalse(dados.has("precos"));
        assertFalse(dados.has("fundo"));
        assertFalse(dados.has("notasInternas"));
    }

    @Test
    void retorna404ParaTokenInvalido() {
        when(repo.findByTokenLeitura("inexistente")).thenReturn(Optional.empty());
        var ex = assertThrows(ResponseStatusException.class, () -> controller.ver("inexistente"));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }
}
