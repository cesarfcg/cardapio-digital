# Projeto: Cardápio Digital

Os clientes de uma lanchonete montam o pedido pelo cardápio e acompanham o preparo. O **administrador** cadastra categorias e produtos e avança os pedidos na cozinha.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil        | Como é identificado | O que faz                                     |
| ------------- | ------------------- | --------------------------------------------- |
| Visitante     | sem login           | consulta o cardápio                           |
| Cliente       | usuário comum       | faz, cancela e avalia pedidos                 |
| Administrador | `is_staff`          | gerencia o cardápio; avança e cancela pedidos |

## 3. Modelos

### Categoria

| Campo   | Tipo       | Regras                                      |
| ------- | ---------- | ------------------------------------------- |
| `nome`  | texto (50) | obrigatório, único                          |
| `ordem` | inteiro    | posição no cardápio; lista ordenada por ele |

### Produto

| Campo        | Tipo           | Regras                                                                      |
| ------------ | -------------- | --------------------------------------------------------------------------- |
| `categoria`  | FK → Categoria | obrigatório                                                                 |
| `nome`       | texto (100)    | obrigatório                                                                 |
| `descricao`  | texto longo    | opcional                                                                    |
| `preco`      | decimal (8, 2) | maior que zero                                                              |
| `imagem`     | imagem         | opcional                                                                    |
| `disponivel` | booleano       | padrão `true`; produto indisponível aparece esmaecido e não pode ser pedido |

### Pedido

| Campo                | Tipo                        | Regras                                                                        |
| -------------------- | --------------------------- | ----------------------------------------------------------------------------- |
| `cliente`            | FK → User                   | o usuário logado (somente leitura)                                            |
| `status`             | escolha                     | `recebido`, `em_preparo`, `pronto`, `entregue`, `cancelado` (somente leitura) |
| `tipo`               | escolha                     | `retirada` ou `mesa`                                                          |
| `mesa`               | inteiro                     | obrigatório se `tipo = mesa`, entre 1 e 30                                    |
| `observacoes`        | texto longo                 | opcional                                                                      |
| `criado_em`          | data e hora                 | automático                                                                    |
| `itens`              | lista de ItemPedido         | aninhada no _serializer_, ao menos um item                                    |
| `total`              | calculado (somente leitura) | soma de `quantidade × preco_unitario` dos itens                               |
| `nota`, `comentario` | inteiro (1 a 5), texto      | preenchidos pela ação `avaliar`                                               |

### ItemPedido

| Campo            | Tipo         | Regras                                                    |
| ---------------- | ------------ | --------------------------------------------------------- |
| `pedido`         | FK → Pedido  | definido pela API                                         |
| `produto`        | FK → Produto | obrigatório, `disponivel = true`                          |
| `quantidade`     | inteiro      | 1 a 20                                                    |
| `preco_unitario` | decimal      | copiado do produto no momento do pedido (somente leitura) |

O pedido é criado em uma única requisição, com os itens aninhados: o _serializer_ do pedido sobrescreve `create` para criar os itens. Cada item retorna também `produto_nome`.

## 4. Regras de negócio

- **Itens:** o pedido precisa de pelo menos um item, e todos os produtos precisam estar disponíveis;
- **Preço congelado:** mudar o preço do produto não altera pedidos já feitos (`preco_unitario`);
- **Cancelamento:** o cliente só cancela em `recebido`; o administrador cancela em `recebido` ou `em_preparo`;
- **Pedidos abertos:** cada cliente tem no máximo 2 pedidos que ainda não foram `entregue` ou `cancelado`;
- **Avaliação:** só em `entregue`, uma única vez, pelo próprio cliente.

## 5. Endpoints

| Método              | Endpoint                            | Quem          | Descrição                                                                               |
| ------------------- | ----------------------------------- | ------------- | --------------------------------------------------------------------------------------- |
| GET                 | `/categorias/`                      | Público       | lista categorias por `ordem`                                                            |
| POST, PATCH, DELETE | `/categorias/`, `/categorias/{id}/` | Admin         | gerencia categorias                                                                     |
| GET                 | `/produtos/`                        | Público       | lista produtos                                                                          |
| GET                 | `/produtos/{id}/`                   | Público       | detalhe                                                                                 |
| POST, PATCH, DELETE | `/produtos/`, `/produtos/{id}/`     | Admin         | gerencia produtos (multipart para a imagem)                                             |
| GET                 | `/cardapio/`                        | Público       | categorias com os produtos de cada uma aninhados (sem paginação)                        |
| GET                 | `/pedidos/`                         | Logado        | cliente: os seus; admin: todos                                                          |
| POST                | `/pedidos/`                         | Cliente       | `{tipo, mesa, observacoes, itens: [{produto, quantidade}]}`: cria com status `recebido` |
| GET                 | `/pedidos/{id}/`                    | Dono ou admin | detalhe com itens e total                                                               |
| POST                | `/pedidos/{id}/avancar/`            | Admin         | `recebido` → `em_preparo` → `pronto` → `entregue` (um passo por chamada)                |
| POST                | `/pedidos/{id}/cancelar/`           | Dono ou admin | ver regra de cancelamento                                                               |
| POST                | `/pedidos/{id}/avaliar/`            | Dono          | `{nota, comentario}` em `entregue` sem nota                                             |
| GET                 | `/produtos/mais-pedidos/`           | Admin         | os 5 produtos com maior quantidade vendida em pedidos entregues, com a quantidade       |

