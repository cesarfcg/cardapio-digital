import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  Link,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { Carregando, Erro } from "../components/PageFeedback";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { obterCardapio } from "../services/categoriaService";
import { formatarMoeda } from "../utils/formatacao";

export function Cardapio() {
  const { usuario } = useAuth();
  const { adicionar } = useCart();
  const [categorias, setCategorias] = useState([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    try {
      setCategorias(await obterCardapio());
    } catch (falha) {
      setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const cardapioFiltrado = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return categorias
      .map((categoria) => ({
        ...categoria,
        produtos: categoria.produtos.filter((produto) => produto.nome.toLocaleLowerCase("pt-BR").includes(termo)),
      }))
      .filter((categoria) => categoria.produtos.length > 0);
  }, [categorias, busca]);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h3" component="h1">
          Nosso cardápio
        </Typography>
        <Typography color="text.secondary">Escolha seus itens e monte seu pedido.</Typography>
      </Box>
      <TextField label="Buscar produto" value={busca} onChange={(evento) => setBusca(evento.target.value)} />
      {categorias.length > 0 && (
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          {categorias.map((categoria) => (
            <Button key={categoria.id} href={`#categoria-${categoria.id}`}>
              {categoria.nome}
            </Button>
          ))}
        </Stack>
      )}
      {carregando ? (
        <Carregando />
      ) : erro ? (
        <Erro erro={erro} tentarNovamente={carregar} />
      ) : cardapioFiltrado.length === 0 ? (
        <Typography>
          {!categorias.some((categoria) => categoria.produtos.length > 0)
            ? "Cardápio em atualização"
            : "Nenhum produto encontrado."}
        </Typography>
      ) : (
        cardapioFiltrado.map((categoria) => (
          <Box key={categoria.id} id={`categoria-${categoria.id}`}>
            <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
              {categoria.nome}
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, 1fr)",
                  md: "repeat(3, 1fr)",
                },
                gap: 2,
              }}>
              {categoria.produtos.map((produto) => (
                <Card key={produto.id} sx={{ opacity: produto.disponivel ? 1 : 0.55 }}>
                  {produto.imagem && (
                    <CardMedia component="img" height="180" image={produto.imagem} alt={produto.nome} />
                  )}
                  <CardContent>
                    <Link component={RouterLink} to={`/produto/${produto.id}`} underline="hover" color="inherit">
                      <Typography variant="h6">{produto.nome}</Typography>
                    </Link>
                    <Typography color="text.secondary">{formatarMoeda(produto.preco)}</Typography>
                    {!produto.disponivel && <Chip label="Indisponível" size="small" sx={{ mt: 1 }} />}
                  </CardContent>
                  {produto.disponivel && (
                    <CardActions>
                      {usuario && !usuario.is_staff ? (
                        <Button onClick={() => adicionar(produto)}>+ Adicionar</Button>
                      ) : usuario ? (
                        <Chip label="Pedido disponível para clientes" size="small" />
                      ) : (
                        <Button component={RouterLink} to="/login">
                          Entre para pedir
                        </Button>
                      )}
                    </CardActions>
                  )}
                </Card>
              ))}
            </Box>
          </Box>
        ))
      )}
    </Stack>
  );
}
