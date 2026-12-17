import { useEffect, useState } from "react";
import { Button, Paper, Stack, Typography } from "@mui/material";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { Carregando, Erro } from "../../components/PageFeedback";
import { TituloPagina } from "../../components/TituloPagina";
import { avancarPedido, cancelarPedido } from "../../services/pedidoService";
import { formatarData, formatarMoeda, statusPedido } from "../../utils/formatacao";

export function DetalhePedido() {
  const { id } = useParams();
  const navegar = useNavigate();
  const [pedido, setPedido] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [acao, setAcao] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    try {
      setPedido(await api(`/pedidos/${id}/`));
    } catch (falha) {
      if (falha.status === 404) navegar("/admin/pedidos", { replace: true });
      else setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [id]);

  async function executarAcao(tipo) {
    setAcao(true);
    setErro(null);
    try {
      setPedido(tipo === "avancar" ? await avancarPedido(id) : await cancelarPedido(id));
    } catch (falha) {
      setErro(falha);
    } finally {
      setAcao(false);
    }
  }

  if (carregando) return <Carregando />;
  if (erro && !pedido) return <Erro erro={erro} tentarNovamente={carregar} />;
  if (!pedido) return null;

  const transicao = {
    recebido: "Avançar para preparo",
    em_preparo: "Marcar como pronto",
    pronto: "Marcar como entregue",
  }[pedido.status];

  return (
    <Stack spacing={2}>
      <TituloPagina>Pedido #{pedido.id}</TituloPagina>
      {erro && <Erro erro={erro} />}
      <Paper sx={{ p: 3 }}>
        <Stack spacing={1}>
          <Typography>Cliente: {pedido.cliente_nome}</Typography>
          <Typography>Data: {formatarData(pedido.criado_em)}</Typography>
          <Typography>Tipo: {pedido.tipo === "mesa" ? `Mesa ${pedido.mesa}` : "Retirada"}</Typography>
          <Typography>Status: {statusPedido[pedido.status]?.titulo || pedido.status}</Typography>
          <Typography>Observações: {pedido.observacoes || "Nenhuma"}</Typography>
          <Typography variant="h6">Itens</Typography>
          {pedido.itens.map((item) => (
            <Typography key={item.id}>
              {item.quantidade} × {item.produto_nome} ({formatarMoeda(item.preco_unitario)})
            </Typography>
          ))}
          <Typography variant="h6">Total: {formatarMoeda(pedido.total)}</Typography>
          <Typography>
            Avaliação: {pedido.nota ? `${pedido.nota}/5 · ${pedido.comentario}` : "Sem avaliação"}
          </Typography>
        </Stack>
      </Paper>
      <Stack direction="row" spacing={1}>
        {transicao && (
          <Button variant="contained" onClick={() => executarAcao("avancar")} disabled={acao}>
            {transicao}
          </Button>
        )}
        {["recebido", "em_preparo"].includes(pedido.status) && (
          <Button color="error" onClick={() => executarAcao("cancelar")} disabled={acao}>
            Cancelar pedido
          </Button>
        )}
        <Button component={RouterLink} to="/admin/pedidos">
          Voltar aos pedidos
        </Button>
      </Stack>
    </Stack>
  );
}