### Filtros

| Endpoint     | Filtros                                       | Busca (`search`)        | Ordenação (`ordering`) |
| ------------ | --------------------------------------------- | ----------------------- | ---------------------- |
| `/produtos/` | `categoria`, `disponivel`, `preco_max`        | `nome`, `descricao`     | `nome`, `preco`        |
| `/pedidos/`  | `status`, `tipo`, `data` (dia do `criado_em`) | nome do cliente (admin) | `criado_em`            |

## 6. Ciclo de vida

```
recebido ──> em_preparo ──> pronto ──> entregue ──(cliente avalia)
   │             │
   └─────────────┴──> cancelado
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **C** (cliente) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Cardápio (V1), Entrar (E2), Criar conta (E1);
- **Cliente:** Cardápio (V1), Sacola (C1), Meus pedidos (C3), Perfil (E3);
- **Administrador:** Cozinha (A1), Pedidos (A2), Produtos (A4), Categorias (A6), Perfil (E3).

### Resumo

| ID  | Tela                              | Perfil        |
| --- | --------------------------------- | ------------- |
| V1  | Cardápio                          | Todos         |
| V2  | Detalhe do produto                | Todos         |
| C1  | Sacola                            | Cliente       |
| C2  | Pedido enviado                    | Cliente       |
| C3  | Meus pedidos                      | Cliente       |
| C4  | Acompanhar pedido                 | Cliente       |
| C5  | Avaliar                           | Cliente       |
| A1  | Cozinha                           | Administrador |
| A2  | Pedidos (administrador)           | Administrador |
| A3  | Detalhe do pedido (administrador) | Administrador |
| A4  | Produtos (administrador)          | Administrador |
| A5  | Novo / editar produto             | Administrador |
| A6  | Categorias                        | Administrador |

### V1. Cardápio

- **Objetivo:** Escolher o que pedir.
- **Mostra:** seções por categoria (com atalhos no topo), cada produto com imagem, nome, preço e botão "+"
- **Endpoints:** `GET /cardapio/`
- **Ações:** adicionar à sacola; clicar abre o detalhe; buscar pelo nome
- **Estados:** produto indisponível esmaecido e sem "+"; vazio: "Cardápio em atualização"

### V2. Detalhe do produto

- **Objetivo:** Ver o produto e escolher a quantidade.
- **Mostra:** imagem, nome, descrição, preço e seletor de quantidade
- **Endpoints:** `GET /produtos/{id}/`
- **Ações:** "Adicionar à sacola"; visitante vê "Entre para pedir"
- **Estados:** indisponível: botão desabilitado

### C1. Sacola

- **Objetivo:** Revisar e enviar o pedido.
- **Mostra:** itens com quantidade e subtotal, total, tipo (retirada ou mesa), número da mesa e observações. A sacola fica no estado do app (Context) e no `localStorage`, não na API
- **Endpoints:** `POST /pedidos/`
- **Ações:** alterar quantidade; remover item; "Enviar pedido"
- **Estados:** vazia: "Sua sacola está vazia" com link para o cardápio; **400**: produto indisponível ou limite de pedidos abertos

### C2. Pedido enviado

- **Objetivo:** Confirmar o envio.
- **Mostra:** número do pedido, itens, total e status `recebido`
- **Endpoints:** nenhum (usa a resposta do `POST`); limpa a sacola
- **Ações:** "Acompanhar pedido"; "Voltar ao cardápio"
- **Estados:** nenhum

### C3. Meus pedidos

- **Objetivo:** Ver os pedidos feitos.
- **Mostra:** lista com número, data, total e status (com cor por status)
- **Endpoints:** `GET /pedidos/?ordering=-criado_em`, paginado
- **Ações:** clicar abre o acompanhamento; carregar mais
- **Estados:** vazio: "Você ainda não fez pedidos"

### C4. Acompanhar pedido

- **Objetivo:** Saber em que etapa está o pedido.
- **Mostra:** linha do tempo `recebido` → `em_preparo` → `pronto` → `entregue`, itens e total
- **Endpoints:** `GET /pedidos/{id}/`, repetido a cada 15 segundos enquanto não estiver `entregue` ou `cancelado`; `POST /pedidos/{id}/cancelar/`
- **Ações:** "Cancelar" (em `recebido`); "Avaliar" (em `entregue` sem nota); "Pedir de novo" (coloca os mesmos itens na sacola)
- **Estados:** **400** ao cancelar: o preparo já começou

### C5. Avaliar

- **Objetivo:** Dar nota ao pedido.
- **Mostra:** estrelas de 1 a 5 e comentário
- **Endpoints:** `POST /pedidos/{id}/avaliar/`
- **Ações:** "Enviar"
- **Estados:** **400**: já avaliado

### A1. Cozinha

- **Objetivo:** Tocar os pedidos do dia.
- **Mostra:** três colunas (`recebido`, `em_preparo`, `pronto`), cada cartão com número, mesa ou retirada, itens, observações e há quanto tempo foi feito
- **Endpoints:** `GET /pedidos/?status=...&data=<hoje>`, atualizado a cada 15 segundos; `POST /pedidos/{id}/avancar/` e `/cancelar/`
- **Ações:** "Avançar" em cada cartão; "Cancelar"
- **Estados:** coluna vazia: "Nada aqui"

### A2. Pedidos (administrador)

- **Objetivo:** Consultar o histórico.
- **Mostra:** tabela com número, cliente, data, total e status; filtros por status e dia; total vendido no dia filtrado
- **Endpoints:** `GET /pedidos/` com `status`, `data`, `search`
- **Ações:** filtrar; clicar abre o detalhe
- **Estados:** vazio: "Nenhum pedido neste filtro"

### A3. Detalhe do pedido (administrador)

- **Objetivo:** Ver tudo sobre um pedido.
- **Mostra:** itens, total, cliente, tipo, mesa, observações, status e avaliação
- **Endpoints:** `GET /pedidos/{id}/`; `POST` em `/avancar/` e `/cancelar/`
- **Ações:** botões conforme o status
- **Estados:** **400**: transição inválida

### A4. Produtos (administrador)

- **Objetivo:** Gerenciar o cardápio.
- **Mostra:** lista com imagem, nome, categoria, preço e chave de disponível; bloco com os mais pedidos
- **Endpoints:** `GET /produtos/`; `PATCH /produtos/{id}/` com `disponivel`; `GET /produtos/mais-pedidos/`
- **Ações:** ligar e desligar a disponibilidade direto na lista; "Novo produto"; clicar abre o formulário
- **Estados:** vazio: "Cadastre o primeiro produto"

### A5. Novo / editar produto

- **Objetivo:** Cadastrar ou alterar um produto.
- **Mostra:** formulário com categoria, nome, descrição, preço, imagem e disponível
- **Endpoints:** `POST /produtos/` ou `PATCH /produtos/{id}/` (multipart); `DELETE /produtos/{id}/`
- **Ações:** "Salvar"; "Excluir" (pede confirmação)
- **Estados:** **400** por campo; ao excluir produto já pedido, **400** (use `on_delete=PROTECT` no item)

### A6. Categorias

- **Objetivo:** Organizar o cardápio.
- **Mostra:** lista de categorias na ordem do cardápio
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/categorias/`
- **Ações:** criar, renomear, mudar a ordem (subir/descer) e excluir
- **Estados:** **400** ao excluir categoria com produtos

