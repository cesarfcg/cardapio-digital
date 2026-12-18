import { api } from '../api/client.js'

export async function cadastrarUsuario(user) {
  return api('/auth/cadastro/', {
    method: 'POST',
    body: user,
  })
}

export async function autenticarUsuario(credentials) {
  const tokens = await api('/auth/login/', {
    method: 'POST',
    body: {
      username: credentials.username,
      password: credentials.password,
    },
  })

  localStorage.setItem('access', tokens.access)
  localStorage.setItem('refresh', tokens.refresh)
  return tokens
}

export function encerrarSessao() {
  localStorage.removeItem('access')
  localStorage.removeItem('refresh')
}

export async function obterUsuario() {
  return api('/auth/eu/')
}

export async function atualizarPerfil(nome) {
  return api('/auth/eu/', {
    method: 'PATCH',
    body: { nome },
  })
}

export async function alterarSenha(senhaAtual, novaSenha) {
  return api('/auth/alterar-senha/', {
    method: 'POST',
    body: { senha_atual: senhaAtual, nova_senha: novaSenha },
  })
}
