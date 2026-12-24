package com.banco.application.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record DepositoDTO(
    @NotBlank(message = "Número da conta é obrigatório")
    String numeroConta,

    @NotBlank(message = "Agência é obrigatória")
    String agencia,

    @NotNull(message = "Valor é obrigatório")
    @DecimalMin(value = "0.01", message = "Valor deve ser maior que zero")
    @Digits(integer = 13, fraction = 2, message = "Valor deve ter no máximo duas casas decimais")
    BigDecimal valor,

    @Size(max = 140, message = "Descrição deve ter no máximo 140 caracteres")
    String descricao
) {}
