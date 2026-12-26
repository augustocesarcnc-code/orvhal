# Auditoria da fundação 0.2

O arquivo recebido, `base oficial orvhal.html`, contém toda a aplicação e 60 imagens PNG embutidas. O backup em [legacy/original.html](../legacy/original.html) é byte a byte idêntico ao anexo. SHA-256 `d69517d84bb3a55f722f8a23fd65b1c302353d8b8b35ec911621d4f594e1b5b5`.

## Inventário técnico

| Área | Diagnóstico da base | Tratamento na 0.2 |
| --- | --- | --- |
| Arquitetura | Um script misturava dados, Canvas, DOM, estado, entrada, áudio, física, progressão, persistência e conteúdo. | HTML, CSS, sprites e módulos ES separados. Catálogos independentes e inicialização explícita no núcleo. |
| Entrada e usabilidade | Teclas de movimento eram registradas antes de verificar foco em um campo de texto. Repetição podia alternar menus e modo automático. A barra ultrapassava a altura em desktop e a navegação cobria o cenário em telas estreitas. | Controle de foco e cancelamento de ponteiro, higiene de entrada nas transições, foco visível e ajustes responsivos da barra. |
| Combate | Inimigos derrotados podiam resolver ataques antes da remoção. A habilidade Segunda chance era checada antes do golpe daquele quadro. Barreira exibia número de dano em ataque bloqueado. | Ordem corrigida e sistemas de inimigos e chefes separados. Mantidos alcance direcional, congelamento, fúria, suprema, poções e recompensas. |
| Animação e equipamentos | O aliado Rovan referenciava cabelo ausente. Oito direções tinham quatro linhas de sprites, com deformação em diagonais. Equipamentos em camadas têm ordem majoritariamente fixa, armas divididas em frente e fundo e acessórios sem representação no corpo. | Corrigida a referência de cabelo. Camadas, ícones, joias, forja e atributos preservados. Ancoragem direcional, mãos/pivôs e novos sprites pertencem à 0.4. |
| Inventário e economia | Atributos por material e raridade compartilhavam a mesma escala. Compra/venda não têm busca, comparação ou proteção de venda. Forja cresce linearmente em atributos e custo. | Compatibilidade preservada. Equipar, remover, melhorar, comprar, vender e engastar continuam locais. Economia e proteção de venda serão revistas nas etapas próprias. |
| Progressão e balanceamento | Rank combina nível, abates, fendas e forja, porém as metas crescem rapidamente. As fendas usam multiplicadores de HP/dano e alternam poucos padrões de boss. Classes têm bônus assimétricos, sem árvore de especializações. | Fórmulas e acesso às fendas preservados para manter o progresso. XP das mortes e das expedições reutilizam a mesma rotina. Ainda faltam playtests de curva, classes e recompensas. |
| Mundo, IA e conteúdo | Veyr tem NPCs fixos e interações por distância. As dez fendas variam paleta, inimigos, multiplicador e chefe, mantendo o mesmo ciclo de ondas. IA persegue e ataca, sem navegação, patrulha ou fases de boss. Expedições usam relógio local. | Cenários e fronteiras dos sistemas preservados. Veyr expandida, objetivos distintos e encontros narrativos ficam para a 0.7–0.8. |
| Guilda, chat e grupo | Chat Mundo/Guilda contém respostas predefinidas. Grupo é formado por companheiros de IA. Bônus da guilda e expedições são estado local. | Canais identificados como NPC e modo local explicitado ao iniciar. Nenhum serviço multiplayer. |
| Áudio | Web Audio sintetiza a trilha curta e efeitos legados, com volumes separados. Não há arquivos de áudio. | Áudio existente isolado em módulo e preservado. |
| Desempenho | Recriava texto de recarga todo quadro e havia alocação de arrays por quadro, composição em Canvas, gradientes e filtros de sprites. Prévia de personagem dependia de um temporizador. | Escritas de texto somente quando o rótulo muda, timers de recarga atualizados no próprio array e sprites aguardados antes do primeiro render. Fundos e tonalizações continuam em cache. Gradientes, partículas e animações precisam de perfil em hardware-alvo. |
| Salvamento | Estado sem versão, mesclagem rasa, falhas de gravação silenciosas e migração antiga quebrava com chaves inesperadas. Digitar um nome podia marcar criação como concluída após recarregar. | Versão 1 no mesmo armazenamento de origem, migração de slots legados, validação de campos, erros visíveis e proteção contra sobrescrita de registros ilegíveis ou mais recentes. |
| Assets e dependências | PNGs LPC embutidos com crédito agregado sem caminho e licença individuais. Sem dependência de rede durante o jogo. | PNGs extraídos sem alterar bytes. Créditos preservados na interface e registrados em [assets/CREDITOS.md](../assets/CREDITOS.md). Playwright é dependência de teste. |

