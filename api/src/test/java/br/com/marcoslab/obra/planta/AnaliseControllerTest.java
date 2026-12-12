package br.com.marcoslab.obra.planta;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.security.Principal;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

class AnaliseControllerTest {

    private final AnaliseService service = mock(AnaliseService.class);
    private final AnaliseController controller = new AnaliseController(service);
    private final Principal ana = () -> "ana@x.com";

    @Test
    void recusaDimensoesInvalidas() {
        var img = new MockMultipartFile("imagem", "p.jpg", "image/jpeg", new byte[]{1, 2, 3});
        var ex = assertThrows(ResponseStatusException.class, () -> controller.analisar(img, 0, 800, ana));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        var ex2 = assertThrows(ResponseStatusException.class, () -> controller.analisar(img, 800, 20_000, ana));
        assertEquals(HttpStatus.BAD_REQUEST, ex2.getStatusCode());
        verifyNoInteractions(service);
    }

    @Test
    void limitaChamadasPorUsuarioNaJanela() {
        Instant t0 = Instant.parse("2026-12-11T18:00:00Z");
        for (int i = 0; i < 10; i++) {
            assertDoesNotThrow(() -> controller.verificarLimite("ana@x.com", t0));
        }
        var ex = assertThrows(ResponseStatusException.class, () -> controller.verificarLimite("ana@x.com", t0.plusSeconds(60)));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatusCode());
        // outro usuário não é afetado e após a janela libera novamente
        assertDoesNotThrow(() -> controller.verificarLimite("beto@x.com", t0.plusSeconds(60)));
        assertDoesNotThrow(() -> controller.verificarLimite("ana@x.com", t0.plusSeconds(601)));
    }
}
