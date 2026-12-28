// Entrega cada pedido ao Worker que serve o site
const endereco = {
  fetch(pedido, env) {
    return env.SITE.fetch(pedido);
  },
};

export default endereco;
