import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const CHAVE_SACOLA = "cardapio-sacola";

function lerSacola() {
  const salva = localStorage.getItem(CHAVE_SACOLA);
  return salva ? JSON.parse(salva) : [];
}

export function CartProvider({ children }) {
  const [itens, setItens] = useState(lerSacola);

  useEffect(() => {
    localStorage.setItem(CHAVE_SACOLA, JSON.stringify(itens));
  }, [itens]);

  function adicionar(produto, quantidade = 1) {
    setItens((atuais) => {
      const existente = atuais.find((item) => item.produto.id === produto.id);
      if (existente) {
        return atuais.map((item) =>
          item.produto.id === produto.id
            ? {
                ...item,
                produto,
                quantidade: Math.min(20, item.quantidade + quantidade),
              }
            : item,
        );
      }
      return [...atuais, { produto, quantidade: Math.min(20, quantidade) }];
    });
  }

  function alterarQuantidade(id, quantidade) {
    setItens((atuais) =>
      atuais.map((item) =>
        item.produto.id === id ? { ...item, quantidade: Math.max(1, Math.min(20, quantidade)) } : item,
      ),
    );
  }

  function remover(id) {
    setItens((atuais) => atuais.filter((item) => item.produto.id !== id));
  }

  function limpar() {
    setItens([]);
  }

  const quantidadeTotal = itens.reduce((total, item) => total + item.quantidade, 0);
  const valor = useMemo(
    () => ({
      itens,
      quantidadeTotal,
      adicionar,
      alterarQuantidade,
      remover,
      limpar,
    }),
    [itens, quantidadeTotal],
  );

  return <CartContext.Provider value={valor}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
