package com.banco.application.dto;

import java.time.Instant;

public record SessaoDTO(
    String token,
    Instant expiraEm,
    UsuarioResponseDTO usuario
) {}
