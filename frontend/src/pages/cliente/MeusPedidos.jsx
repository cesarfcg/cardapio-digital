import { useEffect, useState } from "react";
import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { Carregando, Erro } from "../../components/PageFeedback";
import { TituloPagina } from "../../components/TituloPagina";
import { listarPedidos, obterPaginaPedidos } from "../../services/pedidoService";
import { formatarData, formatarMoeda, statusPedido } from "../../utils/formatacao";

export function MeusPedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [proxima, setProxima] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    try {
      const pagina = await listarPedidos({ ordering: "-criado_em" });
      setPedidos(pagina.results);
      setProxima(pagina.next);
    } catch (falha) {
      setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function carregarMais() {
    setCarregando(true);
    setErro(null);
    try {
      const pagina = await obterPaginaPedidos(proxima);
      setPedidos((atuais) => [...atuais, ...pagina.results]);
      setProxima(pagina.next);
    } catch (falha) {
      setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Stack spacing={2}>
      <TituloPagina>Meus pedidos</TituloPagina>
      {erro && <Erro erro={erro} tentarNovamente={carregar} />}
      {carregando ? (
        <Carregando />
      ) : pedidos.length === 0 ? (
        <Typography>Você ainda não fez pedidos.</Typography>
      ) : (
        pedidos.map((pedido) => (
          <Paper
            key={pedido.id}
            component={RouterLink}
            to={`/pedidos/${pedido.id}`}
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 2,
              p: 2,
              color: "inherit",
              textDecoration: "none",
              flexWrap: "wrap",
            }}>
            <Box>
              <Typography variant="h6">Pedido #{pedido.id}</Typography>
              <Typography color="text.secondary">{formatarData(pedido.criado_em)}</Typography>
            </Box>
            <Typography>{formatarMoeda(pedido.total)}</Typography>
            <Chip
              label={statusPedido[pedido.status]?.titulo || pedido.status}
              color={statusPedido[pedido.status]?.cor || "default"}
            />
          </Paper>
        ))
      )}
      {!carregando && proxima && <Button onClick={carregarMais}>Carregar mais</Button>}
    </Stack>
  );
}
