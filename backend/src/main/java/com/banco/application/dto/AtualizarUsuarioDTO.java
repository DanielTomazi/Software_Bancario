package com.banco.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * A senha é opcional. Quando enviada, a senha atual também precisa ser informada.
 */
public record AtualizarUsuarioDTO(
    @NotBlank(message = "Nome é obrigatório")
    String nome,

    @NotBlank(message = "CPF é obrigatório")
    @Pattern(regexp = "\\d{11}", message = "CPF deve ter 11 dígitos")
    String cpf,

    @Email(message = "Email deve ser válido")
    @NotBlank(message = "Email é obrigatório")
    String email,

    @Size(min = 6, message = "Senha deve ter pelo menos 6 caracteres")
    String senha,

    String senhaAtual
) {}
