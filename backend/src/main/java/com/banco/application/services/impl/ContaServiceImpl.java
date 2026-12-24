package com.banco.application.services.impl;

import com.banco.application.dto.ContaResponseDTO;
import com.banco.application.dto.CriarContaDTO;
import com.banco.application.dto.DestinatarioDTO;
import com.banco.application.services.AuditoriaService;
import com.banco.application.services.ContaService;
import com.banco.domain.entities.Conta;
import com.banco.domain.entities.Usuario;
import com.banco.domain.enums.TipoConta;
import com.banco.infrastructure.repositories.ContaRepository;
import com.banco.infrastructure.repositories.UsuarioRepository;
import com.banco.infrastructure.security.ControleAcesso;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.stream.Collectors;

@Service
@Transactional
public class ContaServiceImpl implements ContaService {

    private final ContaRepository contaRepository;
    private final UsuarioRepository usuarioRepository;
    private final AuditoriaService auditoriaService;
    private final ControleAcesso controleAcesso;
    private final Random random = new SecureRandom();

    @Autowired
    public ContaServiceImpl(ContaRepository contaRepository, UsuarioRepository usuarioRepository,
                            AuditoriaService auditoriaService, ControleAcesso controleAcesso) {
        this.contaRepository = contaRepository;
        this.usuarioRepository = usuarioRepository;
        this.auditoriaService = auditoriaService;
        this.controleAcesso = controleAcesso;
    }

    @Override
    public ContaResponseDTO criarConta(CriarContaDTO dto) {
        controleAcesso.exigirAcessoAoUsuario(dto.usuarioId());

        Usuario usuario = usuarioRepository.findById(dto.usuarioId())
            .orElseThrow(() -> new EntityNotFoundException("Usuário não encontrado com ID: " + dto.usuarioId()));

        if (!usuario.getAtivo()) {
            throw new IllegalArgumentException("Usuário está inativo");
        }

        long contasAtivas = contaRepository.countContasAtivasByUsuarioId(dto.usuarioId());
        if (contasAtivas >= 5) {
            throw new IllegalArgumentException("Usuário já possui o limite máximo de 5 contas");
        }

        List<Conta> contasExistentes = contaRepository.findByUsuarioIdAndTipoContaAndAtiva(
            dto.usuarioId(), dto.tipoConta());

        if (!contasExistentes.isEmpty() && (dto.tipoConta() == TipoConta.POUPANCA || dto.tipoConta() == TipoConta.SALARIO)) {
            throw new IllegalArgumentException("Usuário já possui uma conta " + dto.tipoConta().getDescricao());
        }

        String numeroConta = gerarNumeroConta();

        Conta conta = new Conta(numeroConta, dto.agencia(), dto.tipoConta(), usuario);
        Conta contaSalva = contaRepository.save(conta);
        auditoriaService.registrar("CONTA_ABERTA", "Conta", contaSalva.getId(), usuario.getId(),
            dto.tipoConta().getDescricao() + " " + numeroConta);

        return mapearParaDTO(contaSalva);
    }

    @Override
    @Transactional(readOnly = true)
    public ContaResponseDTO buscarPorId(Long id) {
        Conta conta = contaRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Conta não encontrada com ID: " + id));
        controleAcesso.exigirAcessoAoUsuario(conta.getUsuario().getId());
        return mapearParaDTO(conta);
    }

    @Override
    @Transactional(readOnly = true)
    public ContaResponseDTO buscarPorNumeroConta(String numeroConta) {
        Conta conta = contaRepository.findByNumeroConta(numeroConta)
            .orElseThrow(() -> new EntityNotFoundException("Conta não encontrada: " + numeroConta));
        controleAcesso.exigirAcessoAoUsuario(conta.getUsuario().getId());
        return mapearParaDTO(conta);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContaResponseDTO> listarContasPorUsuario(Long usuarioId) {
        controleAcesso.exigirAcessoAoUsuario(usuarioId);
        Usuario usuario = usuarioRepository.findById(usuarioId)
            .orElseThrow(() -> new EntityNotFoundException("Usuário não encontrado com ID: " + usuarioId));

        return contaRepository.findByUsuarioAndAtiva(usuario, true)
            .stream()
            .map(this::mapearParaDTO)
            .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContaResponseDTO> listarContasPorUsuarioETipo(Long usuarioId, TipoConta tipoConta) {
        controleAcesso.exigirAcessoAoUsuario(usuarioId);
        return contaRepository.findByUsuarioIdAndTipoContaAndAtiva(usuarioId, tipoConta)
            .stream()
            .map(this::mapearParaDTO)
            .collect(Collectors.toList());
    }

    @Override
    public void desativarConta(Long id) {
        Conta conta = contaRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Conta não encontrada com ID: " + id));

        controleAcesso.exigirAcessoAoUsuario(conta.getUsuario().getId());

        if (conta.getSaldo().compareTo(java.math.BigDecimal.ZERO) != 0) {
            throw new IllegalArgumentException("Não é possível desativar conta com saldo diferente de zero");
        }

        conta.setAtiva(false);
        contaRepository.save(conta);
        auditoriaService.registrar("CONTA_ENCERRADA", "Conta", id, conta.getUsuario().getId(),
            conta.getTipoConta().getDescricao() + " " + conta.getNumeroConta());
    }

    @Override
    @Transactional(readOnly = true)
    public DestinatarioDTO localizarDestinatario(String chave) {
        String texto = chave.trim();
        String digitos = texto.replaceAll("\\D", "");

        Optional<Conta> conta;
        if (texto.contains("@")) {
            conta = usuarioRepository.findByEmailAndAtivo(texto).flatMap(this::contaPrincipal);
        } else if (digitos.length() == 11) {
            conta = usuarioRepository.findByCpf(digitos).flatMap(this::contaPrincipal);
        } else {
            conta = contaRepository.findByNumeroConta(digitos);
        }

        return conta
            .filter(c -> c.getAtiva() && c.getUsuario().getAtivo())
            .map(c -> new DestinatarioDTO(c.getNumeroConta(), c.getAgencia(), c.getTipoConta(),
                c.getUsuario().getNome(), mascararCpf(c.getUsuario().getCpf())))
            .orElseThrow(() -> new EntityNotFoundException("Nenhuma conta encontrada para essa chave"));
    }

    /** A conta corrente mais antiga recebe. Sem ela, vale a conta ativa mais antiga. */
    private Optional<Conta> contaPrincipal(Usuario usuario) {
        return contaRepository.findByUsuarioAndAtiva(usuario, true).stream()
            .min(Comparator.comparing((Conta c) -> c.getTipoConta() != TipoConta.CORRENTE)
                .thenComparing(Conta::getId));
    }

    private String mascararCpf(String cpf) {
        return "***." + cpf.substring(3, 6) + "." + cpf.substring(6, 9) + "-**";
    }

    @Override
    public String gerarNumeroConta() {
        String numeroConta;
        do {
            numeroConta = String.format("%08d", random.nextInt(99999999));
        } while (existePorNumeroConta(numeroConta));

        return numeroConta;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existePorNumeroConta(String numeroConta) {
        return contaRepository.existsByNumeroConta(numeroConta);
    }

    private ContaResponseDTO mapearParaDTO(Conta conta) {
        return new ContaResponseDTO(
            conta.getId(),
            conta.getNumeroConta(),
            conta.getAgencia(),
            conta.getTipoConta(),
            conta.getSaldo(),
            conta.getDataCriacao(),
            conta.getAtiva(),
            conta.getUsuario().getNome()
        );
    }
}
