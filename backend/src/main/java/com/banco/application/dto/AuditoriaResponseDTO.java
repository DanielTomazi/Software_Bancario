package com.banco.application.dto;

import java.time.LocalDateTime;

public record AuditoriaResponseDTO(
    Long id,
    String acao,
    String entidade,
    Long entidadeId,
    Long usuarioId,
    String detalhes,
    LocalDateTime dataAcao,
    String ipOrigem
) {}
