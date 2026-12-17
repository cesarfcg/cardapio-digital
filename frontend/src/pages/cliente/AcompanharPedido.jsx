import { useEffect, useState } from "react";
import { Alert, Button, Stack, Step, StepLabel, Stepper, Typography } from "@mui/material";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { Erro, Carregando } from "../../components/PageFeedback";
import { ListaItensPedido } from "../../components/ListaItensPedido";
import { TituloPagina } from "../../components/TituloPagina";
import { useCart } from "../../contexts/CartContext";
import { cancelarPedido } from "../../services/pedidoService";
import { obterProduto } from "../../services/produtoService";
import { formatarMoeda, statusPedido } from "../../utils/formatacao";

export function AcompanharPedido() {
  const { id } = useParams();
  const { adicionar } = useCart();
  const navegar = useNavigate();
  const [pedido, setPedido] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [acao, setAcao] = useState(false);
  const [recarregar, setRecarregar] = useState(0);

  useEffect(() => {
    if (pedido?.status === "entregue" || pedido?.status === "cancelado") {
      return;
    }

    let ativo = true;
    async function carregar() {
      try {
        const resultado = await api(`/pedidos/${id}/`);
        if (ativo) {
          setPedido(resultado);
          setErro(null);
        }
      } catch (falha) {
        if (ativo) {
          if (falha.status === 404) navegar("/meus-pedidos", { replace: true });
          else setErro(falha);
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    carregar();
    const intervalo = setInterval(() => {
      if (pedido?.status !== "entregue" && pedido?.status !== "cancelado") {
        carregar();
      }
    }, 15000);
    return () => {
      ativo = false;
      clearInterval(intervalo);
    };
  }, [id, pedido?.status, recarregar, navegar]);

  async function cancelar() {
    setErro(null);
    setAcao(true);
    try {
      setPedido(await cancelarPedido(id));
    } catch (falha) {
      setErro(falha);
    } finally {
      setAcao(false);
    }
  }

  async function pedirDeNovo() {
    setErro(null);
    setAcao(true);
    try {
      const produtos = await Promise.all(pedido.itens.map((item) => obterProduto(item.produto)));
      produtos.forEach((produto, indice) => adicionar(produto, pedido.itens[indice].quantidade));
      navegar("/sacola");
    } catch (falha) {
      setErro(falha);
    } finally {
      setAcao(false);
    }
  }

  if (carregando) return <Carregando />;
  if (erro && !pedido) {
    return <Erro erro={erro} tentarNovamente={() => setRecarregar((valor) => valor + 1)} />;
  }
  if (!pedido) return null;

  const etapas = ["recebido", "em_preparo", "pronto", "entregue"];
  const ativo = etapas.indexOf(pedido.status);

  return (
    <Stack spacing={3}>
      <TituloPagina>Acompanhar pedido #{pedido.id}</TituloPagina>
      {erro && <Erro erro={erro} />}
      {pedido.status === "cancelado" ? (
        <Alert severity="error">Este pedido foi cancelado.</Alert>
      ) : (
        <Stepper activeStep={Math.max(ativo, 0)} alternativeLabel>
          {etapas.map((etapa) => (
            <Step key={etapa}>
              <StepLabel>{statusPedido[etapa].titulo}</StepLabel>
            </Step>
          ))}
        </Stepper>
      )}
      <ListaItensPedido itens={pedido.itens} />
      <Typography variant="h5">Total: {formatarMoeda(pedido.total)}</Typography>
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
        {pedido.status === "recebido" && (
          <Button color="error" onClick={cancelar} disabled={acao}>
            Cancelar pedido
          </Button>
        )}
        {pedido.status === "entregue" && !pedido.nota && (
          <Button component={RouterLink} to={`/pedidos/${pedido.id}/avaliar`} variant="contained">
            Avaliar
          </Button>
        )}
        <Button onClick={pedirDeNovo} disabled={acao}>
          Pedir de novo
        </Button>
        <Button component={RouterLink} to="/meus-pedidos">
          Voltar aos pedidos
        </Button>
      </Stack>
    </Stack>
  );
}
