export function formatarMoeda(valor) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(valor))
}

export function formatarData(valor) {
  return new Date(valor).toLocaleString('pt-BR')
}

export function hojeLocal() {
  const agora = new Date()
  const deslocamento = agora.getTimezoneOffset() * 60000
  return new Date(agora.getTime() - deslocamento).toISOString().slice(0, 10)
}

export const statusPedido = {
  recebido: { titulo: 'Recebido', cor: 'info' },
  em_preparo: { titulo: 'Em preparo', cor: 'warning' },
  pronto: { titulo: 'Pronto', cor: 'success' },
  entregue: { titulo: 'Entregue', cor: 'success' },
  cancelado: { titulo: 'Cancelado', cor: 'error' },
}
