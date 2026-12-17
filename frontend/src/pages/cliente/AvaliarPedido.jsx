import { useState } from "react";
import { Button, Paper, Rating, Stack, TextField, Typography } from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import { Erro, mensagensDeCampo } from "../../components/PageFeedback";
import { avaliarPedido } from "../../services/pedidoService";

export function AvaliarPedido() {
  const { id } = useParams();
  const navegar = useNavigate();
  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await avaliarPedido(id, { nota, comentario });
      navegar(`/pedidos/${id}`);
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Paper sx={{ maxWidth: 520, mx: "auto", p: { xs: 2, sm: 4 } }}>
      <Stack component="form" spacing={2} onSubmit={enviar}>
        <Typography variant="h4" component="h1">
          Avaliar pedido #{id}
        </Typography>
        {erro && <Erro erro={erro} />}
        <Rating name="nota" value={nota} onChange={(_, valor) => setNota(valor || 1)} size="large" />
        <TextField
          label="Comentário"
          multiline
          minRows={3}
          value={comentario}
          onChange={(evento) => setComentario(evento.target.value)}
          error={Boolean(mensagensDeCampo(erro, "comentario"))}
          helperText={mensagensDeCampo(erro, "comentario")}
        />
        <Button type="submit" variant="contained" disabled={enviando}>
          Enviar avaliação
        </Button>
      </Stack>
    </Paper>
  );
}
