package br.com.marcoslab.obra;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ErrosDaApi {
    /** Preço negativo ou planta grande demais viram 400, não 500. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ProblemDetail corpoInvalido(HttpMessageNotReadableException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Dados inválidos");
    }

    /** Devolve apenas a mensagem explícita das ResponseStatusException, sem vazar exceções internas. */
    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail erroDeStatus(ResponseStatusException e) {
        var pd = ProblemDetail.forStatus(e.getStatusCode());
        if (e.getReason() != null) pd.setDetail(e.getReason());
        return pd;
    }
}
