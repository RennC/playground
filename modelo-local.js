// Roda na nossa cópia do playground, antes dos scripts dela.
// Quando o bloco "use model" recebe a palavra "modelo", entrega o modelo enviado pelo Treinador
// (guardado no navegador por public/playground.js), sem consultar a internet.
(() => {
  // A extensão Teachable Machine monta este endereço a partir do texto do bloco.
  const PREFIX = 'https://storage.googleapis.com/tm-model/modelo/';
  const original = window.fetch;

  const read = () => new Promise((resolve, reject) => {
    const req = indexedDB.open('treinador-playground', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('modelo');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const get = db.transaction('modelo').objectStore('modelo').get('atual');
      get.onsuccess = () => { db.close(); resolve(get.result); };
      get.onerror = () => { db.close(); reject(get.error); };
    };
  });

  const answer = async url => {
    const saved = await read();
    const name = url.split('?')[0].split('/').pop();
    let body = null;
    if (saved && name === 'model.json') body = JSON.stringify(saved.model);
    if (saved && name === 'metadata.json') body = JSON.stringify(saved.metadata);
    if (saved && name === 'model.weights.bin') body = Uint8Array.from(atob(saved.weights), c => c.charCodeAt(0));
    return new Response(body, { status: body === null ? 404 : 200 });
  };

  window.fetch = (input, options) => (typeof input === 'string' && input.startsWith(PREFIX)
    ? answer(input)
    : original.call(window, input, options));

  // Aviso com o nome do modelo recebido e o que escrever no bloco.
  const show = async () => {
    const saved = await read();
    document.getElementById('modelo-local')?.remove();
    if (!saved) return;
    const panel = document.createElement('div');
    panel.id = 'modelo-local';
    panel.style.cssText = 'position:fixed;z-index:99999;left:72px;bottom:12px;'
      // Deixa livre o botão de extensões, no canto inferior esquerdo.
      + 'max-width:min(380px,calc(100vw - 88px));display:flex;gap:12px;align-items:center;background:white;color:black;'
      + 'border:3px solid #007ec2;border-radius:12px;padding:10px 14px;font:14px sans-serif;box-shadow:0 6px 24px #0004';
    const text = document.createElement('span');
    const labels = saved.metadata.labels ?? [];
    text.textContent = `Modelo "${saved.name}" pronto (${labels.join(', ')}). `
      + 'Adicione a extensão Teachable Machine e escreva modelo no bloco use model.';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Fechar';
    close.onclick = () => panel.remove();
    panel.append(text, close);
    document.body.append(panel);
  };

  // O playground monta a tela depois de carregar; o aviso entra em seguida.
  window.addEventListener('load', () => show().catch(error => console.warn('Modelo local indisponível:', error)));
  // Um modelo enviado com o playground já aberto atualiza o aviso quando a aba volta a aparecer.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) show().catch(() => {});
  });
})();
