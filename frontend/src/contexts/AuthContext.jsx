import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { autenticarUsuario, encerrarSessao, obterUsuario } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(Boolean(localStorage.getItem("access")));
  const [erroInicial, setErroInicial] = useState(null);

  async function carregarUsuario() {
    setCarregando(true);
    setErroInicial(null);
    try {
      setUsuario(await obterUsuario());
    } catch (erro) {
      setErroInicial(erro);
      setUsuario(null);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (localStorage.getItem("access")) {
      carregarUsuario();
    }
  }, []);

  async function entrar(username, senha) {
    await autenticarUsuario({ username, password: senha });
    const usuarioAtual = await obterUsuario();
    setUsuario(usuarioAtual);
    setErroInicial(null);
    return usuarioAtual;
  }

  function sair() {
    encerrarSessao();
    setUsuario(null);
    setErroInicial(null);
  }

  const valor = useMemo(
    () => ({
      usuario,
      carregando,
      erroInicial,
      carregarUsuario,
      entrar,
      sair,
      atualizarUsuario: setUsuario,
    }),
    [usuario, carregando, erroInicial],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

// um Provider guarda o estado e um hook (useAuth) o expõe para toda a árvore
