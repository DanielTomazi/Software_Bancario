package com.banco.presentation;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** O perfil demo fica exposto na internet, então o que ele esconde importa tanto quanto o que oferece. */
@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:demo",
    "app.cors.origens=https://site.exemplo.com",
    "app.admin.email=dono@exemplo.com",
    "app.admin.senha=senha-do-dono"
})
@ActiveProfiles("demo")
@AutoConfigureMockMvc
class PerfilDemoTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Test
    void ofereceSomenteOCliente() throws Exception {
        mvc.perform(get("/api/auth/demonstracao")).andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].email").value("marina@lastro.dev"));
        login("marina@lastro.dev", "demo1234").andExpect(status().isOk());
    }

    @Test
    void administradorPadraoNaoExiste_MasOConfiguradoSim() throws Exception {
        login("admin@lastro.dev", "admin1234").andExpect(status().isUnauthorized());
        login("dono@exemplo.com", "senha-do-dono").andExpect(status().isOk())
            .andExpect(jsonPath("$.usuario.papel").value("ADMIN"));
    }

    @Test
    void acessoCompartilhadoNaoPodeSerAlterado() throws Exception {
        var sessao = json.readTree(login("marina@lastro.dev", "demo1234")
            .andReturn().getResponse().getContentAsString());
        String cabecalho = "Bearer " + sessao.get("token").asText();
        String rota = "/api/usuarios/" + sessao.get("usuario").get("id").asLong();

        mvc.perform(put(rota).header("Authorization", cabecalho).contentType(MediaType.APPLICATION_JSON).content("""
                {"nome":"Marina","cpf":"11122233344","email":"marina@lastro.dev","senha":"outra123","senhaAtual":"demo1234"}"""))
            .andExpect(status().isBadRequest());
        mvc.perform(delete(rota).header("Authorization", cabecalho)).andExpect(status().isBadRequest());
        login("marina@lastro.dev", "demo1234").andExpect(status().isOk());
    }

    @Test
    void origemDoSiteEhAceitaEOutrasNao() throws Exception {
        String corpo = "{\"email\":\"marina@lastro.dev\",\"senha\":\"demo1234\"}";
        mvc.perform(post("/api/auth/login").header("Origin", "https://site.exemplo.com")
            .contentType(MediaType.APPLICATION_JSON).content(corpo)).andExpect(status().isOk());
        mvc.perform(post("/api/auth/login").header("Origin", "https://outro.exemplo.com")
            .contentType(MediaType.APPLICATION_JSON).content(corpo)).andExpect(status().isForbidden());
    }

    private ResultActions login(String email, String senha) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(email, senha)));
    }
}
