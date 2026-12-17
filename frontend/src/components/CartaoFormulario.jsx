import { Paper, Stack, Typography } from "@mui/material";

export function CartaoFormulario({ titulo, children }) {
  return (
    <Paper sx={{ maxWidth: 520, mx: "auto", p: { xs: 2, sm: 4 } }}>
      <Stack spacing={2}>
        <Typography variant="h4" component="h1">
          {titulo}
        </Typography>
        {children}
      </Stack>
    </Paper>
  );
}
