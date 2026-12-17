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

export async function listarPedidos(filtros = {}) {
  return api(`/pedidos/${montarConsulta(filtros)}`)
}

export async function obterPaginaPedidos(endereco) {
  return api(endereco)
}

export async function obterPedido(id) {
  return api(`/pedidos/${id}/`)
}

export async function criarPedido(pedido) {
  return api('/pedidos/', {
    method: 'POST',
    body: pedido,
  })
}

export async function cancelarPedido(id) {
  return api(`/pedidos/${id}/cancelar/`, { method: 'POST' })
}

export async function avancarPedido(id) {
  return api(`/pedidos/${id}/avancar/`, { method: 'POST' })
}

export async function avaliarPedido(id, avaliacao) {
  return api(`/pedidos/${id}/avaliar/`, {
    method: 'POST',
    body: avaliacao,
  })
}

export async function obterTotalVendido(data) {
  const query = data ? `?data=${data}` : ''
  return api(`/pedidos/total-vendido/${query}`)
}
