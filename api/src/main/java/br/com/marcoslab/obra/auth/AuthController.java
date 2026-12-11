package br.com.marcoslab.obra.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.security.Principal;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record Credenciais(String email, String senha) {}
    public record Eu(String email) {}

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final UsuarioRepository repo;
    private final PasswordEncoder senhas;
    private final AuthenticationManager gerente;
    private final HttpSessionSecurityContextRepository sessao = new HttpSessionSecurityContextRepository();

    public AuthController(UsuarioRepository repo, PasswordEncoder senhas, AuthenticationManager gerente) {
        this.repo = repo;
        this.senhas = senhas;
        this.gerente = gerente;
    }

    @PostMapping("/registrar")
    @ResponseStatus(HttpStatus.CREATED)
    public Eu registrar(@RequestBody Credenciais c, HttpServletRequest rq, HttpServletResponse rs) {
        String email = normalizar(c.email());
        validar(email, c.senha());
        try {
            repo.saveAndFlush(new Usuario(email, senhas.encode(c.senha())));
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este e-mail já tem cadastro");
        }
        return entrar(new Credenciais(email, c.senha()), rq, rs);
    }

    @PostMapping("/entrar")
    public Eu entrar(@RequestBody Credenciais c, HttpServletRequest rq, HttpServletResponse rs) {
        try {
            var auth = gerente.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(normalizar(c.email()), c.senha()));
            var ctx = SecurityContextHolder.createEmptyContext();
            ctx.setAuthentication(auth);
            SecurityContextHolder.setContext(ctx);
            if (rq.getSession(false) != null) rq.changeSessionId(); // evita fixação de sessão
            sessao.saveContext(ctx, rq, rs);
            return new Eu(auth.getName());
        } catch (AuthenticationException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos");
        }
    }

    @GetMapping("/eu")
    public Eu eu(Principal p) { return new Eu(p.getName()); }

    static String normalizar(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    static void validar(String email, String senha) {
        if (email.length() > 160 || !EMAIL.matcher(email).matches())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail inválido");
        if (senha == null || senha.length() < 8 || senha.length() > 72) // 72 = limite do BCrypt
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A senha precisa ter de 8 a 72 caracteres");
    }
}
