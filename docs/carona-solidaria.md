# Projeto: Carona Solidária

Estudantes e servidores do campus oferecem e pedem caronas. Qualquer usuário pode ser **motorista** (oferece caronas) e **passageiro** (reserva vagas). O motorista aceita ou recusa os pedidos e, depois da viagem, motorista e passageiros se avaliam. O **administrador** gerencia os pontos de encontro e modera usuários com problemas.

## 1. Objetivo

Construir a API REST (Django REST Framework) e o app web (React) descritos neste documento. Os requisitos comuns a todos os projetos (autenticação, permissões, paginação, telas E1 a E4, erros) estão no `README.md`.

## 2. Perfis de usuário

| Perfil | Como é identificado | O que faz |
|--------|---------------------|-----------|
| Visitante | sem login | vê as caronas disponíveis (sem dados do motorista) |
| Usuário | usuário comum | como motorista: oferece caronas, aceita e recusa pedidos; como passageiro: pede vagas; ambos avaliam |
| Administrador | `is_staff` | gerencia pontos de encontro; bloqueia usuários |

Aqui o dono dos dados não é o administrador: cada carona pertence ao seu motorista, e só ele decide sobre os pedidos. As permissões de objeto são a parte central do projeto.

## 3. Modelos

### Ponto

| Campo | Tipo | Regras |
|-------|------|--------|
| `nome` | texto (100) | obrigatório, único (ex.: "IFRN SPP", "Centro de Parnamirim", "Natal, Midway") |
| `cidade` | texto (100) | obrigatório |

### Veiculo

| Campo | Tipo | Regras |
|-------|------|--------|
| `motorista` | FK → User | o usuário logado (somente leitura) |
| `modelo` | texto (50) | obrigatório (ex.: "Gol prata") |
| `placa` | texto (8) | obrigatório, formato antigo ou Mercosul |
| `lugares` | inteiro | 1 a 6 (sem contar o motorista) |
| `foto` | imagem | opcional |

### Carona

| Campo | Tipo | Regras |
|-------|------|--------|
| `motorista` | FK → User | o usuário logado (somente leitura) |
| `veiculo` | FK → Veiculo | obrigatório, do próprio motorista |
| `origem`, `destino` | FK → Ponto | obrigatórios e diferentes |
| `saida` | data e hora | no futuro, até 30 dias à frente |
| `vagas` | inteiro | mínimo 1, no máximo `lugares` do veículo |
| `contribuicao` | decimal (6, 2) | valor sugerido para dividir o combustível, zero ou mais |
| `observacoes` | texto (300) | opcional (ex.: "saio pontualmente, sem bagagem grande") |
| `status` | escolha | `aberta`, `realizada`, `cancelada` (somente leitura) |
| `vagas_restantes` | calculado (somente leitura) | `vagas` menos as reservas `aceita` |

### Reserva

| Campo | Tipo | Regras |
|-------|------|--------|
| `passageiro` | FK → User | o usuário logado (somente leitura) |
| `carona` | FK → Carona | obrigatório |
| `mensagem` | texto (200) | opcional |
| `status` | escolha | `pendente`, `aceita`, `recusada`, `cancelada` (somente leitura) |
| `criada_em` | data e hora | automático |

### Avaliacao

| Campo | Tipo | Regras |
|-------|------|--------|
| `carona` | FK → Carona | `realizada` |
| `autor` | FK → User | o usuário logado |
| `avaliado` | FK → User | o motorista (se o autor for passageiro) ou um passageiro aceito (se o autor for o motorista) |
| `nota` | inteiro | 1 a 5 |
| `comentario` | texto (300) | opcional |

Única por `carona`, `autor` e `avaliado`.

## 4. Regras de negócio

- **Própria carona:** o motorista não reserva vaga na própria carona;
- **Vagas:** o motorista só aceita reservas enquanto `vagas_restantes > 0`; quando acabam, as reservas `pendente` viram `recusada`;
- **Uma por carona:** uma reserva ativa (`pendente` ou `aceita`) por passageiro e carona;
- **Conflito:** o usuário não pode ter duas caronas (como motorista ou passageiro aceito) com `saida` a menos de 1 hora uma da outra;
- **Cancelamento:** o passageiro cancela a própria reserva até a `saida`; o motorista cancela a carona até a `saida`, e todas as reservas ativas viram `cancelada`;
- **Realizada:** só o motorista marca a carona como `realizada`, e só depois da `saida`;
- **Avaliação:** só em caronas `realizada`, entre motorista e passageiros aceitos;
- **Dados de contato:** o telefone e o nome completo do motorista só aparecem para passageiros com reserva `aceita`;
- **Bloqueio:** usuário bloqueado pelo admin (`is_active = False`) não consegue mais fazer login.

## 5. Endpoints

