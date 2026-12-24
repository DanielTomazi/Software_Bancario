package com.banco.application.services.impl;

import com.banco.application.dto.*;
import com.banco.application.services.AuditoriaService;
import com.banco.application.services.TransacaoService;
import com.banco.domain.entities.Conta;
import com.banco.domain.entities.Transacao;
import com.banco.infrastructure.repositories.ContaRepository;
import com.banco.infrastructure.repositories.TransacaoRepository;
import com.banco.infrastructure.security.ControleAcesso;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@Transactional
public class TransacaoServiceImpl implements TransacaoService {

    private static final BigDecimal LIMITE_PIX = new BigDecimal("20000");

    private final TransacaoRepository transacaoRepository;
    private final ContaRepository contaRepository;
    private final AuditoriaService auditoriaService;
    private final ControleAcesso controleAcesso;
    private final ApplicationEventPublisher eventos;

    @Autowired
    public TransacaoServiceImpl(TransacaoRepository transacaoRepository, ContaRepository contaRepository,
                                AuditoriaService auditoriaService, ControleAcesso controleAcesso,
                                ApplicationEventPublisher eventos) {
        this.transacaoRepository = transacaoRepository;
        this.contaRepository = contaRepository;
        this.auditoriaService = auditoriaService;
        this.controleAcesso = controleAcesso;
        this.eventos = eventos;
    }

    @Override
    public TransacaoResponseDTO realizarDeposito(DepositoDTO dto) {
        Conta conta = buscarContaAtiva(dto.numeroConta(), dto.agencia());
        Transacao transacao = Transacao.criarDeposito(dto.valor(), conta, dto.descricao());
        return executar(transacao, () -> conta.depositar(dto.valor()));
    }

    @Override
    public TransacaoResponseDTO realizarSaque(SaqueDTO dto) {
        Conta conta = buscarContaAtiva(dto.numeroConta(), dto.agencia());
        controleAcesso.exigirTitular(conta);

        Transacao transacao = Transacao.criarSaque(dto.valor(), conta, dto.descricao());
        return executar(transacao, () -> conta.sacar(dto.valor()));
    }

    @Override
    public TransacaoResponseDTO realizarTransferencia(TransferenciaDTO dto) {
        ParDeContas contas = buscarParDeContas(dto, "Não é possível transferir para a mesma conta");
        Transacao transacao = Transacao.criarTransferencia(
            dto.valor(), contas.origem(), contas.destino(), dto.descricao());
        return executar(transacao, () -> mover(contas, dto.valor()));
    }

