// Roda na nossa cópia do playground, antes dos scripts dela.
// Quando o bloco "use model" recebe a palavra "modelo", entrega o modelo enviado pelo Treinador
// (guardado no navegador por public/playground.js), sem consultar a internet.
(() => {
  // A extensão Teachable Machine monta este endereço a partir do texto do bloco.
  const PREFIX = 'https://storage.googleapis.com/tm-model/modelo/';
  const original = window.fetch;
  // Respeita o botão "Parar animações" do Treinador (mesmo endereço).
  try {
    if (window.localStorage?.getItem('zoom-calm') === '1') document.documentElement.classList.add('calm');
  } catch { /* sem armazenamento: mantém as animações */ }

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

  // Aviso curto dizendo o próximo passo. Depois de fechado, só volta com um modelo novo.
  let dismissed = null;
  const show = async () => {
    const saved = await read();
    document.getElementById('modelo-local')?.remove();
    const version = saved?.metadata.timeStamp ?? '';
    if (version === dismissed) return;
    // Aberto pelo Treinador, o projeto inicial já vem com os blocos montados.
    const ready = window.location.search.includes('comecar.sb3');
    if (!saved && !ready) return;
    const panel = document.createElement('div');
    panel.id = 'modelo-local';
    panel.setAttribute('role', 'status');
    panel.style.cssText = 'position:fixed;z-index:99999;left:72px;bottom:12px;'
      // Deixa livre o botão de extensões, no canto inferior esquerdo.
      + 'max-width:min(460px,calc(100vw - 88px));display:flex;flex-wrap:wrap;gap:12px;align-items:center;'
      + 'background:#fff;color:#1a1d20;border:4px solid #00679e;border-top:10px solid #b2d235;border-radius:18px;padding:14px 18px;'
      + 'font:600 18px/1.5 system-ui,sans-serif;box-shadow:0 6px 24px #0004';
    const text = document.createElement('span');
    if (!saved) text.textContent = 'Ainda não chegou nenhum modelo. Volte ao Treinador e toque em Enviar para o playground.';
    else if (ready) text.textContent = `🎉 Seu modelo "${saved.name}" está pronto! Clique na bandeira verde para testar.`;
    else text.textContent = `Seu modelo "${saved.name}" está pronto! Abra Teachable Machine e use o bloco usar o modelo.`;
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Entendi';
    close.style.cssText = 'min-height:48px;padding:0 22px;border:0;border-radius:999px;background:#00679e;'
      + 'color:#fff;font:700 17px system-ui,sans-serif;cursor:pointer';
    close.onclick = () => {
      dismissed = version;
      panel.remove();
    };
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
