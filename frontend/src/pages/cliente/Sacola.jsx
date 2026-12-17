import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Erro, mensagensDeCampo } from "../../components/PageFeedback";
import { TituloPagina } from "../../components/TituloPagina";
import { useCart } from "../../contexts/CartContext";
import { criarPedido } from "../../services/pedidoService";
import { formatarMoeda } from "../../utils/formatacao";

export function Sacola() {
  const { itens, alterarQuantidade, remover, limpar } = useCart();
  const navegar = useNavigate();
  const [tipo, setTipo] = useState("retirada");
  const [mesa, setMesa] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const total = itens.reduce((soma, item) => soma + Number(item.produto.preco) * item.quantidade, 0);
  const possuiIndisponivel = itens.some((item) => !item.produto.disponivel);

  async function enviar(evento) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const pedido = await criarPedido({
        tipo,
        mesa: tipo === "mesa" ? Number(mesa) : null,
        observacoes,
        itens: itens.map((item) => ({
          produto: item.produto.id,
          quantidade: item.quantidade,
        })),
      });
      limpar();
      navegar("/pedido-enviado", { state: { pedido } });
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  if (itens.length === 0) {
    return (
      <Stack spacing={2}>
        <TituloPagina>Sacola</TituloPagina>
        <Typography>Sua sacola está vazia.</Typography>
        <Button component={RouterLink} to="/" variant="contained">
          Ir ao cardápio
        </Button>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <TituloPagina>Sacola</TituloPagina>
      {erro && <Erro erro={erro} />}
      <Stack spacing={2}>
        {itens.map(({ produto, quantidade }) => (
          <Paper key={produto.id} sx={{ p: 2 }}>
            <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} spacing={2}>
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h6">{produto.nome}</Typography>
                <Typography color="text.secondary">
                  {formatarMoeda(produto.preco)} cada · subtotal {formatarMoeda(Number(produto.preco) * quantidade)}
                </Typography>
              </Box>
              <TextField
                label="Quantidade"
                type="number"
                value={quantidade}
                onChange={(evento) => alterarQuantidade(produto.id, Number(evento.target.value) || 1)}
                inputProps={{ min: 1, max: 20 }}
                sx={{ width: 130 }}
              />
              <Button color="error" onClick={() => remover(produto.id)}>
                Remover
              </Button>
            </Stack>
          </Paper>
        ))}
      </Stack>
      <Divider />
      <Typography variant="h5">Total: {formatarMoeda(total)}</Typography>
      {possuiIndisponivel && (
        <Alert severity="warning">Remova os produtos indisponíveis antes de enviar o pedido.</Alert>
      )}
      <Stack component="form" spacing={2} onSubmit={enviar}>
        <FormControl>
          <InputLabel id="tipo-pedido-label">Tipo do pedido</InputLabel>
          <Select
            labelId="tipo-pedido-label"
            label="Tipo do pedido"
            value={tipo}
            onChange={(evento) => setTipo(evento.target.value)}>
            <MenuItem value="retirada">Retirada</MenuItem>
            <MenuItem value="mesa">Mesa</MenuItem>
          </Select>
        </FormControl>
        {tipo === "mesa" && (
          <TextField
            label="Número da mesa"
            type="number"
            value={mesa}
            onChange={(evento) => setMesa(evento.target.value)}
            error={Boolean(mensagensDeCampo(erro, "mesa"))}
            helperText={mensagensDeCampo(erro, "mesa") || "Escolha entre 1 e 30."}
            inputProps={{ min: 1, max: 30 }}
            required
          />
        )}
        <TextField
          label="Observações"
          multiline
          minRows={2}
          value={observacoes}
          onChange={(evento) => setObservacoes(evento.target.value)}
        />
        <Button type="submit" variant="contained" disabled={enviando || possuiIndisponivel}>
          Enviar pedido
        </Button>
      </Stack>
    </Stack>
  );
}
