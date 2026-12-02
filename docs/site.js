const endpoint = window.VOTACAO_URL;
if (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
  const frame = document.getElementById('frame');
  const direct = document.getElementById('direct');
  document.getElementById('connection').hidden = true;
  frame.src = endpoint;
  frame.hidden = false;
  direct.href = endpoint;
  direct.hidden = false;

  window.addEventListener('message', event => {
    if (!/^https:\/\/[\w-]+\.googleusercontent\.com$/.test(event.origin) ||
        event.data?.type !== 'senai-cedula-height' || !Number.isFinite(event.data.height)) return;
    try {
      let source = event.source;
      while (source && source !== source.parent && source !== frame.contentWindow) source = source.parent;
      if (source === frame.contentWindow) {
        frame.style.height = `${Math.max(210, Math.min(4000, event.data.height))}px`;
      }
    } catch {
      // A altura padrão mantém a cédula utilizável caso o navegador isole o frame.
    }
  });
}
