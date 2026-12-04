# Projeto Final - POS 2026

Nesse projeto vocês deverão criar **o serviço e o cliente**: uma API REST com Django REST Framework e um cliente web com React (JS) que consome essa API.

## Instruções

- Criem um fork desse repositório (um por grupo). No momento da criação do fork mudem o nome do repositório para o nome do projeto de vocês.
- Grupos de no máximo 2 pessoas.
- Na pasta `docs/` estão as especificações de cada projeto. Sigam a destinada ao seu grupo.
- Todos os participantes devem ter commits no repositório, tanto no `backend/` quanto no `frontend/`.
- Substituam esse `README.md` com as informações do projeto e as instruções para rodar.
- O projeto terá **duas notas**: uma para o serviço e outra para o cliente.
- O serviço e o cliente devem estar publicados (veja [Deploy](#deploy)). Na data da entrega o projeto será demonstrado a partir dos endereços publicados e serão feitas perguntas referentes à implementação.
- *Data de entrega*: 18/12/2026

## Opções de projeto

- [Biblioteca Comunitária](docs/biblioteca.md): empréstimo de livros com controle de exemplares e prazos.
- [Cardápio Digital](docs/cardapio-digital.md): pedidos de uma lanchonete, com itens, total e acompanhamento do preparo.
- [Eventos Acadêmicos](docs/eventos-academicos.md): inscrição em palestras e minicursos com controle de vagas e presença.
- [Livro de Receitas](docs/livro-de-receitas.md): receitas enviadas pelos usuários, moderadas e avaliadas.
- [Cineclube](docs/cineclube.md): sessões de filmes com reserva de lugares.
- [Imobiliária](docs/imobiliaria.md): imóveis para aluguel com agendamento de visitas.
- [Adoção de Animais](docs/adocao-de-animais.md): animais de um abrigo e pedidos de adoção.
- [Fórum de Perguntas](docs/forum-de-perguntas.md): perguntas, respostas, votos e resposta aceita.
- [Vagas de Estágio](docs/vagas-de-estagio.md): vagas de empresas e candidaturas com currículo.
- [Campanhas de Doação](docs/campanhas-de-doacao.md): campanhas com meta, pontos de coleta e doações.
- [Carona Solidária](docs/carona-solidaria.md): caronas oferecidas por motoristas e reservas de vaga.
- [Chamados de TI](docs/chamados-de-ti.md): abertura e atendimento de chamados de suporte.
- [Cursos Livres](docs/cursos-livres.md): cursos com aulas, matrícula, progresso e certificado.

## Estrutura do repositório

```
backend/     # projeto Django (config/, api/, manage.py, requirements.txt)
frontend/    # projeto React (Vite)
README.md
```

## Requisitos do serviço (todos os projetos)

### Tecnologias

- Django + Django REST Framework;
- `djangorestframework-simplejwt` para autenticação JWT;
- `django-filter` para filtros;
- `django-cors-headers` para liberar o acesso do cliente;
- `drf-spectacular` para a documentação interativa (Swagger) em `/api/docs/`;
- `Pillow` para os campos de imagem.

Todos os endpoints ficam abaixo de `/api/`.

### Autenticação

Iguais em todos os projetos, para que o cliente reaproveite o que foi visto na aula de React:

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| POST | `/auth/cadastro/` | Público | `{nome, email, senha}`: cria um usuário comum, com `username` igual ao e-mail |
| POST | `/auth/login/` | Público | `{username, password}` (o e-mail vai em `username`): retorna `{access, refresh}` (`TokenObtainPairView`) |
| POST | `/auth/renovar/` | Público | `{refresh}`: retorna um novo `{access}` (`TokenRefreshView`) |
| GET | `/auth/eu/` | Logado | `{id, nome, email, is_staff}` |
| PATCH | `/auth/eu/` | Logado | altera o `nome` |
| POST | `/auth/alterar-senha/` | Logado | `{senha_atual, nova_senha}`: **204** se deu certo |

- O cadastro valida a senha com os validadores do Django (`validate_password`) e recusa e-mail repetido;
- O **administrador** é o usuário com `is_staff = True`, criado pelo `createsuperuser` ou pelo admin do Django. O cadastro nunca cria administradores.

### Permissões

- **Catálogo** (o que o administrador cadastra: livros, produtos, filmes...): leitura pública, escrita só do administrador. Crie uma classe de permissão `SomenteAdminEscreve` e reaproveite nos *ViewSets*;
- **Dados do usuário** (empréstimos, pedidos, reservas...): exige login. O usuário comum vê só os próprios (filtrando no `get_queryset`); o administrador vê todos;
- O dono de um registro é sempre o usuário logado (`perform_create` com `serializer.save(usuario=self.request.user)`), nunca um campo enviado pelo cliente;
- Quando a especificação diz que só o autor pode editar, use uma permissão de objeto (`has_object_permission`).

### Status e ações

- O campo `status` é somente leitura no *serializer*: não muda por `PUT` ou `PATCH`;
- Cada mudança de status é uma ação `POST` sem corpo (salvo quando a especificação pede), criada com `@action(detail=True, methods=['post'])`, ex.: `POST /emprestimos/3/devolver/`;
- Uma transição inválida (ex.: devolver um empréstimo cancelado) responde **400** com `{"detail": "mensagem"}`.

### Listas, filtros e imagens

- Paginação global com `PageNumberPagination` e `PAGE_SIZE = 10`: `{"count", "next", "previous", "results"}`;
- Filtros, busca e ordenação descritos em cada especificação, com `DjangoFilterBackend`, `SearchFilter` e `OrderingFilter`;
- Campos de imagem com `ImageField`, enviados por `multipart/form-data`. A API retorna a URL completa da imagem;
- Erros de validação no formato padrão do DRF: `{"campo": ["mensagem"]}`.

### Admin e dados de exemplo

- Todos os *models* registrados no admin do Django, com `__str__`;
- Os dados de exemplo pedidos na especificação, um administrador e pelo menos dois usuários comuns devem estar cadastrados **no serviço publicado**, com as imagens enviadas por lá (a pasta `media/` não vai para o git). Informe os logins e senhas de teste no `README.md`.

## Requisitos do cliente (todos os projetos)

### Tecnologias

- React com Vite, React Router e a Context API para a autenticação;
- Endereço da API em uma variável de ambiente (`VITE_API_URL`);
- Estilização livre (CSS, CSS Modules, Tailwind, biblioteca de componentes...), mas o app deve ter identidade visual própria e funcionar no celular.

### Autenticação no cliente

- Guarda `access` e `refresh` no `localStorage`;
- Envia `Authorization: Bearer <access>` em toda requisição logada, por uma função única de acesso à API (o *API wrapper*);
- Ao receber **401**, tenta `POST /auth/renovar/` uma vez e repete a requisição. Se falhar, apaga os tokens e volta para o login;
- Usa `is_staff` de `GET /auth/eu/` para escolher a navegação e os botões do administrador;
- Rotas do usuário e do administrador protegidas (redirecionam para o login ou para o início).

### Telas comuns

Todos os projetos têm estas telas, além das descritas na especificação:

| ID | Tela | Endpoints |
|----|------|-----------|
| E1 | Cadastro | `POST /auth/cadastro/` e, em seguida, `POST /auth/login/` |
| E2 | Login | `POST /auth/login/`; depois `GET /auth/eu/` |
| E3 | Meu perfil (nome, e-mail, sair) | `GET` e `PATCH /auth/eu/` |
| E4 | Alterar senha (com confirmação da nova senha no app) | `POST /auth/alterar-senha/` |

Em todas as telas com dados da API: indicador de carregamento, mensagem de erro com "Tentar de novo" se a requisição falhar e mensagem própria quando a lista estiver vazia.

### Tratamento de erros

| Resposta | O app faz |
|----------|-----------|
| **400** | Mostra as mensagens ao lado de cada campo; mensagens gerais vêm em `detail` ou `non_field_errors` |
| **401** | Renova o token; se falhar, volta para o login |
| **403** | "Você não tem permissão para esta ação" |
| **404** | "Não encontrado" e volta para a lista |

## Deploy

O serviço e o cliente devem estar publicados e funcionando juntos.

### Serviço

Na máquina virtual (Linux) da Azure de vocês:

- **Nome DNS**: configurem um rótulo DNS no IP público da máquina (ex.: `meu-projeto.brazilsouth.cloudapp.azure.com`) e liberem as portas 80 e 443 no grupo de segurança de rede;
- **Gunicorn** rodando o Django (`gunicorn config.wsgi`), mantido por um serviço do `systemd` para voltar sozinho após reinícios;
- **nginx** na frente do Gunicorn (proxy reverso), servindo também `/static/` e `/media/` direto das pastas (com `DEBUG=False` o Django não serve esses arquivos). As imagens ficam no disco da máquina e não se perdem entre deploys;
- **HTTPS** com Let's Encrypt (`certbot --nginx`). É obrigatório: o cliente na Vercel usa HTTPS, e o navegador bloqueia requisições para uma API só em HTTP (*mixed content*);
- Configurações de produção lidas de variáveis de ambiente (ex.: arquivo `.env` no servidor), nunca commitadas: `SECRET_KEY`, `DEBUG=False` e `ALLOWED_HOSTS` com o nome DNS;
- `CORS_ALLOWED_ORIGINS` com o endereço do cliente na Vercel (ex.: `https://meu-projeto.vercel.app`) e `CSRF_TRUSTED_ORIGINS` com o endereço da API (para o login no admin);
- `STATIC_ROOT` definido e `python manage.py collectstatic`, para o admin e o Swagger funcionarem;
- Banco de dados: SQLite no servidor é suficiente (PostgreSQL é opcional);
- Para atualizar: `git pull`, `pip install -r requirements.txt`, `migrate`, `collectstatic` e reiniciar o serviço do Gunicorn.

Trecho do nginx para os arquivos e o tamanho máximo dos uploads:

```nginx
client_max_body_size 5M;

location /static/ {
    alias /caminho/para/backend/staticfiles/;
}

location /media/ {
    alias /caminho/para/backend/media/;
}

location / {
    proxy_pass http://unix:/run/gunicorn.sock;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Com o nginx repassando o `X-Forwarded-Proto`, adicionem `SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')` no `settings.py` para as URLs das imagens saírem com `https://`.

### Cliente

- Publicado na [Vercel](https://vercel.com/), com **Root Directory** `frontend`;
- Variável `VITE_API_URL` definida em **Environment Variables**, apontando para o serviço publicado (ex.: `https://meu-projeto.brazilsouth.cloudapp.azure.com/api`);
- Um `frontend/vercel.json` que faz todas as rotas abrirem o `index.html`. Sem ele, recarregar uma página como `/livros/3` dá **404**, porque essas rotas só existem no React Router:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### No `README.md` do grupo

- Endereços do serviço, da documentação (`/api/docs/`) e do cliente;
- Logins e senhas de teste (administrador e usuários comuns);
- Instruções para rodar localmente (backend e frontend).

## Critérios comuns de avaliação

### Serviço

- [ ] Todos os *models*, endpoints, filtros e ações da especificação;
- [ ] Regras de negócio validadas na API (não só no cliente), com **400** e mensagem clara;
- [ ] Permissões: usuário comum não vê nem altera dados de outro usuário; catálogo só alterado pelo administrador;
- [ ] Autenticação JWT com cadastro, login, renovação, perfil e alteração de senha;
- [ ] Paginação, upload de imagens e documentação em `/api/docs/`;
- [ ] Serviço publicado, com `DEBUG=False`, admin e documentação funcionando e os dados de exemplo (com imagens);
- [ ] `README.md` com os endereços, os logins de teste e as instruções para rodar.

### Cliente

- [ ] Todas as telas da especificação e as telas comuns;
- [ ] Estados de carregamento, erro e vazio em todas as telas com dados;
- [ ] Renovação automática do token e rotas protegidas;
- [ ] Navegação e botões guiados por `is_staff` e pelo status de cada registro;
- [ ] Formulários com validação e mensagens de erro da API por campo;
- [ ] Interface estilizada e responsiva;
- [ ] Cliente publicado na Vercel, usando o serviço publicado, com recarregamento de páginas funcionando.
