# Orvhal 0.5 · Expedições dos Primordiais

## Rotas e operações

A central **Expedições → Rotas do continente** e as caravanas físicas levam a Kaelthor, Aetheris e Valdrak. Cada cidade tem arte, malha de navegação e comerciantes próprios. Kaelthor vende equipamentos da Legião. Aetheris oferece catalisadores e o ateliê de relíquias. Valdrak tem mercado, cofre e o cais da Capitã Yara.

Por dentro da Associação, Vessa guarda a passagem para o salão do presidente Odran Veyl. O presidente liga a campanha a duas convocações sucessivas. A primeira identifica quem observa os caçadores desde o outro lado das Fendas. O relatório de Nharok abre a investigação de Vortharys. A leitura da convocação, a negociação de formação e a confirmação de risco ocorrem antes de partir.

| Operação | Acesso | Ameaça | Retorno base |
| --- | --- | --- | --- |
| Raiz Profunda | Nível 8 e rank D | Kharum combina pisadas com raízes que desaceleram o caçador. Cura remove o efeito | 185 ouro, 3 essências, 430 XP e chance de despojo |
| Coroa de Cinzas | Nível 29, rank A e relatório de Nharok | Vorthar rouba Energia com a escória e abre o núcleo da caldeira. A pressão cresce abaixo de 45% de vida | 470 ouro, 7 essências, 925 XP e chance de despojo |

Cada ilha tem quatro encontros, uma caverna explorável em mapa próprio, uma relíquia de descoberta única e um chefe. Os chefes usam janelas de reação diferentes. Tanques próximos reduzem o dano das áreas, curandeiros recuperam vitalidade, arqueiros e magos atacam à distância e assassinos executam alvos enfraquecidos. A raid de guilda é formada por **dois destacamentos de três NPCs**, aproveita os companheiros recrutados e aumenta a vida dos monstros. O jogador pode partir só ou levar seu grupo atual. O Orvhal continua sendo um RPG com companheiros locais controlados pelo jogo.

Uma derrota em Nharok custa 16% da barra de XP do nível, em Vortharys 22%. A penalidade pode reduzir no máximo um nível. A perda de rank exige uma segunda penalidade em 24 horas e que o nível resultante fique abaixo do exigido pelo rank atual. Pontos de atributo já gastos geram um débito ao recuperar o nível, para que perder e recuperar níveis não conceda pontos extras. Retirada pelo ancoradouro fora de combate é segura. Sair durante um combate aplica a penalidade uma única vez. A chave da incursão é arquivada quando a partida é resolvida.

## Baú e personagens

A conta possui três slots de personagem. Quem já jogava como visitante pode copiar explicitamente um personagem local para um slot vazio. Os registros de visitante permanecem no navegador. Entre com a conta e abra **Inventário → Baú compartilhado** ou visite o cofre de Valdrak. O baú guarda até 300 equipamentos e empilha poções, materiais e gemas. Busca e categorias funcionam tanto no inventário quanto no baú. Peças equipadas precisam ser removidas antes do depósito.

O servidor guarda os slots e o baú na mesma campanha SQLite. Depósito e retirada verificam proprietário, revisão, saldo, capacidade e IDs antes de gravar ambos os lados em uma transação. Duas sessões com a mesma revisão não podem mover o mesmo item. Cada pedido tem um identificador de operação para recuperar a resposta após uma falha de rede. Os saves do combate continuam originados no cliente, como na 0.4.2. A transação protege as transferências normais e não equivale a um sistema multijogador com validação de todas as ações pelo servidor.

## Arte integrada

Os ambientes da 0.5 foram criados para o Orvhal. Kaelthor usa alvenaria militar e estandartes sobre neve. Aetheris usa mármore, instrumentos arcanos e luz violeta. Valdrak contrasta madeira, alvenaria e mar aberto. Nharok usa ruínas tomadas pela mata. Vortharys usa basalto, pontes e fogo de caldeira. As malhas dos mapas acompanham os caminhos e seus portais integram o compositor cinematográfico da 0.4.2.

Os equipamentos receberam placas, máscaras, ombreiras e bordados desenhados para os pontos de encaixe LPC. As relíquias marítimas têm contornos próprios, incluindo mandíbula dupla, cetro de caldeira, escudo de pedra, arco ramificado e lâmina serrilhada. Os novos desenhos usam as mesmas âncoras de punhos, direção, rastros e oclusão. O refinamento permanece até +15. Os espólios de chefe têm chances próprias, e cada relíquia de caverna pode ser recuperada uma vez por personagem.

Os créditos dos sprites LPC e das artes do mundo ficam em [CREDITOS.md](../assets/CREDITOS.md).
