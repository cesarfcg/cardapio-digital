import { useState } from "react";
import { Alert, Button, Link, Stack, TextField, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { CartaoFormulario } from "../../components/CartaoFormulario";
import { Erro, mensagensDeCampo } from "../../components/PageFeedback";
import { useAuth } from "../../contexts/AuthContext";
import { atualizarPerfil } from "../../services/authService";

export function Perfil() {
  const { usuario, atualizarUsuario } = useAuth();
  const [nome, setNome] = useState(usuario.nome);
  const [erro, setErro] = useState(null);
  const [salvo, setSalvo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    setErro(null);
    setSalvo(false);
    setEnviando(true);
    try {
      const atualizado = await atualizarPerfil(nome);
      atualizarUsuario(atualizado);
      setSalvo(true);
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <CartaoFormulario titulo="Meu perfil">
      <Typography>E-mail: {usuario.email}</Typography>
      <Stack component="form" spacing={2} onSubmit={enviar}>
        {erro && <Erro erro={erro} />}
        {salvo && <Alert severity="success">Perfil atualizado.</Alert>}
        <TextField
          label="Nome"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          error={Boolean(mensagensDeCampo(erro, "nome"))}
          helperText={mensagensDeCampo(erro, "nome")}
          required
        />
        <Button type="submit" variant="contained" disabled={enviando}>
          Salvar nome
        </Button>
      </Stack>
      <Link component={RouterLink} to="/perfil/senha">
        Alterar senha
      </Link>
    </CartaoFormulario>
  );
}
