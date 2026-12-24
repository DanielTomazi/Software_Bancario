package com.banco.infrastructure.repositories;

import com.banco.domain.entities.Auditoria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {

    Page<Auditoria> findByUsuarioIdOrderByDataAcaoDescIdDesc(Long usuarioId, Pageable pageable);

    Page<Auditoria> findAllByOrderByDataAcaoDescIdDesc(Pageable pageable);
}
