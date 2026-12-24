# Lastro: software bancário com Angular e Java

Aplicação bancária completa: contas, Pix, transferências, saques, depósitos, extrato e auditoria. O front-end é em **Angular 22** e toda a regra de negócio fica em uma API **Java com Spring Boot**.

![Painel com saldo total, cartões das contas e gráfico de evolução do saldo](docs/imagens/painel.png)

> Projeto de estudo. As pessoas, contas e valores são fictícios, e nenhuma operação envolve dinheiro real.

## Como executar

Você precisa do **Java 17 ou superior** e do **Node.js 22.22.3, 24.15 ou 26 em diante**. O Maven não precisa estar instalado, porque o projeto traz o Maven Wrapper.

**1. API Java**, em um terminal:

```bash
cd backend
./mvnw spring-boot:run        # no Windows: .\mvnw.cmd spring-boot:run
```

**2. Angular**, em outro terminal:

```bash
cd frontend
npm install
npm start
```

Abra `http://localhost:4200`. A API sobe com um banco H2 em memória e seis meses de movimentações de exemplo, recriados a cada inicialização.

| Perfil | Email | Senha |
| --- | --- | --- |
| Cliente com três contas | `marina@lastro.dev` | `demo1234` |
| Cliente que recebe o Pix | `rafael@lastro.dev` | `demo1234` |
| Administrador | `admin@lastro.dev` | `admin1234` |

**Para ver o tempo real:** entre como Marina em uma janela e como Rafael em uma janela anônima. Envie um Pix de uma para a outra e o saldo de Rafael muda sozinho.

## Telas

### Entrada

![Tela de entrada com gravura animada e formulário de login](docs/imagens/entrada.png)

A gravura é um guilhochê, o padrão de linhas finas das cédulas. Ela é desenhada em canvas, se move devagar e acompanha o ponteiro. Cada conta tem a sua, gerada a partir do próprio número.

### Painel

O print no topo mostra o painel do cliente:

- **Cartões 3D** que inclinam com o ponteiro e viram para mostrar os dados da conta. Escolher um cartão muda a conta analisada em todos os blocos.
- **Evolução do saldo**, reconstruída dia a dia a partir das movimentações. Dá para percorrer com o mouse, com o toque ou com as setas do teclado.
- **Entradas e saídas** por mês e **para onde foi o dinheiro**, com filtro de 30, 90 ou 180 dias. Os gráficos de saldo e de fluxo também têm versão em tabela.

![Painel no tema escuro, com os blocos em modo de organização](docs/imagens/painel-escuro.png)

No tema escuro, o botão **Organizar** está ativo: os blocos podem ser arrastados ou movidos pelas setas, e a ordem fica salva no navegador. A troca de tema se abre em círculo a partir do botão, com a View Transitions API.

### Transferência

![Revisão de um Pix com o controle de deslizar para enviar](docs/imagens/transferencia.png)

O envio tem três etapas: quem recebe, quanto e revisão. O destinatário é localizado por email, CPF ou número da conta, e o CPF aparece mascarado para conferência. Para enviar é preciso **deslizar até o fim**, o que evita toques acidentais. No teclado, Enter confirma.

### Extrato

![Extrato agrupado por dia, com filtros e totais](docs/imagens/extrato.png)

Filtros por período, conta, tipo, sentido e texto, com totais que acompanham o resultado. A lista usa rolagem virtual: só as linhas visíveis existem na página. O resultado filtrado pode ser baixado em CSV, e cada linha abre um comprovante para imprimir ou compartilhar.

### Busca global

![Paleta de comandos mostrando transações com a palavra mercado](docs/imagens/busca.png)

`Ctrl + K` (ou `⌘ + K`) abre uma paleta que encontra páginas, ações, contas e transações, toda navegável pelo teclado.

### Administração

![Área administrativa com indicadores e registro de auditoria](docs/imagens/administracao.png)

O administrador acompanha clientes, operações recusadas e a auditoria completa, e pode desativar acessos. Ele **não** consegue movimentar o dinheiro de um cliente.

### No celular

![Painel com aviso de Pix recebido, extrato e contas em telas de celular](docs/imagens/celular.png)

A navegação vai para a parte de baixo, os cartões deslizam na horizontal e as tabelas viram listas. Na primeira tela, o aviso de Pix recebido chegou em tempo real.

## Organização

```
backend/                       API Java
└── src/main/java/com/banco/
    ├── application/           DTOs e serviços (regras dos casos de uso)
    ├── domain/                Entidades e enums
    ├── infrastructure/        Configuração, segurança, erros e repositórios
    └── presentation/          Controladores REST

frontend/                      Aplicação Angular
└── src/app/
    ├── core/                  API, sessão, estado, tempo real e cálculos
    ├── shared/                Componentes reutilizáveis
    ├── layout/                Menu, cabeçalho e diálogos globais
    └── pages/                 Uma pasta por tela, carregada sob demanda

docs/imagens/                  Prints deste README
```

