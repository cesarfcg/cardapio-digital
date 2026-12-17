import { useEffect, useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Paper, Stack, TextField, Typography } from "@mui/material";
import { Carregando, Erro } from "../../components/PageFeedback";
import { TituloPagina } from "../../components/TituloPagina";
import { atualizarCategoria, criarCategoria, excluirCategoria, listarCategorias } from "../../services/categoriaService";

export function Categorias() {
  const [categorias, setCategorias] = useState([]);
  const [nome, setNome] = useState("");
  const [ordemNova, setOrdemNova] = useState("");
  const [nomesEditados, setNomesEditados] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [categoriaParaExcluir, setCategoriaParaExcluir] = useState(null);

  async function carregar() {
    setCarregando(true);
    setErro(null);
    try {
      const pagina = await listarCategorias();
      setCategorias(pagina.results);
      setNomesEditados(Object.fromEntries(pagina.results.map((categoria) => [categoria.id, categoria.nome])));
      setOrdemNova(String(pagina.results.reduce((maior, categoria) => Math.max(maior, categoria.ordem), 0) + 1));
    } catch (falha) {
      setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function adicionar(evento) {
    evento.preventDefault();
    setErro(null);
    setSalvando(true);
    try {
      await criarCategoria({ nome, ordem: Number(ordemNova) });
      setNome("");
      await carregar();
    } catch (falha) {
      setErro(falha);
    } finally {
      setSalvando(false);
    }
  }

  async function salvarNome(categoria) {
    setErro(null);
    setSalvando(true);
    try {
      await atualizarCategoria(categoria.id, {
        nome: nomesEditados[categoria.id],
      });
      await carregar();
    } catch (falha) {
      setErro(falha);
    } finally {
      setSalvando(false);
    }
  }

  async function mover(indice, direcao) {
    const vizinho = indice + direcao;
    if (vizinho < 0 || vizinho >= categorias.length) return;
    const atual = categorias[indice];
    const proxima = categorias[vizinho];
    setErro(null);
    setSalvando(true);
    try {
      await Promise.all([
        atualizarCategoria(atual.id, { ordem: proxima.ordem }),
        atualizarCategoria(proxima.id, { ordem: atual.ordem }),
      ]);
      await carregar();
    } catch (falha) {
      setErro(falha);
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(categoria) {
    setErro(null);
    try {
      await excluirCategoria(categoria.id);
      setCategoriaParaExcluir(null);
      await carregar();
    } catch (falha) {
      setErro(falha);
      setCategoriaParaExcluir(null);
    }
  }

  return (
    <>
      <Stack spacing={2}>
        <TituloPagina>Categorias</TituloPagina>
        {erro && <Erro erro={erro} tentarNovamente={carregar} />}
        <Paper
          component="form"
          onSubmit={adicionar}
          sx={{
            p: 2,
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr auto" },
            gap: 2,
          }}>
          <TextField
            label="Nome da categoria"
            value={nome}
            onChange={(evento) => setNome(evento.target.value)}
            required
          />
          <TextField
            label="Ordem"
            type="number"
            value={ordemNova}
            onChange={(evento) => setOrdemNova(evento.target.value)}
            required
          />
          <Button type="submit" variant="contained" disabled={salvando}>
            Adicionar
          </Button>
        </Paper>
        {carregando ? (
          <Carregando />
        ) : categorias.length === 0 ? (
          <Typography>Nenhuma categoria cadastrada.</Typography>
        ) : (
          <Stack spacing={1}>
            {categorias.map((categoria, indice) => (
              <Paper
                key={categoria.id}
                sx={{
                  p: 2,
                  display: "flex",
                  gap: 1,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}>
                <TextField
                  label="Nome"
                  value={nomesEditados[categoria.id] || ""}
                  onChange={(evento) =>
                    setNomesEditados((atuais) => ({
                      ...atuais,
                      [categoria.id]: evento.target.value,
                    }))
                  }
                  sx={{ flexGrow: 1 }}
                />
                <Typography>Ordem: {categoria.ordem}</Typography>
                <Button onClick={() => mover(indice, -1)} disabled={indice === 0 || salvando}>
                  Subir
                </Button>
                <Button onClick={() => mover(indice, 1)} disabled={indice === categorias.length - 1 || salvando}>
                  Descer
                </Button>
                <Button onClick={() => salvarNome(categoria)} disabled={salvando}>
                  Salvar
                </Button>
                <Button color="error" onClick={() => setCategoriaParaExcluir(categoria)} disabled={salvando}>
                  Excluir
                </Button>
              </Paper>
            ))}
          </Stack>
        )}
      </Stack>
      <Dialog open={Boolean(categoriaParaExcluir)} onClose={() => setCategoriaParaExcluir(null)}>
        <DialogTitle>Excluir categoria</DialogTitle>
        <DialogContent>
          <DialogContentText>Excluir a categoria "{categoriaParaExcluir?.nome}"?</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCategoriaParaExcluir(null)}>Cancelar</Button>
          <Button color="error" onClick={() => excluir(categoriaParaExcluir)} disabled={salvando}>
            Excluir
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
