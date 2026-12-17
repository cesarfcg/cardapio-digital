import { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { Carregando, Erro, mensagensDeCampo } from "../../components/PageFeedback";
import { TituloPagina } from "../../components/TituloPagina";
import { listarCategorias } from "../../services/categoriaService";
import { atualizarProduto, criarProduto, excluirProduto, obterProduto } from "../../services/produtoService";

export function FormularioProduto() {
  const { id } = useParams();
  const editar = Boolean(id);
  const navegar = useNavigate();
  const [categorias, setCategorias] = useState([]);
  const [formulario, setFormulario] = useState({
    categoria: "",
    nome: "",
    descricao: "",
    preco: "",
    disponivel: true,
    imagem: undefined,
  });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [dialogoAberto, setDialogoAberto] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    try {
      const [pagina, produto] = await Promise.all([
        listarCategorias(),
        editar ? obterProduto(id) : Promise.resolve(null),
      ]);
      setCategorias(pagina.results);
      if (produto) {
        setFormulario({
          categoria: produto.categoria,
          nome: produto.nome,
          descricao: produto.descricao || "",
          preco: produto.preco,
          disponivel: produto.disponivel,
          imagem: undefined,
        });
      }
    } catch (falha) {
      if (falha.status === 404) navegar("/admin/produtos", { replace: true });
      else setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [id]);

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
  }

  async function salvar(evento) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const dados = { ...formulario };
      if (!dados.imagem) delete dados.imagem;
      if (editar) await atualizarProduto(id, dados);
      else await criarProduto(dados);
      navegar("/admin/produtos");
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  async function excluir() {
    setErro(null);
    setEnviando(true);
    try {
      await excluirProduto(id);
      navegar("/admin/produtos");
    } catch (falha) {
      setErro(falha);
      setDialogoAberto(false);
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <Carregando />;

  return (
    <>
      <Stack spacing={2} sx={{ maxWidth: 700 }}>
        <TituloPagina>{editar ? "Editar produto" : "Novo produto"}</TituloPagina>
        {erro && <Erro erro={erro} tentarNovamente={carregar} />}
        <Stack component="form" spacing={2} onSubmit={salvar}>
          <FormControl required error={Boolean(mensagensDeCampo(erro, "categoria"))}>
            <InputLabel id="categoria-label">Categoria</InputLabel>
            <Select
              labelId="categoria-label"
              label="Categoria"
              value={formulario.categoria}
              onChange={(evento) => alterar("categoria", evento.target.value)}>
              {categorias.map((categoria) => (
                <MenuItem key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </MenuItem>
              ))}
            </Select>
            {mensagensDeCampo(erro, "categoria") && (
              <Typography color="error" variant="caption">
                {mensagensDeCampo(erro, "categoria")}
              </Typography>
            )}
          </FormControl>
          <TextField
            label="Nome"
            value={formulario.nome}
            onChange={(evento) => alterar("nome", evento.target.value)}
            error={Boolean(mensagensDeCampo(erro, "nome"))}
            helperText={mensagensDeCampo(erro, "nome")}
            required
          />
          <TextField
            label="Descrição"
            multiline
            minRows={3}
            value={formulario.descricao}
            onChange={(evento) => alterar("descricao", evento.target.value)}
            error={Boolean(mensagensDeCampo(erro, "descricao"))}
            helperText={mensagensDeCampo(erro, "descricao")}
          />
          <TextField
            label="Preço"
            type="number"
            value={formulario.preco}
            onChange={(evento) => alterar("preco", evento.target.value)}
            inputProps={{ min: 0.01, step: 0.01 }}
            error={Boolean(mensagensDeCampo(erro, "preco"))}
            helperText={mensagensDeCampo(erro, "preco")}
            required
          />
          <Button component="label" variant="outlined">
            {formulario.imagem?.name || "Escolher imagem"}
            <input
              hidden
              type="file"
              accept="image/*"
              onChange={(evento) => alterar("imagem", evento.target.files?.[0])}
            />
          </Button>
          {mensagensDeCampo(erro, "imagem") && (
            <Typography color="error" variant="caption">
              {mensagensDeCampo(erro, "imagem")}
            </Typography>
          )}
          <FormControlLabel
            control={
              <Switch
                checked={formulario.disponivel}
                onChange={(evento) => alterar("disponivel", evento.target.checked)}
              />
            }
            label="Disponível"
          />
          <Stack direction="row" spacing={1}>
            <Button type="submit" variant="contained" disabled={enviando}>
              Salvar
            </Button>
            {editar && (
              <Button color="error" onClick={() => setDialogoAberto(true)} disabled={enviando}>
                Excluir
              </Button>
            )}
            <Button component={RouterLink} to="/admin/produtos">
              Cancelar
            </Button>
          </Stack>
        </Stack>
      </Stack>
      <Dialog open={dialogoAberto} onClose={() => setDialogoAberto(false)}>
        <DialogTitle>Excluir produto</DialogTitle>
        <DialogContent>
          <DialogContentText>Tem certeza que deseja excluir este produto?</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogoAberto(false)}>Cancelar</Button>
          <Button color="error" onClick={excluir} disabled={enviando}>
            Excluir
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