    @Override
    public TransacaoResponseDTO realizarPix(TransferenciaDTO dto) {
        if (dto.valor().compareTo(LIMITE_PIX) > 0) {
            throw new IllegalArgumentException("Valor excede o limite de R$ 20.000 para PIX");
        }

        ParDeContas contas = buscarParDeContas(dto, "Não é possível fazer PIX para a mesma conta");
        Transacao transacao = Transacao.criarPix(
            dto.valor(), contas.origem(), contas.destino(), dto.descricao());
        return executar(transacao, () -> mover(contas, dto.valor()));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TransacaoResponseDTO> buscarExtratoPorConta(String numeroConta, Pageable pageable) {
        Conta conta = contaRepository.findByNumeroConta(numeroConta)
            .orElseThrow(() -> new EntityNotFoundException("Conta não encontrada: " + numeroConta));
        exigirAcessoAoExtrato(conta);

        return transacaoRepository.findByContaOrigemOrContaDestino(conta, pageable)
            .map(this::mapearParaDTO);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TransacaoResponseDTO> buscarTransacoesPorPeriodo(String numeroConta,
                                                                LocalDateTime dataInicio,
                                                                LocalDateTime dataFim) {
        Conta conta = contaRepository.findByNumeroConta(numeroConta)
            .orElseThrow(() -> new EntityNotFoundException("Conta não encontrada: " + numeroConta));
        exigirAcessoAoExtrato(conta);

        return transacaoRepository.findByContaAndDataTransacaoBetween(conta, dataInicio, dataFim)
            .stream()
            .map(this::mapearParaDTO)
            .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TransacaoResponseDTO> buscarTransacoesFalhadas() {
        return transacaoRepository.findTransacoesFalhadas()
            .stream()
            .map(this::mapearParaDTO)
            .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public TransacaoResponseDTO buscarPorId(Long id) {
        Transacao transacao = transacaoRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Transação não encontrada com ID: " + id));

        boolean participa = Stream.of(transacao.getContaOrigem(), transacao.getContaDestino())
            .filter(Objects::nonNull)
            .anyMatch(conta -> controleAcesso.podeAcessar(conta.getUsuario().getId()));
        if (!participa) {
            throw new AccessDeniedException("Você não tem acesso a esta transação");
        }
        return mapearParaDTO(transacao);
    }

    /** Regras de negócio recusadas não são descartadas: ficam no extrato como tentativa que falhou. */
    private TransacaoResponseDTO executar(Transacao transacao, Runnable operacao) {
        try {
            operacao.run();
        } catch (IllegalArgumentException e) {
            transacao.marcarComoFalhou(e.getMessage());
        }

        TransacaoResponseDTO resultado = mapearParaDTO(transacaoRepository.save(transacao));
        auditar(transacao);
        if (transacao.getSucesso()) {
            notificar(transacao, resultado);
        }
        return resultado;
    }

    private void mover(ParDeContas contas, BigDecimal valor) {
        contas.origem().sacar(valor);
        contas.destino().depositar(valor);
    }

    /** Bloqueia sempre na mesma ordem, para duas transferências cruzadas não travarem uma à outra. */
    private ParDeContas buscarParDeContas(TransferenciaDTO dto, String mensagemMesmaConta) {
        int ordem = dto.numeroContaOrigem().compareTo(dto.numeroContaDestino());
        if (ordem == 0) {
            throw new IllegalArgumentException(mensagemMesmaConta);
        }

        Conta origem;
        Conta destino;
        if (ordem < 0) {
            origem = buscarContaAtiva(dto.numeroContaOrigem(), dto.agenciaOrigem());
            destino = buscarContaAtiva(dto.numeroContaDestino(), dto.agenciaDestino());
        } else {
            destino = buscarContaAtiva(dto.numeroContaDestino(), dto.agenciaDestino());
            origem = buscarContaAtiva(dto.numeroContaOrigem(), dto.agenciaOrigem());
        }
        controleAcesso.exigirTitular(origem);
        return new ParDeContas(origem, destino);
    }

    private void auditar(Transacao transacao) {
        String acao = transacao.getTipoTransacao().name() + (transacao.getSucesso() ? "" : "_RECUSADO");
        String detalhes = "Valor " + transacao.getValor()
            + (transacao.getMotivoFalha() != null ? ", motivo: " + transacao.getMotivoFalha() : "");
        auditoriaService.registrar(acao, "Transacao", transacao.getId(),
            controleAcesso.usuarioAtual().getId(), detalhes);
    }

    private void notificar(Transacao transacao, TransacaoResponseDTO resultado) {
        Long remetente = transacao.getContaOrigem() != null ? transacao.getContaOrigem().getUsuario().getId() : null;
        Long recebedor = transacao.getContaDestino() != null ? transacao.getContaDestino().getUsuario().getId() : null;

        if (remetente != null) {
            eventos.publishEvent(new MovimentacaoEvento(remetente, false, resultado));
        }
        if (recebedor != null && !recebedor.equals(remetente)) {
            eventos.publishEvent(new MovimentacaoEvento(recebedor, true, resultado));
        }
    }

    private void exigirAcessoAoExtrato(Conta conta) {
        controleAcesso.exigirAcessoAoUsuario(conta.getUsuario().getId());
    }

    private Conta buscarContaAtiva(String numeroConta, String agencia) {
        return contaRepository.findByNumeroContaAndAgenciaAndAtiva(numeroConta, agencia)
            .orElseThrow(() -> new EntityNotFoundException(
                "Conta não encontrada ou inativa: " + numeroConta + " - Agência: " + agencia));
    }

    private TransacaoResponseDTO mapearParaDTO(Transacao transacao) {
        return new TransacaoResponseDTO(
            transacao.getId(),
            transacao.getTipoTransacao(),
            transacao.getValor(),
            transacao.getDataTransacao(),
            transacao.getDescricao(),
            transacao.getContaOrigem() != null ? transacao.getContaOrigem().getNumeroConta() : null,
            transacao.getContaDestino() != null ? transacao.getContaDestino().getNumeroConta() : null,
            transacao.getContaOrigem() != null ? transacao.getContaOrigem().getUsuario().getNome() : null,
            transacao.getContaDestino() != null ? transacao.getContaDestino().getUsuario().getNome() : null,
            transacao.getSucesso(),
            transacao.getMotivoFalha()
        );
    }

    private record ParDeContas(Conta origem, Conta destino) {}
}
