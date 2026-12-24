package com.banco.application.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record TransferenciaDTO(
    @NotBlank(message = "Número da conta origem é obrigatório")
    String numeroContaOrigem,

    @NotBlank(message = "Agência da conta origem é obrigatória")
    String agenciaOrigem,

    @NotBlank(message = "Número da conta destino é obrigatório")
    String numeroContaDestino,

    @NotBlank(message = "Agência da conta destino é obrigatória")
    String agenciaDestino,

    @NotNull(message = "Valor é obrigatório")
    @DecimalMin(value = "0.01", message = "Valor deve ser maior que zero")
    @Digits(integer = 13, fraction = 2, message = "Valor deve ter no máximo duas casas decimais")
    BigDecimal valor,

    @Size(max = 140, message = "Descrição deve ter no máximo 140 caracteres")
    String descricao
) {}
