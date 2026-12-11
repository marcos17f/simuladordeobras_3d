package br.com.marcoslab.obra.auth;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class AuthControllerTest {

    @Test
    void normalizaEmail() {
        assertEquals("ana@x.com", AuthController.normalizar("  Ana@X.com "));
        assertEquals("", AuthController.normalizar(null));
    }

    @Test
    void aceitaCadastroValido() {
        assertDoesNotThrow(() -> AuthController.validar("ana@x.com", "12345678"));
    }

    @Test
    void recusaEmailRuimESenhaCurtaOuLonga() {
        assertThrows(ResponseStatusException.class, () -> AuthController.validar("sem-arroba", "12345678"));
        assertThrows(ResponseStatusException.class, () -> AuthController.validar("ana@x.com", "1234567"));
        assertThrows(ResponseStatusException.class, () -> AuthController.validar("ana@x.com", "a".repeat(73)));
        assertThrows(ResponseStatusException.class, () -> AuthController.validar("ana@x.com", null));
        // 40 letras, mas 80 bytes em UTF-8: estouraria o limite do BCrypt
        assertThrows(ResponseStatusException.class, () -> AuthController.validar("ana@x.com", "ç".repeat(40)));
    }
}
