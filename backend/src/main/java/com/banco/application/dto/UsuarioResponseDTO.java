package com.banco.application.dto;

import com.banco.domain.enums.Papel;

import java.time.LocalDateTime;
import java.util.List;

public record UsuarioResponseDTO(
    Long id,
    String nome,
    String cpf,
    String email,
    LocalDateTime dataCriacao,
    Boolean ativo,
    Papel papel,
    List<ContaResponseDTO> contas
) {}
