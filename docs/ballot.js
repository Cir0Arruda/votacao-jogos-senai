const ballot = document.getElementById('ballot');
const storageKey = 'senai-jogos-voto-v1';
let device = '';

try {
  device = localStorage.getItem(storageKey) || '';
  if (!/^[a-f0-9]{32}$/.test(device)) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    device = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(storageKey, device);
  }
} catch {
  device = '';
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function message(title, body) {
  ballot.replaceChildren(element('h2', title), element('p', body));
}

function button(label, action) {
  const control = element('button', label);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

function load() {
  ballot.setAttribute('aria-busy', 'true');
  google.script.run.withSuccessHandler(render).withFailureHandler(unavailable).carregarCedula(device);
}

function unavailable() {
  ballot.removeAttribute('aria-busy');
  message('A cédula está indisponível', 'Houve um problema ao acessar a votação.');
  ballot.append(button('Tentar novamente', load));
}

function render(data) {
  ballot.removeAttribute('aria-busy');
  if (data.status === 'voted') {
    message('Voto registrado', `Você votou em ${data.title}. A apuração aparecerá aqui após o encerramento.`);
    ballot.append(button('Atualizar', load));
    return;
  }
  if (data.status === 'closed') {
    if (!data.total) {
      message('Votação encerrada', 'Nenhum voto foi registrado.');
      return;
    }
    const leaders = data.games.filter(game => game.votes === data.games[0].votes);
    message(leaders.length === 1 ? 'Jogo vencedor' : 'Empate em primeiro lugar', leaders.map(game => game.title).join(' · '));
    const list = element('ol', '', 'results');
    for (const game of data.games) {
      const row = element('li');
      row.append(element('span', game.title), element('strong', `${game.votes} ${game.votes === 1 ? 'voto' : 'votos'}`));
      list.append(row);
    }
    ballot.append(list);
    return;
  }
  if (data.status !== 'open') {
    unavailable();
    return;
  }
  if (!data.games.length) {
    message('Aguardando inscrições', 'Os títulos aparecem aqui assim que as equipes enviarem o formulário de cadastro.');
    ballot.append(button('Atualizar lista', load));
    return;
  }
  if (!device) {
    message('Abra a cédula em outra aba', 'Este navegador bloqueou o armazenamento necessário para registrar seu voto nesta janela.');
    return;
  }

  message('Em qual jogo você vota?', 'Selecione um jogo e confirme. Este navegador pode registrar um voto.');
  const form = element('form');
  const games = element('fieldset', '', 'games');
  games.append(element('legend', 'Jogos inscritos', 'visually-hidden'));
  for (const game of data.games) {
    const label = element('label', '', 'game');
    const choice = element('input');
    choice.type = 'radio';
    choice.name = 'game';
    choice.value = game.id;
    choice.required = true;
    label.append(choice, element('span', game.title));
    games.append(label);
  }
  const confirm = element('button', 'Confirmar meu voto');
  confirm.type = 'submit';
  const notice = element('p', '', 'notice');
  notice.setAttribute('role', 'status');
  form.append(games, confirm, notice);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const selection = new FormData(form).get('game');
    if (!selection) return;
    games.disabled = confirm.disabled = true;
    notice.textContent = 'Registrando seu voto…';
    const retry = () => {
      games.disabled = confirm.disabled = false;
      notice.textContent = 'O voto ainda não foi confirmado. Tente novamente.';
    };
    google.script.run.withFailureHandler(retry).withSuccessHandler(result => {
      if (result.status === 'stale') load();
      else if (result.status === 'voted' || result.status === 'closed') {
        render(result);
        ballot.querySelector('h2').setAttribute('tabindex', '-1');
        ballot.querySelector('h2').focus();
      } else retry();
    }).registrarVoto(device, selection);
  });
  ballot.append(form);
}

if (window.top !== window) {
  new ResizeObserver(() => {
    window.top.postMessage({ type: 'senai-cedula-height', height: ballot.offsetHeight + 12 }, 'https://cir0arruda.github.io');
  }).observe(ballot);
}

load();
