# Votação de jogos · SENAI

A página pública fica no GitHub Pages. O Google Apps Script apresenta a cédula, lê a coluna **Título Provisório do Jogo** da planilha privada do cadastro e registra os votos nas propriedades do projeto. O navegador recebe somente títulos, identificadores e, após o encerramento, os totais.

## Publicação

1. Publique `main` com a pasta `/docs` como origem do GitHub Pages.
2. Crie um projeto do Google Apps Script na conta da planilha. Nas configurações do projeto, habilite o arquivo de manifesto. Copie `apps-script/Code.gs` e `apps-script/appsscript.json` e preencha `SHEET_ID` no editor do Google. O manifesto habilita o serviço avançado do Sheets com permissão de leitura.
3. Implante o script como aplicativo da Web, com execução como proprietário e acesso por qualquer pessoa. Autorize o acesso à planilha pela sua própria conta.
4. Coloque a URL `/exec` da implantação em `docs/config.js` e publique a alteração no GitHub.

## Votação e apuração

- O formulário de cadastro alimenta a lista de títulos. Títulos iguais, ignorando maiúsculas e espaços extras, aparecem uma vez.
- O limite usa um identificador salvo pelo navegador. Em computadores compartilhados, use navegadores ou perfis separados. Esse limite não autentica a identidade de quem vota.
- Para encerrar e divulgar a apuração, abra **Project Settings → Script Properties** no Apps Script. Adicione a propriedade `encerrada` com o valor `sim` e salve. A página mostra o vencedor ou informa o empate. Os votos ficam vinculados à grafia do título no momento em que são registrados.
