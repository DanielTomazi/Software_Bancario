package com.banco.presentation;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Percorre a API real, com segurança e banco H2, usando os dados de demonstração. */
@SpringBootTest
@AutoConfigureMockMvc
class FluxoBancarioTest {

    private static final String CONTA_MARINA = "20481937";
    private static final String CONTA_RAFAEL = "58213046";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Test
    void semToken_DeveResponder401() throws Exception {
        mvc.perform(get("/api/contas/1")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/usuarios")).andExpect(status().isUnauthorized());
    }

    @Test
    void senhaErrada_DeveResponder401() throws Exception {
        login("marina@lastro.dev", "errada").andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.message").value("Email ou senha incorretos"));
    }

    @Test
    void cliente_NaoAcessaDadosDeOutroTitular() throws Exception {
        String marina = token("marina@lastro.dev", "demo1234");

        mvc.perform(autenticado(get("/api/contas/numero/" + CONTA_RAFAEL), marina)).andExpect(status().isForbidden());
        mvc.perform(autenticado(get("/api/transacoes/extrato/" + CONTA_RAFAEL), marina)).andExpect(status().isForbidden());
        mvc.perform(autenticado(get("/api/usuarios"), marina)).andExpect(status().isForbidden());
        pix(marina, CONTA_RAFAEL, CONTA_MARINA, "10.00").andExpect(status().isForbidden());
    }

    @Test
    void admin_ListaUsuariosMasNaoMovimentaContaDeCliente() throws Exception {
        String admin = token("admin@lastro.dev", "admin1234");

        mvc.perform(autenticado(get("/api/usuarios"), admin)).andExpect(status().isOk());
        pix(admin, CONTA_MARINA, CONTA_RAFAEL, "10.00").andExpect(status().isForbidden());
    }

    @Test
    void pix_MoveSaldoEntreContas() throws Exception {
        String marina = token("marina@lastro.dev", "demo1234");
        String rafael = token("rafael@lastro.dev", "demo1234");
        BigDecimal origemAntes = saldo(marina, CONTA_MARINA);
        BigDecimal destinoAntes = saldo(rafael, CONTA_RAFAEL);

        pix(marina, CONTA_MARINA, CONTA_RAFAEL, "25.50").andExpect(status().isCreated())
            .andExpect(jsonPath("$.sucesso").value(true))
            .andExpect(jsonPath("$.nomeDestino").value("Rafael Nogueira"));

        assertEquals(origemAntes.subtract(new BigDecimal("25.50")), saldo(marina, CONTA_MARINA));
        assertEquals(destinoAntes.add(new BigDecimal("25.50")), saldo(rafael, CONTA_RAFAEL));
    }

    @Test
    void pix_AcimaDoLimiteEhRecusado() throws Exception {
        pix(token("marina@lastro.dev", "demo1234"), CONTA_MARINA, CONTA_RAFAEL, "20000.01")
            .andExpect(status().isBadRequest());
    }

    @Test
    void saqueSemSaldo_FicaRegistradoComoFalha() throws Exception {
        String marina = token("marina@lastro.dev", "demo1234");
        BigDecimal antes = saldo(marina, CONTA_MARINA);

        mvc.perform(autenticado(post("/api/transacoes/saque"), marina).content("""
                {"numeroConta":"%s","agencia":"0001","valor":9999999}""".formatted(CONTA_MARINA)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.sucesso").value(false))
            .andExpect(jsonPath("$.motivoFalha").value("Saldo insuficiente"));

        assertEquals(antes, saldo(marina, CONTA_MARINA));
    }

    @Test
    void depositosSimultaneos_NaoPerdemDinheiro() throws Exception {
        String beatriz = token("beatriz@lastro.dev", "demo1234");
        String conta = "60937421";
        BigDecimal antes = saldo(beatriz, conta);

        ExecutorService executor = Executors.newFixedThreadPool(8);
        try {
            List<Callable<Integer>> depositos = IntStream.range(0, 20).<Callable<Integer>>mapToObj(i -> () ->
                mvc.perform(autenticado(post("/api/transacoes/deposito"), beatriz).content("""
                    {"numeroConta":"%s","agencia":"0001","valor":1.00}""".formatted(conta)))
                    .andReturn().getResponse().getStatus()).toList();
            for (var resultado : executor.invokeAll(depositos)) {
                assertEquals(201, resultado.get());
            }
        } finally {
            executor.shutdown();
        }

        assertEquals(antes.add(new BigDecimal("20.00")), saldo(beatriz, conta));
    }

    @Test
    void destinatario_EhLocalizadoSemExporSaldo() throws Exception {
        mvc.perform(autenticado(get("/api/contas/destinatario").param("chave", "rafael@lastro.dev"),
                token("marina@lastro.dev", "demo1234")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.numeroConta").value(CONTA_RAFAEL))
            .andExpect(jsonPath("$.cpfMascarado").value("***.333.444-**"))
            .andExpect(jsonPath("$.saldo").doesNotExist());
    }

    private ResultActions login(String email, String senha) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(email, senha)));
    }

    private String token(String email, String senha) throws Exception {
        return ler(login(email, senha).andExpect(status().isOk())).get("token").asText();
    }

    private BigDecimal saldo(String token, String conta) throws Exception {
        return ler(mvc.perform(autenticado(get("/api/contas/numero/" + conta), token)).andExpect(status().isOk()))
            .get("saldo").decimalValue().setScale(2);
    }

    private ResultActions pix(String token, String origem, String destino, String valor) throws Exception {
        return mvc.perform(autenticado(post("/api/transacoes/pix"), token).content("""
            {"numeroContaOrigem":"%s","agenciaOrigem":"0001",
             "numeroContaDestino":"%s","agenciaDestino":"0001","valor":%s}""".formatted(origem, destino, valor)));
    }

    private MockHttpServletRequestBuilder autenticado(MockHttpServletRequestBuilder requisicao, String token) {
        return requisicao.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private JsonNode ler(ResultActions resultado) throws Exception {
        return json.readTree(resultado.andReturn().getResponse().getContentAsString());
    }
}
