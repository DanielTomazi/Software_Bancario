package com.banco.application.services;

import com.banco.application.dto.MovimentacaoEvento;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter.SseEventBuilder;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/** Mantém as conexões SSE abertas e entrega cada movimentação aos navegadores do titular. */
@Service
public class NotificacaoService {

    private static final Logger log = LoggerFactory.getLogger(NotificacaoService.class);
    private static final long TEMPO_MAXIMO_MS = 30 * 60 * 1000L;

    private final Map<Long, List<SseEmitter>> conexoes = new ConcurrentHashMap<>();

    public SseEmitter conectar(Long usuarioId) {
        SseEmitter emissor = new SseEmitter(TEMPO_MAXIMO_MS);
        conexoes.computeIfAbsent(usuarioId, id -> new CopyOnWriteArrayList<>()).add(emissor);
        emissor.onCompletion(() -> remover(usuarioId, emissor));
        emissor.onTimeout(emissor::complete);
        emissor.onError(erro -> remover(usuarioId, emissor));
        enviar(usuarioId, emissor, SseEmitter.event().name("conectado").data("ok"));
        return emissor;
    }

    /** Só avisa depois do commit, para o cliente nunca ver um saldo que ainda pode ser desfeito. */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void aoMovimentar(MovimentacaoEvento evento) {
        for (SseEmitter emissor : conexoes.getOrDefault(evento.usuarioId(), List.of())) {
            enviar(evento.usuarioId(), emissor, SseEmitter.event().name("movimentacao").data(evento));
        }
    }

    /** Mantém a conexão viva em proxies e descarta navegadores que já fecharam. */
    @Scheduled(fixedRate = 25_000)
    public void manterConexoes() {
        conexoes.forEach((usuarioId, emissores) ->
            emissores.forEach(emissor -> enviar(usuarioId, emissor, SseEmitter.event().comment("ping"))));
    }

    private void enviar(Long usuarioId, SseEmitter emissor, SseEventBuilder evento) {
        try {
            emissor.send(evento);
        } catch (IOException | IllegalStateException e) {
            log.debug("Conexão encerrada pelo cliente {}", usuarioId);
            remover(usuarioId, emissor);
        }
    }

    private void remover(Long usuarioId, SseEmitter emissor) {
        conexoes.computeIfPresent(usuarioId, (id, emissores) -> {
            emissores.remove(emissor);
            return emissores.isEmpty() ? null : emissores;
        });
    }
}
