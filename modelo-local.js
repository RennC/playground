// Roda na nossa cópia do playground, antes dos scripts dela.
// A extensão Teachable Machine transforma o texto colado no bloco "use model" em
// "https://storage.googleapis.com/tm-model/" + texto + "/" e depois pede model.json, metadata.json e
// model.weights.bin. Quando o texto é o link do "Export Model" do Treinador, este script troca o
// endereço montado pelo endereço real do arquivo. Códigos curtos do Teachable Machine seguem para a rede.
(() => {
  const PREFIX = 'https://storage.googleapis.com/tm-model/';
  const original = window.fetch;

  // Devolve o endereço real do arquivo pedido, ou null quando o pedido não é de um link nosso.
  const resolve = requestUrl => {
    if (typeof requestUrl !== 'string' || !requestUrl.startsWith(PREFIX)) return null;
    const pasted = requestUrl.slice(PREFIX.length).split('?')[0].replace(/^(?:%20|\s)+/, '');
    const match = /^(https?):\/+(.+)$/i.exec(pasted);
    if (!match) return null;
    // Barras duplas, espaços sobrando, "./" (o TF.js pede "./model.weights.bin") e o arquivo repetido no fim
    // do link colado não contam.
    const parts = match[2].split('/').filter(part => !['', '.'].includes(part.replace(/%20/gi, ' ').trim()));
    const file = parts.pop();
    if (/^model\.json$|^metadata\.json$/i.test(parts.at(-1) ?? '')) parts.pop();
    return `${match[1].toLowerCase()}://${parts.join('/')}/${file}`;
  };

  window.__resolveModelUrl = resolve;
  window.fetch = (input, options) => {
    const resolved = resolve(typeof input === 'string' ? input : input?.url);
    return original.call(window, resolved ?? input, options);
  };
})();
