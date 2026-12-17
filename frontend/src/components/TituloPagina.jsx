import { Typography } from "@mui/material";

export function TituloPagina({ children }) {
  return (
    <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
      {children}
    </Typography>
  );
}
