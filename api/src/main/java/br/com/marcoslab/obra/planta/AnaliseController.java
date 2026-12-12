package br.com.marcoslab.obra.planta;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.IOException;
import java.security.Principal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/planta")
public class AnaliseController {

    private static final int LIMITE_POR_JANELA = 10;
    private static final Duration JANELA = Duration.ofMinutes(10);

    private final AnaliseService service;
    private final ConcurrentHashMap<String, Deque<Instant>> chamadas = new ConcurrentHashMap<>();

    public AnaliseController(AnaliseService service) { this.service = service; }

    @PostMapping("/analisar")
    public JsonNode analisar(@RequestParam MultipartFile imagem, @RequestParam int largura,
                             @RequestParam int altura, Principal eu) throws IOException {
        if (imagem.isEmpty() || !Set.of("image/jpeg", "image/png").contains(String.valueOf(imagem.getContentType())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma imagem JPG ou PNG");
        if (largura <= 0 || largura > 10_000 || altura <= 0 || altura > 10_000)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dimensões da imagem inválidas");
        verificarLimite(eu.getName(), Instant.now());
        return service.analisar(imagem.getBytes(), imagem.getContentType(), largura, altura);
    }

    /** Limita chamadas pagas à IA por usuário em janela deslizante (em memória). */
    void verificarLimite(String usuario, Instant agora) {
        var fila = chamadas.computeIfAbsent(usuario, k -> new ArrayDeque<>());
        synchronized (fila) {
            Instant corte = agora.minus(JANELA);
            while (!fila.isEmpty() && fila.peekFirst().isBefore(corte)) fila.pollFirst();
            if (fila.size() >= LIMITE_POR_JANELA)
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Limite temporário de leituras atingido. Tente novamente em alguns minutos");
            fila.addLast(agora);
        }
    }
}
