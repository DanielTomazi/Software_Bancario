package com.banco.infrastructure.config;

import com.banco.domain.entities.Conta;
import com.banco.domain.entities.Transacao;
import com.banco.domain.entities.Usuario;
import com.banco.domain.enums.Papel;
import com.banco.domain.enums.TipoConta;
import com.banco.infrastructure.repositories.ContaRepository;
import com.banco.infrastructure.repositories.TransacaoRepository;
import com.banco.infrastructure.repositories.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

@Configuration
public class DadosIniciais {

    /** Primeiro administrador, criado apenas se ADMIN_EMAIL e ADMIN_SENHA forem informados. */
    @Bean
    CommandLineRunner administradorInicial(UsuarioRepository usuarios, PasswordEncoder encoder,
                                           @Value("${app.admin.email:}") String email,
                                           @Value("${app.admin.senha:}") String senha) {
        return args -> {
            if (!email.isBlank() && !senha.isBlank() && !usuarios.existsByEmail(email)) {
                Usuario admin = new Usuario("Administrador", "00000000000", email, encoder.encode(senha));
                admin.setPapel(Papel.ADMIN);
                usuarios.save(admin);
            }
        };
    }

    /** Pessoas, contas e seis meses de movimentações fictícias. Existe nos perfis dev e demo, nunca em prod. */
    @Bean
    @Profile({"dev", "demo"})
    CommandLineRunner dadosDeDemonstracao(UsuarioRepository usuarios, ContaRepository contas,
                                          TransacaoRepository transacoes, PasswordEncoder encoder,
                                          Demonstracao demonstracao) {
        return args -> new Gerador(usuarios, contas, transacoes, encoder).criar(demonstracao.temAdministrador());
    }

    private static class Gerador {

        private static final String AGENCIA = "0001";
        private static final int MESES = 6;
        private static final LocalDate INICIO = LocalDate.now().minusMonths(MESES).withDayOfMonth(1);

        private final UsuarioRepository usuarios;
        private final ContaRepository contas;
        private final TransacaoRepository transacoes;
        private final PasswordEncoder encoder;
        private final Random sorteio = new Random(7);
        private final List<Transacao> agenda = new ArrayList<>();

        Gerador(UsuarioRepository usuarios, ContaRepository contas,
                TransacaoRepository transacoes, PasswordEncoder encoder) {
            this.usuarios = usuarios;
            this.contas = contas;
            this.transacoes = transacoes;
            this.encoder = encoder;
        }

