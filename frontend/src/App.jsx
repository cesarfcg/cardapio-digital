import { CssBaseline } from "@mui/material";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { Layout } from "./components/Layout";
import { RotaProtegida } from "./components/RotaProtegida";
import { Login } from "./pages/auth/Login";
import { Cadastro } from "./pages/auth/Cadastro";
import { Perfil } from "./pages/auth/Perfil";
import { AlterarSenha } from "./pages/auth/AlterarSenha";
import { Cardapio } from "./pages/Cardapio";
import { DetalheProduto } from "./pages/DetalheProduto";
import { Sacola } from "./pages/cliente/Sacola";
import { PedidoEnviado } from "./pages/cliente/PedidoEnviado";
import { MeusPedidos } from "./pages/cliente/MeusPedidos";
import { AcompanharPedido } from "./pages/cliente/AcompanharPedido";
import { AvaliarPedido } from "./pages/cliente/AvaliarPedido";
import { Cozinha } from "./pages/admin/Cozinha";
import { Pedidos } from "./pages/admin/Pedidos";
import { DetalhePedido } from "./pages/admin/DetalhePedido";
import { Produtos } from "./pages/admin/Produtos";
import { FormularioProduto } from "./pages/admin/FormularioProduto";
import { Categorias } from "./pages/admin/Categorias";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <CssBaseline />
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Cardapio />} />
              <Route path="produto/:id" element={<DetalheProduto />} />
              <Route path="login" element={<Login />} />
              <Route path="cadastro" element={<Cadastro />} />
              <Route element={<RotaProtegida />}>
                <Route path="sacola" element={<Sacola />} />
                <Route path="pedido-enviado" element={<PedidoEnviado />} />
                <Route path="meus-pedidos" element={<MeusPedidos />} />
                <Route path="pedidos/:id" element={<AcompanharPedido />} />
                <Route path="pedidos/:id/avaliar" element={<AvaliarPedido />} />
                <Route path="perfil" element={<Perfil />} />
                <Route path="perfil/senha" element={<AlterarSenha />} />
              </Route>
              <Route element={<RotaProtegida administrador />}>
                <Route path="cozinha" element={<Cozinha />} />
                <Route path="admin/pedidos" element={<Pedidos />} />
                <Route path="admin/pedidos/:id" element={<DetalhePedido />} />
                <Route path="admin/produtos" element={<Produtos />} />
                <Route path="admin/produtos/novo" element={<FormularioProduto />} />
                <Route path="admin/produtos/:id" element={<FormularioProduto />} />
                <Route path="admin/categorias" element={<Categorias />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
