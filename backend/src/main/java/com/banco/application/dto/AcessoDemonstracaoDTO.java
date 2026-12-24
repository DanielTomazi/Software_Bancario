package com.banco.application.dto;

/** Entrada com um clique, oferecida somente quando existem dados fictícios. */
public record AcessoDemonstracaoDTO(
    String rotulo,
    String email,
    String senha
) {}
