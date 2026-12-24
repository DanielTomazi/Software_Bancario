package com.banco.application.dto;

/** Publicado quando uma operação é concluída. Chega ao navegador do titular em tempo real. */
public record MovimentacaoEvento(
    Long usuarioId,
    boolean entrada,
    TransacaoResponseDTO transacao
) {}