| Método | Endpoint | Quem | Descrição |
|--------|----------|------|-----------|
| GET | `/pontos/` | Público | lista pontos |
| POST, PATCH, DELETE | `/pontos/`, `/pontos/{id}/` | Admin | gerencia pontos |
| GET, POST | `/veiculos/` | Logado | os veículos do usuário logado; cadastra (multipart) |
| PATCH, DELETE | `/veiculos/{id}/` | Dono | altera ou remove (só sem caronas abertas) |
| GET | `/caronas/` | Público | caronas `aberta` com `saida` futura |
| GET | `/caronas/{id}/` | Público | detalhe com veículo, pontos e nota média do motorista |
| POST | `/caronas/` | Logado | oferece uma carona |
| PATCH | `/caronas/{id}/` | Motorista | altera `observacoes`, `contribuicao` e `vagas` (nunca abaixo das aceitas) |
| POST | `/caronas/{id}/cancelar/` | Motorista | `aberta` → `cancelada` |
| POST | `/caronas/{id}/realizar/` | Motorista | `aberta` → `realizada` |
| GET | `/caronas/minhas/` | Logado | caronas em que o usuário é motorista |
| GET | `/caronas/{id}/reservas/` | Motorista | reservas da carona com nome e nota média dos passageiros |
| GET | `/reservas/` | Logado | reservas do usuário como passageiro |
| POST | `/reservas/` | Logado | `{carona, mensagem}`: cria `pendente` |
| POST | `/reservas/{id}/aceitar/` | Motorista da carona | `pendente` → `aceita` |
| POST | `/reservas/{id}/recusar/` | Motorista da carona | `pendente` → `recusada` |
| POST | `/reservas/{id}/cancelar/` | Passageiro | `pendente` ou `aceita` → `cancelada` |
| POST | `/avaliacoes/` | Logado | `{carona, avaliado, nota, comentario}` |
| GET | `/usuarios/{id}/` | Logado | perfil público: primeiro nome, nota média, caronas oferecidas e realizadas, últimas avaliações recebidas |
| GET | `/usuarios/` | Admin | lista de usuários com caronas, nota média e situação |
| POST | `/usuarios/{id}/bloquear/` e `/desbloquear/` | Admin | muda `is_active` |

O cadastro (`/auth/cadastro/`) deste projeto recebe também `telefone`, guardado em um modelo `Perfil` (OneToOne com User) e retornado em `/auth/eu/`.

### Filtros

| Endpoint | Filtros | Busca (`search`) | Ordenação (`ordering`) |
|----------|---------|------------------|------------------------|
| `/caronas/` | `origem`, `destino`, `data`, `hora_min`, `hora_max`, `com_vagas=true` | `observacoes` | `saida`, `contribuicao` |
| `/reservas/` | `status` | nenhum | `carona__saida` |
| `/usuarios/` | `is_active` | nome, e-mail | `nota_media` |

## 6. Ciclos de vida

```
Carona:   aberta ──(motorista, depois da saída)──> realizada ──(avaliações)
            │
            └──(motorista, antes da saída)──> cancelada (cancela as reservas ativas)

Reserva:  pendente ──(motorista aceita)──> aceita
             │   └──(motorista recusa ou vagas acabam)──> recusada
             └──────────┴──(passageiro cancela)──> cancelada
```

## 7. Telas

Telas identificadas por perfil: **V** (visitante e todos), **U** (usuário) e **A** (administrador). As telas E1 a E4 estão no `README.md`.

### Navegação

- **Visitante:** Buscar carona (V1), Entrar (E2), Criar conta (E1);
- **Usuário:** Buscar carona (V1), Oferecer (U2), Minhas viagens (U4), Meus veículos (U1), Perfil (E3);
- **Administrador:** Usuários (A1), Pontos (A2), Perfil (E3).

### Resumo

| ID | Tela | Perfil |
|----|------|--------|
| V1 | Buscar carona | Todos |
| V2 | Detalhe da carona | Todos |
| U1 | Meus veículos | Usuário |
| U2 | Oferecer carona | Usuário |
| U3 | Gerenciar carona (motorista) | Usuário |
| U4 | Minhas viagens | Usuário |
| U5 | Avaliar viagem | Usuário |
| U6 | Perfil público | Usuário |
| A1 | Usuários | Administrador |
| A2 | Pontos de encontro | Administrador |

### V1. Buscar carona

- **Objetivo:** Encontrar uma carona.
- **Mostra:** busca por origem, destino, dia e faixa de horário; cartões com origem → destino, saída, vagas restantes, contribuição, primeiro nome e nota do motorista
- **Endpoints:** `GET /caronas/` com os filtros, `ordering` e `page`; `GET /pontos/`
- **Ações:** buscar; inverter origem e destino; clicar abre o detalhe
- **Estados:** vazio: "Nenhuma carona para esse trajeto" com sugestão de oferecer uma

### V2. Detalhe da carona

- **Objetivo:** Decidir e pedir a vaga.
- **Mostra:** trajeto, saída, veículo (modelo e foto; placa e telefone só para reserva aceita), vagas restantes, contribuição, observações e motorista (link para o perfil público)
- **Endpoints:** `GET /caronas/{id}/`; `POST /reservas/`; `POST /reservas/{id}/cancelar/`
- **Ações:** "Pedir vaga" (com mensagem opcional) ou "Cancelar minha reserva"; para o próprio motorista, "Gerenciar" (abre U3); visitante vê "Entre para pedir"
- **Estados:** sem vagas: "Carona lotada"; **400**: reserva repetida, conflito de horário ou própria carona

