package com.banco.application.dto;

import com.banco.domain.enums.TipoConta;

/** Dados mínimos para o cliente conferir quem vai receber. Nunca expõe saldo nem CPF completo. */
public record DestinatarioDTO(
    String numeroConta,
    String agencia,
    TipoConta tipoConta,
    String nomeTitular,
    String cpfMascarado
) {}
