package com.banco.application.services.impl;

import com.banco.application.dto.AuditoriaResponseDTO;
import com.banco.application.services.AuditoriaService;
import com.banco.domain.entities.Auditoria;
import com.banco.infrastructure.repositories.AuditoriaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
@Transactional
public class AuditoriaServiceImpl implements AuditoriaService {

    private final AuditoriaRepository auditoriaRepository;

    public AuditoriaServiceImpl(AuditoriaRepository auditoriaRepository) {
        this.auditoriaRepository = auditoriaRepository;
    }

    @Override
    public void registrar(String acao, String entidade, Long entidadeId, Long usuarioId, String detalhes) {
        auditoriaRepository.save(
            new Auditoria(acao, entidade, entidadeId, usuarioId, null, detalhes, ipDaRequisicao()));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AuditoriaResponseDTO> listarPorUsuario(Long usuarioId, Pageable pageable) {
        return auditoriaRepository.findByUsuarioIdOrderByDataAcaoDescIdDesc(usuarioId, pageable)
            .map(this::mapearParaDTO);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AuditoriaResponseDTO> listarTodas(Pageable pageable) {
        return auditoriaRepository.findAllByOrderByDataAcaoDescIdDesc(pageable).map(this::mapearParaDTO);
    }

    private String ipDaRequisicao() {
        return RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes atributos
            ? atributos.getRequest().getRemoteAddr()
            : null;
    }

    private AuditoriaResponseDTO mapearParaDTO(Auditoria a) {
        return new AuditoriaResponseDTO(a.getId(), a.getAcao(), a.getEntidade(), a.getEntidadeId(),
            a.getUsuarioId(), a.getDadosNovos(), a.getDataAcao(), a.getIpOrigem());
    }
}
