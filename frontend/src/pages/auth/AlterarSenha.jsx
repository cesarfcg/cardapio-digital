import { useState } from "react";
import { Alert, Button, Stack, TextField } from "@mui/material";
import { CartaoFormulario } from "../../components/CartaoFormulario";
import { Erro, mensagensDeCampo } from "../../components/PageFeedback";
import { alterarSenha } from "../../services/authService";

export function AlterarSenha() {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState(null);
  const [sucesso, setSucesso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    setErro(null);
    setSucesso(false);
    if (novaSenha !== confirmacao) {
      setErro({
        status: 400,
        dados: { detail: "A confirmação da nova senha não corresponde." },
      });
      return;
    }
    setEnviando(true);
    try {
      await alterarSenha(senhaAtual, novaSenha);
      setSucesso(true);
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmacao("");
    } catch (falha) {
      setErro(falha);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <CartaoFormulario titulo="Alterar senha">
      <Stack component="form" spacing={2} onSubmit={enviar}>
        {erro && <Erro erro={erro} />}
        {sucesso && <Alert severity="success">Senha alterada.</Alert>}
        <TextField
          label="Senha atual"
          type="password"
          value={senhaAtual}
          onChange={(evento) => setSenhaAtual(evento.target.value)}
          error={Boolean(mensagensDeCampo(erro, "senha_atual"))}
          helperText={mensagensDeCampo(erro, "senha_atual")}
          required
        />
        <TextField
          label="Nova senha"
          type="password"
          value={novaSenha}
          onChange={(evento) => setNovaSenha(evento.target.value)}
          error={Boolean(mensagensDeCampo(erro, "nova_senha"))}
          helperText={mensagensDeCampo(erro, "nova_senha")}
          required
        />
        <TextField
          label="Confirme a nova senha"
          type="password"
          value={confirmacao}
          onChange={(evento) => setConfirmacao(evento.target.value)}
          required
        />
        <Button type="submit" variant="contained" disabled={enviando}>
          Atualizar senha
        </Button>
      </Stack>
    </CartaoFormulario>
  );
}
