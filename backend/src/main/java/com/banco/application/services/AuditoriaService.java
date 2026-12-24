package com.banco.application.services;

import com.banco.application.dto.AuditoriaResponseDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AuditoriaService {

    void registrar(String acao, String entidade, Long entidadeId, Long usuarioId, String detalhes);

    Page<AuditoriaResponseDTO> listarPorUsuario(Long usuarioId, Pageable pageable);

    Page<AuditoriaResponseDTO> listarTodas(Pageable pageable);
}
