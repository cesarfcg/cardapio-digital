import { Alert, Box, Button, CircularProgress } from "@mui/material";
import { mensagemDeErro } from "../api/client";

export function Carregando() {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
      <CircularProgress />
    </Box>
  );
}

export function Erro({ erro, tentarNovamente }) {
  return (
    <Alert
      severity="error"
      action={
        tentarNovamente ? (
          <Button color="inherit" size="small" onClick={tentarNovamente}>
            Tentar de novo
          </Button>
        ) : null
      }
      sx={{ my: 2 }}>
      {mensagemDeErro(erro)}
    </Alert>
  );
}

export function mensagensDeCampo(erro, campo) {
  const valor = erro?.dados?.[campo];
  if (!valor) return "";
  return Array.isArray(valor) ? valor.join(" ") : String(valor);
}
