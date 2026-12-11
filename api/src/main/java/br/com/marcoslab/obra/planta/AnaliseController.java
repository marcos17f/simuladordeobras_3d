package br.com.marcoslab.obra.planta;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.IOException;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/planta")
public class AnaliseController {

    private final AnaliseService service;

    public AnaliseController(AnaliseService service) { this.service = service; }

    @PostMapping("/analisar")
    public JsonNode analisar(@RequestParam MultipartFile imagem, @RequestParam int largura,
                             @RequestParam int altura) throws IOException {
        if (imagem.isEmpty() || !Set.of("image/jpeg", "image/png").contains(String.valueOf(imagem.getContentType())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma imagem JPG ou PNG");
        return service.analisar(imagem.getBytes(), imagem.getContentType(), largura, altura);
    }
}
