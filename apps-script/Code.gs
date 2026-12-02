const SHEET_ID = 'COLE_O_ID_DA_PLANILHA';
const RESPONSE_TAB_ID = 1425221427;
const TITLE_HEADER = 'Título Provisório do Jogo';
const SITE = 'https://cir0arruda.github.io/votacao-jogos-senai/';
const VOTE_PREFIX = 'voto:';
const CLOSED_KEY = 'encerrada';

function doGet() {
  return HtmlService.createHtmlOutput(`<!doctype html>
    <html lang="pt-BR"><head><base target="_top"><meta charset="utf-8">
    <title>Cédula · Votação de jogos SENAI</title>
    <link rel="stylesheet" href="${SITE}theme.css"></head>
    <body class="ballot-page"><main id="ballot" class="panel" aria-busy="true">
    <p role="status">Carregando os jogos inscritos…</p></main>
    <script src="${SITE}ballot.js" defer></script></body></html>`)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function carregarCedula(device) {
  const store = PropertiesService.getScriptProperties();
  if (store.getProperty(CLOSED_KEY)) return apuracao_(store);
  const previous = chaveDoVoto_(device);
  const vote = previous && store.getProperty(previous);
  if (vote) return { status: 'voted', title: JSON.parse(vote).title };
  return { status: 'open', games: inscritos_() };
}

function registrarVoto(device, gameId) {
  const key = chaveDoVoto_(device);
  if (!key || typeof gameId !== 'string' || !/^[a-f0-9]{32}$/.test(gameId)) {
    return { status: 'invalid' };
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return { status: 'busy' };
  try {
    const store = PropertiesService.getScriptProperties();
    const previous = store.getProperty(key);
    if (previous) return { status: 'voted', title: JSON.parse(previous).title };
    if (store.getProperty(CLOSED_KEY)) return apuracao_(store);

    const game = inscritos_().find(item => item.id === gameId);
    if (!game) return { status: 'stale' };
    store.setProperty(key, JSON.stringify(game));
    return { status: 'voted', title: game.title };
  } finally {
    lock.releaseLock();
  }
}

// Selecione esta função e clique em Executar no editor para publicar a apuração.
// Funções com sufixo _ não são acessíveis pelo navegador via google.script.run.
function encerrarVotacao_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const store = PropertiesService.getScriptProperties();
    if (!store.getProperty(CLOSED_KEY)) {
      store.setProperty(CLOSED_KEY, new Date().toISOString());
    }
    console.log(JSON.stringify(apuracao_(store)));
  } finally {
    lock.releaseLock();
  }
}

function inscritos_() {
  const source = SpreadsheetApp.openById(SHEET_ID).getSheetById(RESPONSE_TAB_ID);
  if (!source) throw new Error('A aba de respostas do Forms não foi localizada.');
  const headers = source.getRange(1, 1, 1, source.getLastColumn()).getDisplayValues()[0];
  const column = headers.indexOf(TITLE_HEADER) + 1;
  if (!column) throw new Error('A coluna de títulos dos jogos não foi localizada.');
  const lastRow = source.getLastRow();
  if (lastRow < 2) return [];

  const games = new Map();
  for (const [value] of source.getRange(2, column, lastRow - 1, 1).getDisplayValues()) {
    const title = value.normalize('NFKC').replace(/\s+/g, ' ').trim();
    if (!title) continue;
    const id = hash_(title.toLocaleLowerCase('pt-BR')).slice(0, 32);
    if (!games.has(id)) games.set(id, { id, title });
  }
  return [...games.values()].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
}

function apuracao_(store) {
  const totals = new Map();
  for (const [key, value] of Object.entries(store.getProperties())) {
    if (!key.startsWith(VOTE_PREFIX)) continue;
    const { id, title } = JSON.parse(value);
    if (!totals.has(id)) totals.set(id, { id, title, votes: 0 });
    totals.get(id).votes += 1;
  }
  const games = [...totals.values()].sort((a, b) => b.votes - a.votes || a.title.localeCompare(b.title, 'pt-BR'));
  return { status: 'closed', games, total: games.reduce((total, game) => total + game.votes, 0) };
}

function chaveDoVoto_(device) {
  if (typeof device !== 'string' || !/^[a-f0-9]{32}$/.test(device)) return null;
  return VOTE_PREFIX + hash_(device);
}

function hash_(text) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)
    .map(byte => (byte & 255).toString(16).padStart(2, '0')).join('');
}
