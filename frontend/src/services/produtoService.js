import { api } from '../api/client.js'

function montarConsulta(filtros) {
  const query = new URLSearchParams()
  Object.entries(filtros).forEach(([campo, valor]) => {
    if (valor !== undefined) {
      query.set(campo, valor)
    }
  })

  return query.toString() ? `?${query}` : ''
}

function montarFormDataProduto(produto) {
  const form = new FormData()
  Object.entries(produto).forEach(([campo, valor]) => {
    if (valor !== undefined) {
      form.append(campo, valor instanceof File ? valor : String(valor))
    }
  })
  return form
}

export async function listarProdutos(filtros = {}) {
  return api(`/produtos/${montarConsulta(filtros)}`)
}

export async function obterProduto(id) {
  return api(`/produtos/${id}/`)
}

export async function criarProduto(produto) {
  return api('/produtos/', {
    method: 'POST',
    body: montarFormDataProduto(produto),
  })
}

export async function atualizarProduto(id, produto) {
  return api(`/produtos/${id}/`, {
    method: 'PATCH',
    body: montarFormDataProduto(produto),
  })
}

export async function excluirProduto(id) {
  return api(`/produtos/${id}/`, { method: 'DELETE' })
}

export async function listarProdutosMaisPedidos() {
  return api('/produtos/mais-pedidos/')
}
