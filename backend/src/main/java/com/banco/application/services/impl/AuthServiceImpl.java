package com.banco.application.services.impl;

import com.banco.application.dto.LoginDTO;
import com.banco.application.dto.SessaoDTO;
import com.banco.application.services.AuditoriaService;
import com.banco.application.services.AuthService;
import com.banco.application.services.UsuarioService;
import com.banco.domain.entities.Usuario;
import com.banco.infrastructure.repositories.UsuarioRepository;
import com.banco.infrastructure.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthServiceImpl implements AuthService {

    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;
    private final AuditoriaService auditoriaService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final String hashFicticio;

    public AuthServiceImpl(UsuarioRepository usuarioRepository, UsuarioService usuarioService,
                           AuditoriaService auditoriaService, PasswordEncoder passwordEncoder,
                           JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.usuarioService = usuarioService;
        this.auditoriaService = auditoriaService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.hashFicticio = passwordEncoder.encode("senha-que-ninguem-usa");
    }

    @Override
    public SessaoDTO entrar(LoginDTO dto) {
        Optional<Usuario> encontrado = usuarioRepository.findByEmailAndAtivo(dto.email().trim());

        // Compara sempre, mesmo sem usuário, para o tempo de resposta não revelar quais emails existem.
        String hash = encontrado.map(Usuario::getSenha).orElse(hashFicticio);
        boolean senhaCorreta = passwordEncoder.matches(dto.senha(), hash);

        if (encontrado.isEmpty() || !senhaCorreta) {
            encontrado.ifPresent(u -> auditoriaService.registrar(
                "LOGIN_FALHOU", "Usuario", u.getId(), u.getId(), "Senha incorreta"));
            throw new BadCredentialsException("Email ou senha incorretos");
        }

        Usuario usuario = encontrado.get();
        auditoriaService.registrar("LOGIN", "Usuario", usuario.getId(), usuario.getId(), "Acesso à conta");
        JwtService.Token token = jwtService.gerar(usuario.getId());
        return new SessaoDTO(token.valor(), token.expiraEm(), usuarioService.buscarPorId(usuario.getId()));
    }
}
