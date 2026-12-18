# Cardápio Digital

Aplicação de lanchonete com API REST em Django REST Framework e cliente web em React. Visitantes consultam o cardápio; clientes fazem e acompanham pedidos; administradores gerenciam categorias e produtos e avançam pedidos na cozinha.

## Requisitos

- Python 3.12 ou superior;
- Node.js e npm.

## Rodar localmente

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py loaddata .\fixtures\dados.json
python manage.py runserver
```

Execute o comando `python manage.py loaddata .\fixtures\dados.json` dentro da pasta `backend`, depois das migrações. Ele carrega os usuários, categorias, produtos e pedidos de demonstração.

#### Logins de teste

Use estas credenciais na tela de login e informe o e-mail no campo **E-mail**:

| Perfil                | Usuário             | Senha            |
| --------------------- | ------------------- | ---------------- |
| Administrador         | `admin@example.com` | `SenhaForte123!` |
| Usuário comum (Ana)   | `ana@example.com`   | `SenhaForte123!` |
| Usuário comum (Bruno) | `bruno@example.com` | `SenhaForte123!` |

O cadastro de clientes é feito pela tela de criar conta. O superusuário é o administrador. Cadastre categorias e produtos no admin do Django em `http://127.0.0.1:8000/admin/`.

No cadastro de um cliente, basta informar o e-mail: ele também é usado automaticamente como `username`. Já o comando padrão `python manage.py createsuperuser` pede `username` e `email` separadamente; para que o superusuário também entre usando o e-mail, informe o mesmo endereço nos dois campos.

- API: `http://127.0.0.1:8000/api/`
- Swagger: `http://127.0.0.1:8000/api/docs/`
- Testes: `python manage.py test`

### Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Por padrão, o app usa `http://127.0.0.1:8000/api`. Para usar outro endereço, crie `frontend/.env.local`:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

## Endpoints principais

Todos os endpoints da aplicação ficam abaixo de `/api/`.

| Endpoint                                            | Acesso                   | Uso                               |
| --------------------------------------------------- | ------------------------ | --------------------------------- |
| `/auth/cadastro/`, `/auth/login/`, `/auth/renovar/` | Público                  | Cadastro e autenticação JWT       |
| `/auth/eu/`, `/auth/alterar-senha/`                 | Logado                   | Perfil e senha                    |
| `/cardapio/`, `/categorias/`, `/produtos/`          | Leitura pública          | Catálogo                          |
| `/pedidos/`                                         | Logado                   | Criar e consultar pedidos         |
| `/pedidos/{id}/avancar/`, `/cancelar/`, `/avaliar/` | Conforme perfil e status | Ações de pedido                   |
| `/produtos/mais-pedidos/`                           | Administrador            | Produtos mais vendidos            |
| `/pedidos/total-vendido/?data=AAAA-MM-DD`           | Administrador            | Total de pedidos entregues no dia |

O contrato completo e interativo está no Swagger. A API valida permissões e regras de negócio, incluindo disponibilidade de produtos, preço congelado, limite de pedidos em aberto, cancelamento e avaliação.

## Configuração para deploy

### Endereços publicados

- API: `https://cardapio-digital.spaincentral.cloudapp.azure.com/api/`
- Documentação Swagger: `https://cardapio-digital.spaincentral.cloudapp.azure.com/api/docs/`
- Cliente web: [endereço público pendente.](https://cardapio-digital-pos.vercel.app/)

O backend lê `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` e `CSRF_TRUSTED_ORIGINS` do ambiente. Em produção, configure esses valores no servidor, por exemplo:

```env
DJANGO_SECRET_KEY=uma-chave-secreta-longa
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=api.seudominio.com
CORS_ALLOWED_ORIGINS=https://seudominio.com
CSRF_TRUSTED_ORIGINS=https://api.seudominio.com
```

Rode `python manage.py migrate`, `python manage.py collectstatic` e `gunicorn config.wsgi:application` atrás de um proxy HTTPS (como nginx). No cliente publicado, configure `VITE_API_URL` com a URL HTTPS da API. O arquivo `frontend/vercel.json` permite recarregar diretamente as rotas do React.
