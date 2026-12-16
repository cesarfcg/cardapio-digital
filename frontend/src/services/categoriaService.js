import { api } from '../api/client.js'

export async function obterCardapio() {
  return api('/cardapio/')
}

export async function listarCategorias(page) {
  const query = page ? `?page=${page}` : ''
  return api(`/categorias/${query}`)
}

export async function criarCategoria(categoria) {
  return api('/categorias/', {
    method: 'POST',
    body: categoria,
  })
}

export async function atualizarCategoria(id, categoria) {
  return api(`/categorias/${id}/`, {
    method: 'PATCH',
    body: categoria,
  })
}

export async function excluirCategoria(id) {
  return api(`/categorias/${id}/`, { method: 'DELETE' })
}
