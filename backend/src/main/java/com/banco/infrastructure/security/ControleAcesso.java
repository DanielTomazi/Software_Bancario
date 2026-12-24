package com.banco.infrastructure.security;

import com.banco.domain.entities.Conta;
import com.banco.domain.entities.Usuario;
import com.banco.domain.enums.Papel;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Garante que cada cliente só enxergue e movimente o que é dele. */
@Component
public class ControleAcesso {

    public Usuario usuarioAtual() {
        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacao != null && autenticacao.getPrincipal() instanceof Usuario usuario) {
            return usuario;
        }
        throw new AccessDeniedException("Sessão inválida");
    }

    /** Leitura: o próprio titular ou um administrador. */
    public void exigirAcessoAoUsuario(Long usuarioId) {
        if (!podeAcessar(usuarioId)) {
            throw new AccessDeniedException("Você não tem acesso a este recurso");
        }
    }

    /** Movimentação de dinheiro: somente o titular, nem o administrador pode. */
    public void exigirTitular(Conta conta) {
        if (!conta.getUsuario().getId().equals(usuarioAtual().getId())) {
            throw new AccessDeniedException("Esta conta pertence a outro titular");
        }
    }

    public boolean podeAcessar(Long usuarioId) {
        Usuario atual = usuarioAtual();
        return atual.getPapel() == Papel.ADMIN || atual.getId().equals(usuarioId);
    }
}
