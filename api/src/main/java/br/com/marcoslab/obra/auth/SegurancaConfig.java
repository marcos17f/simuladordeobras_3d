package br.com.marcoslab.obra.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

@Configuration
public class SegurancaConfig {

    @Bean
    SecurityFilterChain filtros(HttpSecurity http) throws Exception {
        // CSRF desligado: a sessão usa cookie SameSite=Lax (application.yml), que o navegador não
        // envia em POST/PUT/DELETE vindos de outro site, e a API só é chamada pelo proxy do Next.
        http.csrf(c -> c.disable())
            .authorizeHttpRequests(a -> a
                .requestMatchers("/api/auth/registrar", "/api/auth/entrar", "/api/publico/**", "/error").permitAll()
                .anyRequest().authenticated())
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .logout(l -> l.logoutRequestMatcher(PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/auth/sair")).logoutSuccessHandler((rq, rs, a) -> rs.setStatus(204)));
        return http.build();
    }

    @Bean
    AuthenticationManager gerente(AuthenticationConfiguration c) throws Exception { return c.getAuthenticationManager(); }

    @Bean
    PasswordEncoder senhas() { return new BCryptPasswordEncoder(); }

    @Bean
    UserDetailsService usuarios(UsuarioRepository repo) {
        return email -> repo.findByEmail(email)
            .map(u -> User.withUsername(u.getEmail()).password(u.getSenhaHash()).roles("USER").build())
            .orElseThrow(() -> new UsernameNotFoundException(email));
    }
}
