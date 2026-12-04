# Projeto: Imobiliária

Os interessados procuram imóveis para alugar, salvam os favoritos e agendam visitas. O **administrador** (o corretor) cadastra os imóveis e as fotos e confirma as visitas.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | procura imóveis |
| Interessado | usuário comum | favorita imóveis; agenda, cancela e avalia visitas |
| Administrador | `is_staff` | gerencia bairros, imóveis e fotos; confirma, conclui e cancela visitas |

## 3. Modelos

### Bairro

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (100) | obrigatório, único |

### Imovel

| Campo | Tipo | Regras |
|-------|------|--------|
| `titulo` | texto (150) | obrigatório (ex.: "Apartamento 2 quartos perto do IFRN") |
| `tipo` | escolha | `casa`, `apartamento`, `kitnet`, `sala_comercial` |
| `bairro` | FK → Bairro | obrigatório |
| `endereco` | texto (200) | obrigatório; só aparece para visitas confirmadas e para o admin |
| `quartos` | inteiro | zero ou mais |
| `banheiros` | inteiro | mínimo 1 |
| `vagas_garagem` | inteiro | zero ou mais |
| `area` | inteiro | m², mínimo 1 |
| `aluguel` | decimal (8, 2) | maior que zero |
| `condominio` | decimal (8, 2) | zero ou mais |
| `mobiliado`, `aceita_pets` | booleanos | padrão `false` |
| `descricao` | texto longo | obrigatório |
| `disponivel` | booleano | padrão `true`; indisponível não aparece para o público nem recebe visitas |
| `valor_total` | calculado (somente leitura) | `aluguel + condominio` |
| `foto_capa` | calculado (somente leitura) | URL da primeira foto, ou `null` |

### Foto

| Campo | Tipo | Regras |
|-------|------|--------|
| `imovel` | FK → Imovel | definido pela URL |
| `imagem` | imagem | obrigatória |
| `ordem` | inteiro | padrão 0; a menor é a capa |

### Visita

| Campo | Tipo | Regras |
|-------|------|--------|
| `interessado` | FK → User | o usuário logado (somente leitura) |
| `imovel` | FK → Imovel | obrigatório |
| `data_hora` | data e hora | obrigatório |
| `telefone` | texto (20) | obrigatório |
| `mensagem` | texto longo | opcional |
| `status` | escolha | `solicitada`, `confirmada`, `realizada`, `cancelada` (somente leitura) |
| `nota`, `comentario` | inteiro (1 a 5), texto | avaliação do atendimento, pela ação `avaliar` |

### Favorito

Ligação única entre `usuario` e `imovel`.

## 4. Regras de negócio

- **Horário de visita:** de segunda a sábado, das 8h às 18h, em horas cheias, a partir do dia seguinte;
- **Agenda do corretor:** não pode haver duas visitas `solicitada` ou `confirmada` (de qualquer imóvel) no mesmo horário;
- **Uma por imóvel:** o interessado tem no máximo uma visita ativa por imóvel;
- **Endereço:** o campo `endereco` só vem preenchido para o admin e para quem tem visita `confirmada` no imóvel; para os demais vem `null`;
- **Indisponível:** marcar um imóvel como indisponível cancela as visitas `solicitada` dele;
- **Avaliação:** só em `realizada`, uma única vez.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/bairros/` | Público | lista bairros com a quantidade de imóveis disponíveis |
| POST, PATCH, DELETE | `/bairros/`, `/bairros/{id}/` | Admin | gerencia bairros |
| GET | `/imoveis/` | Público | lista imóveis disponíveis (admin vê todos) |
| GET | `/imoveis/{id}/` | Público | detalhe com as fotos aninhadas |
| POST, PATCH, DELETE | `/imoveis/`, `/imoveis/{id}/` | Admin | gerencia imóveis |
| POST | `/imoveis/{id}/fotos/` | Admin | envia uma foto (multipart) |
| PATCH, DELETE | `/fotos/{id}/` | Admin | muda a ordem ou remove uma foto |
| POST, DELETE | `/imoveis/{id}/favoritar/` | Logado | adiciona ou remove dos favoritos (**204**) |
| GET | `/imoveis/favoritos/` | Logado | imóveis favoritados |
| GET | `/visitas/` | Logado | interessado: as suas; admin: todas |
| POST | `/visitas/` | Interessado | `{imovel, data_hora, telefone, mensagem}`: cria `solicitada` |
| GET | `/visitas/{id}/` | Dono ou admin | detalhe |
| POST | `/visitas/{id}/confirmar/` | Admin | `solicitada` → `confirmada` |
| POST | `/visitas/{id}/concluir/` | Admin | `confirmada` → `realizada` (só depois da `data_hora`) |
| POST | `/visitas/{id}/cancelar/` | Dono ou admin | `solicitada` ou `confirmada` → `cancelada` |
| POST | `/visitas/{id}/avaliar/` | Dono | `{nota, comentario}` em `realizada` sem nota |
| GET | `/visitas/horarios-ocupados/?data=<dia>` | Logado | lista dos horários já ocupados no dia |

### Filtros

Use um `FilterSet` próprio para os filtros de faixa:

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/imoveis/` | `tipo`, `bairro`, `aluguel_min`, `aluguel_max`, `quartos_min`, `mobiliado`, `aceita_pets`, `disponivel` (admin) | `titulo`, `descricao` | `aluguel`, `area`, `id` |
| `/visitas/` | `status`, `imovel`, `data` | nome do interessado (admin) | `data_hora` |

