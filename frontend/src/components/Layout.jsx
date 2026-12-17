import { AppBar, Box, Button, Container, Toolbar, Typography } from "@mui/material";
import { Link as RouterLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { Erro } from "./PageFeedback";
import LogoutIcon from "@mui/icons-material/Logout";

export function Layout() {
  const { usuario, sair, erroInicial, carregarUsuario } = useAuth();
  const { quantidadeTotal } = useCart();
  const navegar = useNavigate();

  function encerrarSessao() {
    sair();
    navegar("/");
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ gap: 1, flexWrap: "wrap" }}>
          <Typography
            component={RouterLink}
            to="/"
            variant="h6"
            sx={{ color: "inherit", textDecoration: "none", flexGrow: 1 }}>
            Cardápio Digital
          </Typography>
          {usuario?.is_staff ? (
            <>
              <Button color="inherit" component={RouterLink} to="/cozinha">
                Cozinha
              </Button>
              <Button color="inherit" component={RouterLink} to="/admin/pedidos">
                Pedidos
              </Button>
              <Button color="inherit" component={RouterLink} to="/admin/produtos">
                Produtos
              </Button>
              <Button color="inherit" component={RouterLink} to="/admin/categorias">
                Categorias
              </Button>
            </>
          ) : usuario ? (
            <>
              <Button color="inherit" component={RouterLink} to="/sacola">
                Sacola ({quantidadeTotal})
              </Button>
              <Button color="inherit" component={RouterLink} to="/meus-pedidos">
                Meus pedidos
              </Button>
            </>
          ) : null}
          {usuario ? (
            <>
              <Button color="inherit" component={RouterLink} to="/perfil">
                Perfil
              </Button>
              <Button color="error" variant="contained" onClick={encerrarSessao}>
                <LogoutIcon sx={{ mr: 1 }} />
                Sair
              </Button>
            </>
          ) : (
            <>
              <Button color="inherit" component={RouterLink} to="/login">
                Entrar
              </Button>
              <Button color="inherit" component={RouterLink} to="/cadastro">
                Criar conta
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {erroInicial && <Erro erro={erroInicial} tentarNovamente={carregarUsuario} />}
        <Box component="main">
          <Outlet />
        </Box>
      </Container>
    </>
  );
}
