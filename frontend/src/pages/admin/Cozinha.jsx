import { useEffect, useState } from "react";
import { Box, Button, Card, CardActions, CardContent, Link, Paper, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { buscarTodas } from "../../api/client";
import { Carregando, Erro } from "../../components/PageFeedback";
import { TituloPagina } from "../../components/TituloPagina";
import { avancarPedido, cancelarPedido } from "../../services/pedidoService";
import { hojeLocal } from "../../utils/formatacao";

const etapasCozinha = [
  { status: "recebido", titulo: "Recebidos", proximo: "Avan?ar para preparo" },
  { status: "em_preparo", titulo: "Em preparo", proximo: "Marcar como pronto" },
  { status: "pronto", titulo: "Prontos", proximo: "Marcar como entregue" },
];

function tempoDesde(data) {
  const minutos = Math.max(0, Math.floor((Date.now() - new Date(data)) / 60000));
  if (minutos < 60) return `h? ${minutos} min`;
  return `h? ${Math.floor(minutos / 60)} h ${minutos % 60} min`;
}

export function Cozinha() {
  const [pedidos, setPedidos] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [pedidoEmAcao, setPedidoEmAcao] = useState(null);

  async function carregar() {
    setErro(null);
    try {
      const resultados = await Promise.all(
        etapasCozinha.map(({ status }) => buscarTodas(`/pedidos/?status=${status}&data=${hojeLocal()}`)),
      );
      setPedidos(Object.fromEntries(etapasCozinha.map((etapa, indice) => [etapa.status, resultados[indice]])));
    } catch (falha) {
      setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    const intervalo = setInterval(carregar, 15000);
    return () => clearInterval(intervalo);
  }, []);

  async function executarAcao(pedido, acao) {
    setPedidoEmAcao(pedido.id);
    setErro(null);
    try {
      if (acao === "avancar") await avancarPedido(pedido.id);
      else await cancelarPedido(pedido.id);
      await carregar();
    } catch (falha) {
      setErro(falha);
    } finally {
      setPedidoEmAcao(null);
    }
  }

  return (
    <Stack spacing={2}>
      <TituloPagina>Cozinha</TituloPagina>
      {erro && <Erro erro={erro} tentarNovamente={carregar} />}
      {carregando ? (
        <Carregando />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
            gap: 2,
            alignItems: "start",
          }}>
          {etapasCozinha.map((etapa) => (
            <Paper key={etapa.status} sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                {etapa.titulo}
              </Typography>
              {(pedidos[etapa.status] || []).length === 0 ? (
                <Typography color="text.secondary">Nada aqui</Typography>
              ) : (
                <Stack spacing={2}>
                  {pedidos[etapa.status].map((pedido) => (
                    <Card key={pedido.id} variant="outlined">
                      <CardContent>
                        <Link component={RouterLink} to={`/admin/pedidos/${pedido.id}`} underline="hover">
                          <Typography variant="h6">Pedido #{pedido.id}</Typography>
                        </Link>
                        <Typography>{pedido.tipo === "mesa" ? `Mesa ${pedido.mesa}` : "Retirada"}</Typography>
                        <Typography color="text.secondary">
                          {pedido.itens.map((item) => `${item.quantidade} × ${item.produto_nome}`).join(", ")}
                        </Typography>
                        {pedido.observacoes && (
                          <Typography sx={{ mt: 1 }}>Observações: {pedido.observacoes}</Typography>
                        )}
                        <Typography variant="body2" sx={{ mt: 1 }}>
                          {tempoDesde(pedido.criado_em)}
                        </Typography>
                      </CardContent>
                      <CardActions>
                        <Button onClick={() => executarAcao(pedido, "avancar")} disabled={pedidoEmAcao === pedido.id}>
                          {etapa.proximo}
                        </Button>
                        {etapa.status !== "pronto" && (
                          <Button
                            color="error"
                            onClick={() => executarAcao(pedido, "cancelar")}
                            disabled={pedidoEmAcao === pedido.id}>
                            Cancelar
                          </Button>
                        )}
                      </CardActions>
                    </Card>
                  ))}
                </Stack>
              )}
            </Paper>
          ))}
        </Box>
      )}
    </Stack>
  );
}
