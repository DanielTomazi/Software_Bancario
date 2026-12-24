package com.banco.infrastructure.config;

import com.banco.infrastructure.exception.GlobalExceptionHandler.ErrorResponse;
import com.banco.infrastructure.repositories.UsuarioRepository;
import com.banco.infrastructure.security.JwtFilter;
import com.banco.infrastructure.security.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;

import static org.springframework.security.web.util.matcher.AntPathRequestMatcher.antMatcher;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final ObjectMapper objectMapper;
    private final List<String> origensPermitidas;

    public SecurityConfig(ObjectMapper objectMapper,
                          @Value("${app.cors.origens}") List<String> origensPermitidas) {
        this.objectMapper = objectMapper;
        this.origensPermitidas = origensPermitidas;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, JwtService jwtService,
                                           UsuarioRepository usuarioRepository) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(authz -> authz
                .dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR).permitAll()
                .requestMatchers(antMatcher(HttpMethod.POST, "/api/auth/login")).permitAll()
                .requestMatchers(antMatcher(HttpMethod.GET, "/api/auth/demonstracao")).permitAll()
                .requestMatchers(antMatcher(HttpMethod.POST, "/api/usuarios")).permitAll()
                .requestMatchers(antMatcher("/swagger-ui.html"), antMatcher("/swagger-ui/**"),
                    antMatcher("/v3/api-docs/**"), antMatcher("/actuator/health"),
                    antMatcher("/h2-console/**")).permitAll()
                .requestMatchers(antMatcher(HttpMethod.GET, "/api/usuarios"),
                    antMatcher("/api/transacoes/falhadas"),
                    antMatcher("/api/auditoria"),
                    antMatcher("/actuator/**")).hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .exceptionHandling(erros -> erros
                .authenticationEntryPoint((req, res, ex) ->
                    escreverErro(res, HttpStatus.UNAUTHORIZED, "Não autenticado", "Entre na sua conta para continuar"))
                .accessDeniedHandler((req, res, ex) ->
                    escreverErro(res, HttpStatus.FORBIDDEN, "Acesso negado", "Você não tem acesso a este recurso")))
            .headers(headers -> headers.frameOptions(HeadersConfigurer.FrameOptionsConfig::sameOrigin)) // H2 Console
            .addFilterBefore(new JwtFilter(jwtService, usuarioRepository), UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(origensPermitidas);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    private void escreverErro(HttpServletResponse response, HttpStatus status, String erro, String mensagem)
            throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getWriter(),
            new ErrorResponse(status.value(), erro, mensagem, LocalDateTime.now()));
    }
}
