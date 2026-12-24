package com.banco.presentation.controllers;

import com.banco.application.dto.AuditoriaResponseDTO;
import com.banco.application.services.AuditoriaService;
import com.banco.infrastructure.security.ControleAcesso;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auditoria")
@Tag(name = "Auditoria", description = "Histórico de ações no sistema")
public class AuditoriaController {

    private static final int TAMANHO_MAXIMO = 100;

    private final AuditoriaService auditoriaService;
    private final ControleAcesso controleAcesso;

    public AuditoriaController(AuditoriaService auditoriaService, ControleAcesso controleAcesso) {
        this.auditoriaService = auditoriaService;
        this.controleAcesso = controleAcesso;
    }

    @GetMapping
    @Operation(summary = "Listar auditoria completa", description = "Restrito a administradores")
    public ResponseEntity<Page<AuditoriaResponseDTO>> listarTodas(@RequestParam(defaultValue = "0") int page,
                                                                  @RequestParam(defaultValue = "30") int size) {
        return ResponseEntity.ok(auditoriaService.listarTodas(pagina(page, size)));
    }

    @GetMapping("/minhas")
    @Operation(summary = "Minha atividade", description = "Histórico de ações do usuário autenticado")
    public ResponseEntity<Page<AuditoriaResponseDTO>> listarMinhas(@RequestParam(defaultValue = "0") int page,
                                                                   @RequestParam(defaultValue = "30") int size) {
        return ResponseEntity.ok(auditoriaService.listarPorUsuario(
            controleAcesso.usuarioAtual().getId(), pagina(page, size)));
    }

    private PageRequest pagina(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), TAMANHO_MAXIMO));
    }
}
