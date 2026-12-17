import { useState } from "react";
import { Button, Stack, TextField } from "@mui/material";
import { Navigate, useNavigate } from "react-router-dom";
import { CartaoFormulario } from "../../components/CartaoFormulario";
import { Erro, mensagensDeCampo } from "../../components/PageFeedback";
import { useAuth } from "../../contexts/AuthContext";
import { cadastrarUsuario } from "../../services/authService";

export function Cadastro() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const [formulario, setFormulario] = useState({ nome: "", email: "", senha: "" });
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await cadastrarUsuario(formulario);
      await entrar(formulario.email, formulario.senha);
      navegar("/");
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <CartaoFormulario titulo="Criar conta">
      <Stack component="form" spacing={2} onSubmit={enviar}>
        {erro && <Erro erro={erro} />}
        <TextField
          label="Nome"
          value={formulario.nome}
          onChange={(evento) => alterar("nome", evento.target.value)}
          error={Boolean(mensagensDeCampo(erro, "nome"))}
          helperText={mensagensDeCampo(erro, "nome")}
          required
        />
        <TextField
          label="E-mail"
          type="email"
          value={formulario.email}
          onChange={(evento) => alterar("email", evento.target.value)}
          error={Boolean(mensagensDeCampo(erro, "email"))}
          helperText={mensagensDeCampo(erro, "email")}
          required
        />
        <TextField
          label="Senha"
          type="password"
          value={formulario.senha}
          onChange={(evento) => alterar("senha", evento.target.value)}
          error={Boolean(mensagensDeCampo(erro, "senha"))}
          helperText={mensagensDeCampo(erro, "senha")}
          required
        />
        <Button type="submit" variant="contained" disabled={enviando}>
          Criar conta
        </Button>
      </Stack>
    </CartaoFormulario>
  );
}