## Arquitetura

- Entrada em `index.html` → `core.js`. O núcleo aguarda os sprites e dirige atualização, efeitos e desenho.
- `input.js`, `runtime.js`, `player.js` e `characters.js` concentram comandos locais, estado transitório, atributos e aparência.
- `canvas.js`, `renderer.js`, `maps.js`, `animation.js`, `effects.js` e `assets.js` tratam desenho, cenário, composição e cache.
- `combat.js`, `skills.js`, `enemies.js`, `bosses.js` e `ai.js` tratam resolução de combate, habilidades, ataques e piloto automático.
- `dungeons.js`, `npcs.js`, `quests.js`, `progression.js`, `guilds.js` e `party.js` preservam o conteúdo de Veyr e a aventura local.
- `equipment.js`, `inventory.js`, `economy.js` e `catalogs.js` tratam equipamentos, inventário, materiais, joias, recompensas e catálogo.
- `interface.js`, `dom.js`, `configuration.js` e `audio.js` tratam HUD, menus, preferências e Web Audio.
- `save.js` contém migração e persistência de progresso. O navegador vincula LocalStorage a esquema, host e porta. Um save do HTML original em outra origem precisa ser copiado pelo jogador para reaparecer na versão modular.

O jogo continua em JavaScript com módulos ES e Canvas 2D. Vite pode entrar quando o volume de assets exigir empacotamento e recarga avançada. TypeScript vale reavaliar quando os contratos de estado e conteúdo se estabilizarem. Phaser resolveria partes de cena e entrada já implementadas, com custo de migração. PixiJS é candidato se o perfil justificar um renderer GPU com batching de sprites. Three.js cabe em um protótipo 2.5D/3D do Character Studio. O cenário atual não exige uma engine 3D.

O estado transitório e as chamadas entre jogo e interface ainda compartilham a execução no navegador. A próxima fronteira técnica para multiplayer é separar comandos do jogador, simulação e eventos da interface, e então mover a autoridade de inventário, economia, combate e XP para um servidor. O save local serve à campanha local.

## Validação e roadmap

A suite de regressão usa Node e Playwright com Chromium. Inclui criação, migração, forja/equipamento, foco de chat, resolução de dano e o ciclo da Cripta E com três ondas, chefe, loot, retorno e recarga da página. O cenário automatizado da Cripta usa atributos de teste e passos controlados para repetir as mesmas condições. As capturas de Veyr, do inventário móvel em 390 × 844 e da Cripta em Chromium são geradas na pasta `artifacts/`.

**0.3** redesign do HUD, menus, inventário e Sistema. **0.4** Character Studio, equipamentos e animação. **0.5** combate e IA. **0.6** Despertar, habilidades e especializações. **0.7** Veyr, fendas, chefes e narrativa. **0.8** economia, missões, guildas e expedições. **0.9** infraestrutura, perfil de desempenho e preparação multiplayer. **1.0** testes ampliados, polimento e documentação. A meta de 60 FPS em hardware intermediário exige perfil num equipamento-alvo.
