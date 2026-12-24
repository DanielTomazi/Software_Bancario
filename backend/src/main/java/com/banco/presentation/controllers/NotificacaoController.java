package com.banco.presentation.controllers;

import com.banco.application.services.NotificacaoService;
import com.banco.infrastructure.security.ControleAcesso;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/notificacoes")
@Tag(name = "Notificações", description = "Movimentações em tempo real via Server-Sent Events")
public class NotificacaoController {

    private final NotificacaoService notificacaoService;
    private final ControleAcesso controleAcesso;

    public NotificacaoController(NotificacaoService notificacaoService, ControleAcesso controleAcesso) {
        this.notificacaoService = notificacaoService;
        this.controleAcesso = controleAcesso;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Acompanhar movimentações", description = "Mantém a conexão aberta e envia cada movimentação")
    public SseEmitter acompanhar() {
        return notificacaoService.conectar(controleAcesso.usuarioAtual().getId());
    }
}