### U1. Meus veículos

- **Objetivo:** Cadastrar os carros usados nas caronas.
- **Mostra:** lista com foto, modelo, placa e lugares; formulário de novo veículo
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/veiculos/`
- **Ações:** adicionar, editar e remover
- **Estados:** vazio: "Cadastre um veículo para oferecer caronas"; **400** ao remover veículo com carona aberta

### U2. Oferecer carona

- **Objetivo:** Publicar uma carona.
- **Mostra:** formulário com veículo, origem, destino, data e hora da saída, vagas (limitadas aos lugares do veículo), contribuição e observações
- **Endpoints:** `GET /veiculos/`; `GET /pontos/`; `POST /caronas/`
- **Ações:** "Publicar" (vai para U3)
- **Estados:** sem veículo: leva para U1; **400** por campo (ex.: origem igual ao destino, conflito de horário)

### U3. Gerenciar carona (motorista)

- **Objetivo:** Decidir sobre os pedidos e encerrar a viagem.
- **Mostra:** dados da carona, vagas restantes; pedidos pendentes (nome, nota média, mensagem) e passageiros aceitos (com telefone)
- **Endpoints:** `GET /caronas/{id}/`; `GET /caronas/{id}/reservas/`; `POST` em `/reservas/{id}/aceitar/` e `/recusar/`; `POST` em `/caronas/{id}/cancelar/` e `/realizar/`; `PATCH /caronas/{id}/`
- **Ações:** "Aceitar" e "Recusar" em cada pedido; editar observações e vagas; "Cancelar carona" (pede confirmação); "Marcar como realizada" (depois da saída); "Avaliar passageiros" (em `realizada`)
- **Estados:** sem pedidos: "Nenhum pedido ainda"; **400**: vagas esgotadas ou transição inválida

### U4. Minhas viagens

- **Objetivo:** Ver tudo o que o usuário tem marcado.
- **Mostra:** abas "Como passageiro" e "Como motorista", cada uma com "Próximas" e "Anteriores"; itens com trajeto, saída e status
- **Endpoints:** `GET /reservas/`; `GET /caronas/minhas/`
- **Ações:** clicar abre o detalhe (passageiro) ou o gerenciamento (motorista); "Avaliar" em viagens realizadas ainda não avaliadas
- **Estados:** vazio por aba

### U5. Avaliar viagem

- **Objetivo:** Avaliar quem viajou junto.
- **Mostra:** para o passageiro, o motorista; para o motorista, cada passageiro aceito; estrelas e comentário para cada um
- **Endpoints:** `POST /avaliacoes/` (uma chamada por avaliado)
- **Ações:** "Enviar"
- **Estados:** **400**: já avaliado ou carona não realizada

### U6. Perfil público

- **Objetivo:** Saber com quem vai viajar.
- **Mostra:** primeiro nome, nota média, caronas oferecidas e realizadas, últimas avaliações recebidas
- **Endpoints:** `GET /usuarios/{id}/`
- **Ações:** nenhuma
- **Estados:** sem avaliações: "Ainda sem avaliações"

### A1. Usuários

- **Objetivo:** Moderar a comunidade.
- **Mostra:** tabela com nome, e-mail, caronas oferecidas, nota média e situação; usuários com nota média abaixo de 3 em destaque
- **Endpoints:** `GET /usuarios/` com `is_active`, `search` e `ordering`; `POST /usuarios/{id}/bloquear/` e `/desbloquear/`
- **Ações:** bloquear e desbloquear (pede confirmação)
- **Estados:** vazio: "Nenhum usuário encontrado"

### A2. Pontos de encontro

- **Objetivo:** Manter os pontos.
- **Mostra:** lista com nome e cidade
- **Endpoints:** `GET`, `POST`, `PATCH` e `DELETE` em `/pontos/`
- **Ações:** criar, editar, excluir
- **Estados:** **400** ao excluir ponto usado em caronas

## 8. Dados de exemplo

- 6 pontos em 3 cidades, 5 usuários com veículos e telefones;
- Caronas futuras (uma lotada), realizadas com avaliações nos dois sentidos e canceladas; reservas em todos os status.

## 9. Critérios de aceitação

### Serviço

- [ ] *Models*, endpoints e filtros desta especificação;
- [ ] Permissões de objeto: só o motorista gerencia a carona e decide as reservas; só o passageiro cancela a própria reserva;
- [ ] Regras de vagas, conflito de horário e cancelamento em cascata;
- [ ] Dados de contato escondidos para quem não tem reserva aceita;
- [ ] Avaliações nos dois sentidos, perfil público com nota média e bloqueio de usuários.

### Cliente

- [ ] Busca de caronas com filtros, acessível sem login;
- [ ] Veículos, oferta de carona e gerenciamento dos pedidos pelo motorista;
- [ ] Minhas viagens com as duas visões (passageiro e motorista);
- [ ] Avaliações e perfil público;
- [ ] Administrador: usuários e pontos;
- [ ] Todas as telas do resumo e as telas comuns.
