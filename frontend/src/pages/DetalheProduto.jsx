import { useEffect, useState } from "react";
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { Carregando, Erro } from "../components/PageFeedback";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { obterProduto } from "../services/produtoService";
import { formatarMoeda } from "../utils/formatacao";

export function DetalheProduto() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const { adicionar } = useCart();
  const navegar = useNavigate();
  const [produto, setProduto] = useState(null);
  const [quantidade, setQuantidade] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    try {
      setProduto(await obterProduto(id));
    } catch (falha) {
      if (falha.status === 404) navegar("/");
      else setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [id]);

  if (carregando) return <Carregando />;
  if (erro) return <Erro erro={erro} tentarNovamente={carregar} />;
  if (!produto) return null;

  return (
    <Paper sx={{ p: { xs: 2, sm: 4 } }}>
      <Stack spacing={2} sx={{ maxWidth: 700, mx: "auto" }}>
        {produto.imagem && (
          <Box
            component="img"
            src={produto.imagem}
            alt={produto.nome}
            sx={{ width: "100%", maxHeight: 420, objectFit: "cover" }}
          />
        )}
        <Typography variant="h4" component="h1">
          {produto.nome}
        </Typography>
        <Typography>{produto.descricao || "Sem descrição."}</Typography>
        <Typography variant="h5">{formatarMoeda(produto.preco)}</Typography>
        {!produto.disponivel ? (
          <Alert severity="warning">Este produto está indisponível.</Alert>
        ) : usuario && !usuario.is_staff ? (
          <>
            <TextField
              label="Quantidade"
              type="number"
              value={quantidade}
              onChange={(evento) => setQuantidade(Math.max(1, Math.min(20, Number(evento.target.value) || 1)))}
              inputProps={{ min: 1, max: 20 }}
            />
            <Button
              variant="contained"
              onClick={() => {
                adicionar(produto, quantidade);
                navegar("/sacola");
              }}>
              Adicionar à sacola
            </Button>
          </>
        ) : usuario ? (
          <Alert severity="info">Apenas clientes podem fazer pedidos.</Alert>
        ) : (
          <Button component={RouterLink} to="/login" variant="contained">
            Entre para pedir
          </Button>
        )}
        <Button component={RouterLink} to="/">
          Voltar ao cardápio
        </Button>
      </Stack>
    </Paper>
  );
}
