import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Link,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { api, buscarTodas } from "../../api/client";
import { Carregando, Erro } from "../../components/PageFeedback";
import { TituloPagina } from "../../components/TituloPagina";
import { atualizarProduto, listarProdutos, listarProdutosMaisPedidos } from "../../services/produtoService";
import { formatarMoeda } from "../../utils/formatacao";
import AddIcon from '@mui/icons-material/Add';

export function Produtos() {
  const [produtos, setProdutos] = useState([]);
  const [proxima, setProxima] = useState(null);
  const [maisPedidos, setMaisPedidos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    try {
      const [pagina, populares, todasCategorias] = await Promise.all([
        listarProdutos(),
        listarProdutosMaisPedidos(),
        buscarTodas("/categorias/"),
      ]);
      setProdutos(pagina.results);
      setProxima(pagina.next);
      setMaisPedidos(populares);
      setCategorias(todasCategorias);
    } catch (falha) {
      setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function alterarDisponibilidade(produto) {
    setErro(null);
    try {
      await atualizarProduto(produto.id, { disponivel: !produto.disponivel });
      setProdutos((atuais) =>
        atuais.map((item) => (item.id === produto.id ? { ...item, disponivel: !produto.disponivel } : item)),
      );
    } catch (falha) {
      setErro(falha);
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
        <TituloPagina>Produtos</TituloPagina>
        <Button component={RouterLink} to="/admin/produtos/novo" variant="contained" style={{ "margin-left": "auto" }}>
          <AddIcon sx={{ mr: 1 }} />
          Novo produto
        </Button>
      </Stack>
      {erro && <Erro erro={erro} tentarNovamente={carregar} />}
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ mb: 1 }}>
          Mais pedidos
        </Typography>
        {maisPedidos.length === 0 ? (
          <Typography color="text.secondary">Ainda não há produtos vendidos em pedidos entregues.</Typography>
        ) : (
          <Stack direction="row" spacing={2} useFlexGap flexWrap="wrap">
            {maisPedidos.map((produto) => (
              <Chip key={produto.id} label={`${produto.nome}: ${produto.quantidade_vendida}`} />
            ))}
          </Stack>
        )}
      </Paper>
      {carregando ? (
        <Carregando />
      ) : produtos.length === 0 ? (
        <Typography>Cadastre o primeiro produto.</Typography>
      ) : (
        <Paper sx={{ overflowX: "auto" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Imagem</TableCell>
                <TableCell>Produto</TableCell>
                <TableCell>Categoria</TableCell>
                <TableCell>Preço</TableCell>
                <TableCell>Disponível</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {produtos.map((produto) => (
                <TableRow key={produto.id} hover>
                  <TableCell>
                    {produto.imagem && (
                      <Box
                        component="img"
                        src={produto.imagem}
                        alt=""
                        sx={{ width: 64, height: 48, objectFit: "cover" }}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Link component={RouterLink} to={`/admin/produtos/${produto.id}`}>
                      {produto.nome}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {categorias.find((categoria) => categoria.id === produto.categoria)?.nome || produto.categoria}
                  </TableCell>
                  <TableCell>{formatarMoeda(produto.preco)}</TableCell>
                  <TableCell>
                    <Switch
                      checked={produto.disponivel}
                      onChange={() => alterarDisponibilidade(produto)}
                      inputProps={{ "aria-label": `Disponível: ${produto.nome}` }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
      {proxima && (
        <Button
          onClick={async () => {
            try {
              const pagina = await api(proxima);
              setProdutos((atuais) => [...atuais, ...pagina.results]);
              setProxima(pagina.next);
            } catch (falha) {
              setErro(falha);
            }
          }}>
          Carregar mais
        </Button>
      )}
    </Stack>
  );
}
