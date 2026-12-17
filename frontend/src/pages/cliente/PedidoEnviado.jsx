import { Alert, Button, Chip, Stack, Typography } from "@mui/material";
import { Link as RouterLink, Navigate, useLocation } from "react-router-dom";
import { ListaItensPedido } from "../../components/ListaItensPedido";
import { formatarMoeda, statusPedido } from "../../utils/formatacao";

export function PedidoEnviado() {
  const { state } = useLocation();
  const pedido = state?.pedido;
  if (!pedido) return <Navigate to="/meus-pedidos" replace />;

  return (
    <Stack spacing={2}>
      <Alert severity="success">Pedido enviado com sucesso!</Alert>
      <Typography variant="h4">Pedido #{pedido.id}</Typography>
      <Chip
        label={statusPedido[pedido.status]?.titulo || pedido.status}
        color={statusPedido[pedido.status]?.cor || "default"}
        sx={{ alignSelf: "flex-start" }}
      />
      <ListaItensPedido itens={pedido.itens} />
      <Typography variant="h6">Total: {formatarMoeda(pedido.total)}</Typography>
      <Stack direction="row" spacing={2}>
        <Button component={RouterLink} to={`/pedidos/${pedido.id}`} variant="contained">
          Acompanhar pedido
        </Button>
        <Button component={RouterLink} to="/">
          Voltar ao cardápio
        </Button>
      </Stack>
    </Stack>
  );
}