## 6. Ciclo de vida

```
solicitada ──(admin confirma)──> confirmada ──(admin conclui)──> realizada ──(interessado avalia)
    │                               │
    └───────────────────────────────┴──> cancelada (interessado ou admin)
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **I** (interessado) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Imóveis (V1), Entrar (E2), Criar conta (E1);
- **Interessado:** Imóveis (V1), Favoritos (I2), Minhas visitas (I3), Perfil (E3);
- **Administrador:** Agenda (A1), Imóveis (A3), Bairros (A5), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Imóveis | Todos |
| V2 | Detalhe do imóvel | Todos |
| I1 | Agendar visita | Interessado |
| I2 | Favoritos | Interessado |
| I3 | Minhas visitas | Interessado |
| I4 | Detalhe da visita | Interessado |
| A1 | Agenda de visitas | Administrador |
| A2 | Detalhe da visita (administrador) | Administrador |
| A3 | Imóveis (administrador) | Administrador |
| A4 | Novo / editar imóvel | Administrador |
| A5 | Bairros | Administrador |

### V1. Imóveis

- **Objetivo:** Encontrar um imóvel.
- **Mostra:** painel de filtros (tipo, bairro, faixa de aluguel, quartos mínimos, mobiliado, aceita pets) e cartões com foto de capa, título, bairro, quartos, área e valor total
- **Endpoints:** `GET /imoveis/` com os filtros, `ordering` e `page`; `GET /bairros/`
- **Ações:** filtrar (os filtros ficam na URL da página, com `useSearchParams`, para poder compartilhar a busca); ordenar por preço ou área; favoritar; carregar mais
- **Estados:** vazio: "Nenhum imóvel com esses filtros" com "Limpar filtros"

### V2. Detalhe do imóvel

- **Objetivo:** Conhecer o imóvel.
- **Mostra:** galeria de fotos, título, tipo, bairro, características, aluguel, condomínio, total e descrição; endereço só para quem tem visita confirmada
- **Endpoints:** `GET /imoveis/{id}/`; `POST` e `DELETE /imoveis/{id}/favoritar/`
- **Ações:** favoritar; "Agendar visita" (visitante vê "Entre para agendar")
- **Estados:** **404**: imóvel não está mais disponível

### I1. Agendar visita

- **Objetivo:** Marcar a visita.
- **Mostra:** seletor de dia (próximos 14 dias, sem domingos) e horários de 8h às 17h, com os ocupados desabilitados; telefone e mensagem
- **Endpoints:** `GET /visitas/horarios-ocupados/?data=<dia>`; `POST /visitas/`
- **Ações:** escolher dia e hora; "Solicitar visita"
- **Estados:** **400**: horário ocupado, fora do expediente ou visita repetida

### I2. Favoritos

- **Objetivo:** Comparar os imóveis salvos.
- **Mostra:** cartões iguais aos de V1
- **Endpoints:** `GET /imoveis/favoritos/`; `DELETE /imoveis/{id}/favoritar/`
- **Ações:** desfavoritar; clicar abre o detalhe
- **Estados:** vazio: "Nenhum imóvel favoritado"

### I3. Minhas visitas

- **Objetivo:** Acompanhar as visitas.
- **Mostra:** lista com foto, imóvel, dia, hora e status
- **Endpoints:** `GET /visitas/?ordering=-data_hora`, paginado
- **Ações:** clicar abre o detalhe
- **Estados:** vazio: "Nenhuma visita agendada"

### I4. Detalhe da visita

- **Objetivo:** Ver a visita e o endereço.
- **Mostra:** imóvel, dia, hora, status, endereço (se confirmada) e avaliação
- **Endpoints:** `GET /visitas/{id}/`; `POST /visitas/{id}/cancelar/`; `POST /visitas/{id}/avaliar/`
- **Ações:** "Cancelar" (em `solicitada` ou `confirmada`); "Avaliar atendimento" (em `realizada` sem nota)
- **Estados:** **400**: transição inválida ou já avaliada

### A1. Agenda de visitas

- **Objetivo:** Organizar a semana do corretor.
- **Mostra:** visitas da semana agrupadas por dia, com horário, imóvel, interessado, telefone e status; pendentes (`solicitada`) em destaque
- **Endpoints:** `GET /visitas/` com `data`, `status` e `ordering=data_hora`
- **Ações:** "Confirmar", "Concluir" e "Cancelar" direto na lista; navegar entre semanas
- **Estados:** vazio: "Nenhuma visita nesta semana"

### A2. Detalhe da visita (administrador)

- **Objetivo:** Ver e mudar o status.
- **Mostra:** tudo de I4, mais nome, e-mail, telefone e mensagem do interessado
- **Endpoints:** `GET /visitas/{id}/`; `POST` em `/confirmar/`, `/concluir/` e `/cancelar/`
- **Ações:** botões conforme o status
- **Estados:** **400**: transição inválida (ex.: concluir antes do horário)

### A3. Imóveis (administrador)

- **Objetivo:** Gerenciar os imóveis.
- **Mostra:** tabela com capa, título, bairro, aluguel e chave de disponível, incluindo indisponíveis
- **Endpoints:** `GET /imoveis/`; `PATCH /imoveis/{id}/` com `disponivel`
- **Ações:** "Novo imóvel"; ligar e desligar disponível (avisando que visitas solicitadas serão canceladas); clicar abre o formulário
- **Estados:** vazio: "Cadastre o primeiro imóvel"

### A4. Novo / editar imóvel

- **Objetivo:** Cadastrar ou alterar um imóvel e suas fotos.
- **Mostra:** formulário com todos os campos; seção de fotos com miniaturas
- **Endpoints:** `POST /imoveis/` ou `PATCH /imoveis/{id}/`; `POST /imoveis/{id}/fotos/`; `PATCH` e `DELETE /fotos/{id}/`
- **Ações:** "Salvar"; enviar várias fotos; mudar a ordem (definir capa); remover foto
- **Estados:** **400** por campo; as fotos só podem ser enviadas depois de salvar o imóvel

### A5. Bairros

- **Objetivo:** Manter a lista de bairros.
- **Mostra:** lista com nome e quantidade de imóveis
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/bairros/`
- **Ações:** criar, renomear, excluir
- **Estados:** **400** ao excluir bairro com imóveis

## 8. Dados de exemplo

- 5 bairros e 15 imóveis de todos os tipos, com 2 a 4 fotos cada, 2 indisponíveis;
- Visitas em todos os status, algumas avaliadas, e favoritos para os usuários de exemplo.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação, com `FilterSet` para as faixas;
- [ ] Fotos aninhadas no imóvel, com upload em endpoint próprio e `foto_capa` calculada;
- [ ] Regras de horário, agenda do corretor e visita repetida;
- [ ] Endereço escondido conforme o usuário (`to_representation` ou `SerializerMethodField`);
- [ ] Interessado só vê as próprias visitas.

### Cliente

- [ ] Busca com todos os filtros guardados na URL, acessível sem login;
- [ ] Galeria de fotos e favoritos;
- [ ] Agendamento com os horários ocupados desabilitados;
- [ ] Administrador: agenda semanal, imóveis com várias fotos e bairros;
- [ ] Todas as telas do resumo e as telas comuns.
