package com.banco.infrastructure.config;

import com.banco.application.dto.AcessoDemonstracaoDTO;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Define o que existe de fictício em cada perfil: tudo em dev, somente clientes em demo
 * e nada em prod.
 */
@Component
public class Demonstracao {

    public static final String EMAIL_CLIENTE = "marina@lastro.dev";
    public static final String SENHA_CLIENTE = "demo1234";
    public static final String EMAIL_ADMIN = "admin@lastro.dev";
    public static final String SENHA_ADMIN = "admin1234";

    private static final String DOMINIO = "@lastro.dev";

    private final boolean dev;
    private final boolean publica;

    public Demonstracao(Environment ambiente) {
        this.dev = ambiente.acceptsProfiles(Profiles.of("dev"));
        this.publica = ambiente.acceptsProfiles(Profiles.of("demo"));
    }

    /** O administrador fictício tem senha conhecida, então nunca existe em um site público. */
    public boolean temAdministrador() {
        return dev && !publica;
    }

    public List<AcessoDemonstracaoDTO> acessos() {
        AcessoDemonstracaoDTO cliente =
            new AcessoDemonstracaoDTO("Entrar como cliente", EMAIL_CLIENTE, SENHA_CLIENTE);
        if (temAdministrador()) {
            return List.of(cliente,
                new AcessoDemonstracaoDTO("Entrar como administrador", EMAIL_ADMIN, SENHA_ADMIN));
        }
        return publica ? List.of(cliente) : List.of();
    }

    /** Em um site público, um visitante não pode mudar o acesso que os outros também usam. */
    public void exigirAcessoEditavel(String email) {
        if (publica && email.endsWith(DOMINIO)) {
            throw new IllegalArgumentException(
                "Este acesso é compartilhado na demonstração e não pode ser alterado. Crie seu próprio cadastro para testar");
        }
    }
}