## 8. Dados de exemplo

- 4 categorias (Lanches, Porções, Bebidas, Sobremesas) e 16 produtos com imagens, 2 indisponíveis;
- Pedidos em todos os status, com mais de um item, alguns avaliados.

Para carregar os dados em um banco vazio, após as migrações, execute na pasta `backend`:

```bash
python manage.py loaddata fixtures/dados.json
```

As imagens referenciadas pelo fixture já estão em `backend/media/produtos/`

## 9. Critérios de aceitação

### Serviço

- [ ] _Models_, endpoints e filtros desta especificação;
- [ ] Criação do pedido com itens aninhados em uma única requisição, com preço congelado e `total` calculado;
- [ ] `/cardapio/` com produtos aninhados e `/produtos/mais-pedidos/` com agregação;
- [ ] Ações `avancar`, `cancelar` e `avaliar` com as regras de cada perfil;
- [ ] Cliente só vê os próprios pedidos.

### Cliente

- [ ] Cardápio por categoria acessível sem login;
- [ ] Sacola com Context e `localStorage`, envio do pedido e tratamento de erros;
- [ ] Acompanhamento com atualização periódica, cancelamento, avaliação e "pedir de novo";
- [ ] Tela da cozinha com as três colunas e avanço dos pedidos;
- [ ] Gerenciamento de produtos (com imagem e disponibilidade) e categorias;
- [ ] Todas as telas do resumo e as telas comuns.