**Front-end:** Angular 22 com componentes standalone, signals e rotas sob demanda, Angular CDK (arrastar e rolagem virtual), SCSS. Os gráficos são SVG e HTML próprios, sem biblioteca.

**Back-end:** Java 17, Spring Boot 3.2, Spring Security com JWT, Spring Data JPA, H2 em desenvolvimento, PostgreSQL em produção, Swagger.

## Regras e segurança

- Até **5 contas por cliente**, com no máximo uma poupança e uma conta salário.
- **Pix limitado a R$ 20.000** por operação.
- Uma conta só pode ser encerrada com saldo zero.
- Operações sem saldo são recusadas e ficam no extrato de quem tentou, com o motivo.
- Senhas com BCrypt e sessão JWT de 2 horas. Cada cliente acessa somente os próprios dados.
- As contas são bloqueadas durante a operação, então envios simultâneos não perdem dinheiro.
- Acessos, tentativas com senha errada e movimentações ficam na auditoria.

## API

Documentação interativa em `http://localhost:8080/swagger-ui.html`.

| Método e rota | O que faz |
| --- | --- |
| `POST /api/auth/login` | Entra e devolve o token |
| `GET /api/auth/demonstracao` | Acessos fictícios disponíveis |
| `GET /api/auth/me` | Dados de quem está autenticado |
| `POST /api/usuarios` | Cria um cadastro |
| `GET /api/usuarios` | Lista usuários (administrador) |
| `GET /api/usuarios/{id}` | Busca por ID |
| `GET /api/usuarios/email/{email}` | Busca por email |
| `PUT /api/usuarios/{id}` | Atualiza dados ou senha |
| `DELETE /api/usuarios/{id}` | Desativa o acesso |
| `POST /api/contas` | Abre uma conta |
| `GET /api/contas/{id}` | Busca por ID |
| `GET /api/contas/numero/{numero}` | Busca por número |
| `GET /api/contas/usuario/{usuarioId}` | Lista as contas de um usuário |
| `GET /api/contas/usuario/{usuarioId}/tipo/{tipo}` | Lista as contas de um tipo |
| `GET /api/contas/destinatario?chave=` | Localiza quem vai receber |
| `DELETE /api/contas/{id}` | Encerra uma conta |
| `POST /api/transacoes/deposito` | Deposita |
| `POST /api/transacoes/saque` | Saca |
| `POST /api/transacoes/transferencia` | Transfere |
| `POST /api/transacoes/pix` | Envia um Pix |
| `GET /api/transacoes/extrato/{numero}` | Extrato paginado |
| `GET /api/transacoes/periodo/{numero}` | Transações entre duas datas |
| `GET /api/transacoes/{id}` | Busca uma transação |
| `GET /api/transacoes/falhadas` | Operações recusadas (administrador) |
| `GET /api/auditoria/minhas` | Atividade do próprio usuário |
| `GET /api/auditoria` | Auditoria completa (administrador) |
| `GET /api/notificacoes/stream` | Movimentações em tempo real (SSE) |

## Testes

```bash
cd backend && ./mvnw test     # serviços e fluxo completo da API
cd frontend && npm test       # cálculos e campo de valor
```

## Docker

Sobe o PostgreSQL, a API em modo de produção e o Angular servido por nginx:

```bash
cp .env.example .env          # preencha DB_PASSWORD e JWT_SECRET
docker compose up --build
```

A aplicação fica em `http://localhost`. Nesse modo não há dados de exemplo: crie um cadastro pela tela de entrada. Para ter um administrador, preencha também `ADMIN_EMAIL` e `ADMIN_SENHA`.

## Publicar na Vercel

A Vercel serve apenas o Angular. A API Java precisa ficar em um serviço que rode Docker, como Render, Railway ou Fly.io.

**1. API:** publique a pasta `backend/` com o `Dockerfile` dela e escolha um perfil em `SPRING_PROFILES_ACTIVE`:

| Perfil | Para que serve | Como entrar |
| --- | --- | --- |
| `demo` | Portfólio. Clientes fictícios em memória, sem banco externo. Os dados voltam ao início quando a API reinicia. | Botão "Entrar como cliente" ou um cadastro novo |
| `prod` | Dados permanentes em PostgreSQL. Exige `DB_HOST`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD` e `JWT_SECRET`. | Cadastro novo |

Nos dois perfis, defina também:

- `CORS_ORIGENS` com o endereço do site, sem barra no final, como `https://meu-lastro.vercel.app`. Sem isso, o login responde 403.
- `ADMIN_EMAIL` e `ADMIN_SENHA`, se quiser um administrador.

Não publique o perfil `dev`: ele tem console do banco e um administrador com senha conhecida.

**2. Endereço da API:** em `frontend/vercel.json`, troque `https://SUA-API.exemplo.com` pelo endereço da API.

**3. Vercel:** importe o repositório e escolha `frontend` como Root Directory. O restante já está no `vercel.json`.

## Licença

[MIT](LICENSE)
