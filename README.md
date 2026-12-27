# ORVHAL — Expedições dos Primordiais

RPG de ação local ambientado em Veyr, uma cidade de caçadores que guarda portais para fendas dimensionais. A versão em avaliação é **0.5.0 — Expedições dos Primordiais**, com navios, duas ilhas, a Presidência da Associação e baú de conta. A tag `v0.2.0` identifica a fundação publicada.

## Executar

Requer Python 3 para servir o jogo. Execute a partir da raiz do checkout.

```sh
npm run dev
```

Abra a raiz do servidor local na porta 3000. A página `/legacy/original.html` abre o backup funcional da versão fornecida. Sirva cada versão em origens distintas se quiser experimentar os dois salvamentos separadamente.

Use **WASD**, as setas ou toque e arraste na área de jogo. **E** fala com um NPC próximo em Veyr. Em combate, **1** ou **Espaço** ataca, **2–8** ativam habilidades, **E** ativa a suprema da classe, **9** usa poção e **0** alterna o piloto automático. A barra inferior também funciona por toque.

Comece em **Fendas → E · Cripta**. A Cripta tem três ondas de esqueletos e o Rei Ossário. A conclusão registra XP, saque e progresso de rank e devolve o caçador a Veyr.

## Testar

Requer Node.js 22+ e um Chromium compatível. O servidor de testes usa uma porta local efêmera.

```sh
npm ci
npm test
npm run test:campanha
CHROMIUM_PATH=/usr/bin/chromium npm run test:browser
```

Em máquinas sem Chromium do sistema, execute `npx playwright install chromium` e rode `npm run test:browser` sem `CHROMIUM_PATH`. As capturas do navegador vão para `artifacts/`.

## Desenvolvimento

- [Expedições dos Primordiais 0.5.0](docs/EXPEDICOES-DOS-PRIMORDIAIS.md)
- [A Era dos Caçadores 0.3.2](docs/ERA-DOS-CACADORES.md)
- [Mundo e expedições 0.3.1](docs/MUNDO.md)
- [Auditoria e arquitetura](docs/AUDITORIA.md)
- [Changelog](CHANGELOG.md)
- [Créditos dos assets](assets/CREDITOS.md)
- [Backup original](legacy/original.html)

A tela inicial oferece três personagens locais para visitantes. O login habilita três slots da conta e o baú compartilhado. A prévia usa a mesma API. Para desenvolvimento local e configuração de e-mail, consulte [Contas do Orvhal](docs/CONTAS.md). O ícone de edição fica no fim da barra de habilidades, e Esc abre o menu para trocar personagem ou acessar áudio e vídeo. Esc também fecha uma janela aberta.
