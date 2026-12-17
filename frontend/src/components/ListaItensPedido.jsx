import { Box, Stack, Typography } from "@mui/material";
import { formatarMoeda } from "../utils/formatacao";

export function ListaItensPedido({ itens = [] }) {
  return (
    <Stack spacing={1}>
      <Typography variant="h6">Itens</Typography>
      {itens.map((item) => (
        <Box
          key={item.id || `${item.produto}-${item.produto_nome}`}
          sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
          <Typography>
            {item.quantidade} × {item.produto_nome}
          </Typography>
          <Typography>{formatarMoeda(Number(item.preco_unitario) * item.quantidade)}</Typography>
        </Box>
      ))}
    </Stack>
  );
}
