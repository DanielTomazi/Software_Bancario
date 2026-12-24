package com.banco.application.services;

import com.banco.application.dto.LoginDTO;
import com.banco.application.dto.SessaoDTO;

public interface AuthService {

    SessaoDTO entrar(LoginDTO dto);
}
