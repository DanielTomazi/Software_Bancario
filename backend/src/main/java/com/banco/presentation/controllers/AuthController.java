package com.banco.presentation.controllers;

import com.banco.application.dto.AcessoDemonstracaoDTO;
import com.banco.application.dto.LoginDTO;
import com.banco.application.dto.SessaoDTO;
import com.banco.application.dto.UsuarioResponseDTO;
import com.banco.application.services.AuthService;
import com.banco.application.services.UsuarioService;
import com.banco.infrastructure.config.Demonstracao;
import com.banco.infrastructure.security.ControleAcesso;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticação", description = "Entrada no sistema e sessão atual")
public class AuthController {

    private final AuthService authService;
    private final UsuarioService usuarioService;
    private final ControleAcesso controleAcesso;
    private final Demonstracao demonstracao;

    public AuthController(AuthService authService, UsuarioService usuarioService, ControleAcesso controleAcesso,
                          Demonstracao demonstracao) {
        this.authService = authService;
        this.usuarioService = usuarioService;
        this.controleAcesso = controleAcesso;
        this.demonstracao = demonstracao;
    }

    @PostMapping("/login")
    @Operation(summary = "Entrar", description = "Valida email e senha e devolve um token JWT")
    public ResponseEntity<SessaoDTO> entrar(@Valid @RequestBody LoginDTO dto) {
        return ResponseEntity.ok(authService.entrar(dto));
    }

    @GetMapping("/demonstracao")
    @Operation(summary = "Acessos de demonstração", description = "Lista vazia quando não há dados fictícios")
    public ResponseEntity<List<AcessoDemonstracaoDTO>> acessosDeDemonstracao() {
        return ResponseEntity.ok(demonstracao.acessos());
    }

    @GetMapping("/me")
    @Operation(summary = "Usuário da sessão", description = "Retorna os dados de quem está autenticado")
    public ResponseEntity<UsuarioResponseDTO> usuarioAtual() {
        return ResponseEntity.ok(usuarioService.buscarPorId(controleAcesso.usuarioAtual().getId()));
    }
}
