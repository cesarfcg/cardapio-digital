import { useState } from "react";
import { Button, Link, Stack, TextField } from "@mui/material";
import { Link as RouterLink, Navigate, useNavigate } from "react-router-dom";
import { CartaoFormulario } from "../../components/CartaoFormulario";
import { Erro } from "../../components/PageFeedback";
import { useAuth } from "../../contexts/AuthContext";

export function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function enviar(evento) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
      navegar("/");
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <CartaoFormulario titulo="Entrar">
      <Stack component="form" spacing={2} onSubmit={enviar}>
        {erro && <Erro erro={erro} />}
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
          required
        />
        <TextField
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
          required
        />
        <Button type="submit" variant="contained" disabled={enviando}>
          Entrar
        </Button>
        <Link component={RouterLink} to="/cadastro">
          Criar uma conta
        </Link>
      </Stack>
    </CartaoFormulario>
  );
}
