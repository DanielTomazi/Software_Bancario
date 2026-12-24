package com.banco.infrastructure.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

@Service
public class JwtService {

    private final Key chave;
    private final Duration validade;

    /** Sem segredo configurado (desenvolvimento), uma chave aleatória é criada a cada inicialização. */
    public JwtService(@Value("${app.jwt.segredo:}") String segredo,
                      @Value("${app.jwt.validade:PT2H}") Duration validade) {
        this.chave = segredo.isBlank()
            ? Keys.secretKeyFor(SignatureAlgorithm.HS256)
            : Keys.hmacShaKeyFor(segredo.getBytes(StandardCharsets.UTF_8));
        this.validade = validade;
    }

    public Token gerar(Long usuarioId) {
        Instant agora = Instant.now();
        Instant expiraEm = agora.plus(validade);
        String valor = Jwts.builder()
            .setSubject(usuarioId.toString())
            .setIssuedAt(Date.from(agora))
            .setExpiration(Date.from(expiraEm))
            .signWith(chave, SignatureAlgorithm.HS256)
            .compact();
        return new Token(valor, expiraEm);
    }

    public Optional<Long> validar(String token) {
        try {
            Claims claims = Jwts.parserBuilder().setSigningKey(chave).build()
                .parseClaimsJws(token).getBody();
            return Optional.of(Long.valueOf(claims.getSubject()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public record Token(String valor, Instant expiraEm) {}
}
