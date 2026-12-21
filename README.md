# Sem Spam de Resgate (Kick e Twitch)

Extensão para Firefox, Chrome, Edge, Brave e Opera que esconde do chat da **Kick** e da **Twitch** o spam de resgates de pontos do canal, como:

```
fulano resgatou Bônus +15% XP PokeIdle
```

Site: **https://icl00ud.github.io/sem-spam-de-resgate/**

## Como instalar

### Firefox
Instale pela loja oficial da Mozilla: [addons.mozilla.org/firefox/addon/sem-spam-de-resgate](https://addons.mozilla.org/pt-BR/firefox/addon/sem-spam-de-resgate/) (a página fica no ar assim que a revisão da Mozilla terminar).

### Chrome, Brave, Edge, Opera e outros navegadores Chromium (instalação manual, grátis)

1. Vá em **[Releases](../../releases/latest)** e baixe o arquivo `sem-spam-de-resgate-<versão>.zip`.
2. Descompacte o zip numa pasta que você **não vai apagar** (por exemplo, `Documentos/sem-spam-de-resgate`). O navegador carrega a extensão direto dessa pasta.
3. Abra a página de extensões:
   - Chrome: `chrome://extensions`
   - Brave: `brave://extensions`
   - Edge: `edge://extensions`
   - Opera: `opera://extensions`
4. Ligue o **Modo do desenvolvedor** (canto superior direito no Chrome; no Edge fica na barra lateral).
5. Clique em **Carregar sem compactação** (*Load unpacked*) e escolha a pasta que você descompactou (a que tem o arquivo `manifest.json` dentro).
6. Pronto! Fixe o ícone da extensão na barra (ícone de quebra-cabeça → alfinete) para trocar o modo quando quiser.

> O Chrome pode mostrar um aviso sobre extensões em modo de desenvolvedor ao abrir. É normal para extensões instaladas fora da loja; basta fechar o aviso.

### Como atualizar (instalação manual)
Baixe o zip novo em Releases, substitua os arquivos da pasta pelos novos e clique no botão de recarregar (↻) da extensão em `chrome://extensions`.

## Como funciona

Cada resgate que aparece no chat passa por uma regra simples:

1. **Sempre é lixo:** recompensas de XP, bônus, boost, porcentagem ("+15%") ou de jogos *idle* (PokeIdle e afins).
2. **Aprende sozinho:** se a mesma recompensa é resgatada por 3 pessoas diferentes (ou 5 vezes) em 60 segundos, ela vira spam e passa a ser escondida.
3. **Palavras extras:** você pode adicionar palavras no popup.

Resgates raros (pedir música, recado na tela etc.) continuam aparecendo.

No popup há três modos: **Só o spam de resgate** (padrão), **Todos os resgates** e **Nada (mostrar tudo)**.

## Privacidade

A extensão não coleta, envia nem guarda dados de ninguém. Tudo roda localmente no seu navegador. Ela só pede a permissão `storage` para lembrar suas opções.

## Desenvolvimento

```
npm test        # testes da regra de spam
npm run build   # gera dist/sem-spam-de-resgate-<versão>.zip
```

Para testar localmente no Chrome: `chrome://extensions` → ativar *Modo do desenvolvedor* → *Carregar sem compactação* → escolher a pasta `src/`.
No Firefox: `about:debugging#/runtime/this-firefox` → *Carregar extensão temporária* → escolher `src/manifest.json`.