        void criar(boolean comAdministrador) {
            if (usuarios.existsByEmail(Demonstracao.EMAIL_CLIENTE)) {
                return;
            }

            if (comAdministrador) {
                Usuario admin = usuario("Administração", "99988877766",
                    Demonstracao.EMAIL_ADMIN, Demonstracao.SENHA_ADMIN);
                admin.setPapel(Papel.ADMIN);
                usuarios.save(admin);
            }

            Usuario marina = usuario("Marina Alves", "11122233344",
                Demonstracao.EMAIL_CLIENTE, Demonstracao.SENHA_CLIENTE);
            Conta corrente = conta("20481937", TipoConta.CORRENTE, marina);
            Conta poupanca = conta("31750264", TipoConta.POUPANCA, marina);
            Conta salario = conta("47029158", TipoConta.SALARIO, marina);

            Conta rafael = conta("58213046", TipoConta.CORRENTE,
                usuario("Rafael Nogueira", "22233344455", "rafael@lastro.dev", Demonstracao.SENHA_CLIENTE));
            Conta beatriz = conta("60937421", TipoConta.CORRENTE,
                usuario("Beatriz Sampaio", "33344455566", "beatriz@lastro.dev", Demonstracao.SENHA_CLIENTE));
            Conta mercado = conta("71460895", TipoConta.CORRENTE,
                usuario("Mercado Aroeira", "44455566677", "mercado@lastro.dev", Demonstracao.SENHA_CLIENTE));
            Conta imobiliaria = conta("82504713", TipoConta.CORRENTE,
                usuario("Imobiliária Ipê", "55566677788", "imobiliaria@lastro.dev", Demonstracao.SENHA_CLIENTE));
            Conta energia = conta("93671580", TipoConta.CORRENTE,
                usuario("Energia Serra Azul", "66677788899", "energia@lastro.dev", Demonstracao.SENHA_CLIENTE));

            agendar(Transacao.criarDeposito(valor(4200), corrente, "Saldo inicial"), INICIO, 9);
            agendar(Transacao.criarDeposito(valor(8000), poupanca, "Saldo inicial"), INICIO, 9);
            agendar(Transacao.criarDeposito(valor(3500), rafael, "Saldo inicial"), INICIO, 9);
            agendar(Transacao.criarDeposito(valor(2800), beatriz, "Saldo inicial"), INICIO, 9);

            for (int m = 0; m <= MESES; m++) {
                LocalDate mes = INICIO.plusMonths(m);
                agendar(Transacao.criarDeposito(valor(7850), salario, "Salário"), mes.withDayOfMonth(5), 6);
                agendar(Transacao.criarTransferencia(valor(7000), salario, corrente, "Salário para o mês"),
                    mes.withDayOfMonth(5), 8);
                agendar(Transacao.criarTransferencia(valor(2150), corrente, imobiliaria, "Aluguel"),
                    mes.withDayOfMonth(8), 10);
                agendar(Transacao.criarPix(entre(140, 260), corrente, energia, "Conta de luz"),
                    mes.withDayOfMonth(12), 11);
                agendar(Transacao.criarTransferencia(entre(600, 1500), corrente, poupanca, "Reserva"),
                    mes.withDayOfMonth(6), 9);
                agendar(Transacao.criarDeposito(entre(2600, 3400), rafael, "Projetos do mês"),
                    mes.withDayOfMonth(10), 9);
                agendar(Transacao.criarPix(entre(180, 900), rafael, corrente, "Parte da viagem"),
                    mes.withDayOfMonth(17), 20);
                agendar(Transacao.criarSaque(entre(80, 300), corrente, "Dinheiro para a feira"),
                    mes.withDayOfMonth(21), 15);
                agendar(Transacao.criarPix(entre(60, 240), corrente, beatriz, "Jantar dividido"),
                    mes.withDayOfMonth(24), 22);
                for (int semana = 0; semana < 4; semana++) {
                    agendar(Transacao.criarPix(entre(90, 420), corrente, mercado, "Compras da semana"),
                        mes.withDayOfMonth(3 + semana * 7), 18);
                }
            }

            LocalDateTime agora = LocalDateTime.now();
            agenda.removeIf(t -> t.getDataTransacao().isAfter(agora));
            agenda.sort(Comparator.comparing(Transacao::getDataTransacao));
            agenda.forEach(this::liquidar);

            contas.saveAll(List.of(corrente, poupanca, salario, rafael, beatriz, mercado, imobiliaria, energia));
            transacoes.saveAll(agenda);
        }

        private Usuario usuario(String nome, String cpf, String email, String senha) {
            return usuarios.save(new Usuario(nome, cpf, email, encoder.encode(senha)));
        }

        private Conta conta(String numero, TipoConta tipo, Usuario titular) {
            Conta conta = new Conta(numero, AGENCIA, tipo, titular);
            conta.setDataCriacao(INICIO.atTime(8, 0));
            return contas.save(conta);
        }

        private void agendar(Transacao transacao, LocalDate dia, int hora) {
            transacao.setDataTransacao(dia.atTime(hora, sorteio.nextInt(60), sorteio.nextInt(60)));
            agenda.add(transacao);
        }

        private void liquidar(Transacao transacao) {
            try {
                if (transacao.getContaOrigem() != null) {
                    transacao.getContaOrigem().sacar(transacao.getValor());
                }
                if (transacao.getContaDestino() != null) {
                    transacao.getContaDestino().depositar(transacao.getValor());
                }
            } catch (IllegalArgumentException e) {
                transacao.marcarComoFalhou(e.getMessage());
            }
        }

        private BigDecimal valor(double quantia) {
            return BigDecimal.valueOf(quantia).setScale(2, RoundingMode.HALF_UP);
        }

        private BigDecimal entre(int minimo, int maximo) {
            return valor(minimo + sorteio.nextDouble() * (maximo - minimo));
        }
    }
}
