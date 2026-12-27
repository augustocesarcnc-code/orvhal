# Portais e combate cinematográficos

A atualização usa a silhueta dos sprites LPC e a perspectiva dos cenários 2.5D como referência espacial. Solo Leveling: Arise orientou a diferença de escala entre golpes comuns e supremas. Lost Ark orientou os tempos de antecipação e contato. Diablo IV orientou o peso de material e a iluminação localizada. Path of Exile 2 orientou a leitura de projéteis, chão e ameaças enquanto vários efeitos disputam a tela.

## Portais

O portal combina contorno irregular, energia texturizada, imagem do destino, névoa em movimento e luz no chão. A refração usa um recorte de baixa resolução do mapa atual e desloca faixas desse recorte dentro da silhueta. O centro do portal mostra uma miniatura de um cenário do Orvhal com paralaxe. A assinatura desconhecida esconde o destino.

| Rank | Direção de arte |
| --- | --- |
| E | Véu de cinza e névoa azul |
| D | Raízes e fluxo verde de pântano |
| C | Fenda estreita de cristal turquesa |
| B | Chapa fraturada da fortaleza |
| A | Raízes violetas de mana |
| S | Cortinas de luz e coroa dourada |
| SS | Lascas altas e veios de gelo |
| SSS | Metal rubro rompido |
| X | Boca larga de brasa e fumaça ascendente |
| Z | Eclipse violeta de contorno irregular |

Os tipos especiais incluem a fenda dupla de membranas gêmeas, a oculta esverdeada, o prisma da prova individual, a abertura em brasa da Vigília, a coroa de guilda, a ruptura magenta, a instável laranja e a assinatura desconhecida quase acromática. Veyr, o retorno, a expedição e o treinamento também têm tratamentos próprios.

As transições são visuais e acompanham os eventos existentes de entrada e saída. O portal que surge atrás do personagem contrai após a travessia. O fechamento reduz a abertura da passagem sem bloquear entradas de teclado ou toque. A revisão é repetível em **Estúdio de efeitos → Portais**.

## Combate

O movimento tem preparação, contato e recuperação. O centro de rotação do sprite fica perto dos pés. A arma e o personagem usam o mesmo quadro e as mesmas transformações. O rastro acompanha as coordenadas do cabo e da ponta. O som mistura ruído filtrado e envolventes curtas na preparação, no contato ou na chegada do projétil conforme o caso.

As oito habilidades compartilhadas mantêm suas funções de combate e ganharam efeitos próprios. Cada uma usa a postura da classe e uma assinatura de impacto complementar. O Guerreiro risca o terreno com faíscas, o Assassino corta em arcos laterais, o Tanque se cerca de lâminas de luz, o Mago ramifica a descarga, o Arqueiro abre um leque de rastros e o Curandeiro ergue filamentos dourados. As supremas acrescentam direção de tela e um efeito principal específico.

| Suprema | Efeito principal |
| --- | --- |
| Guerreiro | Ruptura sísmica em cobre com estilhaços de pedra |
| Assassino | Quatro cortes de eclipse, com rastros nos alvos |
| Tanque | Cúpula luminosa de múltiplos veios e escudo persistente |
| Mago | Descargas verticais no conjurador e raios nos alvos |
| Arqueiro | Leque esmeralda seguido dos projéteis que atingem os alvos |
| Curandeiro | Colunas ascendentes da purificação e luz nos alvos |

O meteoro viaja até o ponto de impacto e ilumina sua área de chegada. Flechas e projéteis arcanos têm corpos e esteiras próprias. Dano, alcance, consumo de Energia, recarga e momento de contato continuam sob as regras anteriores. O Estúdio reproduz as ações com câmera lenta e avanço quadro a quadro.

## Renderização e compatibilidade

Canvas 2D compõe as folhas de efeitos geradas em resolução de 144 × 144, com 18 quadros por sequência. Cada folha tem seis colunas e três linhas. A geração ocorre por efeito e aquece uma folha por vez quando o navegador está ocioso. O motor recorta efeitos fora da câmera e mantém os limites existentes de 28 efeitos e 32 projéteis. A refração consulta o recorte em cache do mapa carregado. Isso evita ler ou copiar o quadro principal a cada atualização. Os cenários, sprites, HUD e navegação continuam no renderizador existente. A luz dos impactos faz parte das folhas animadas. Se o intervalo médio de 45 quadros ficar acima de 28 ms, o jogo diminui a resolução interna em um passo, de 2× para 1,5× ou de 1,5× para 1×. A câmera lógica, os comandos e os inputs em tela mantêm as mesmas coordenadas.

Um shader GLSL pode deslocar coordenadas de textura com mais continuidade e beneficiar cenas com muitas superfícies refrativas. Um compositor WebGL separado exigiria manter uma segunda superfície alinhada com câmera, sobreposição e resolução, além de tratar perda de contexto e fallback. Transferir os quadros do Canvas 2D como textura a cada desenho acrescentaria o custo que o cache já eliminou. No Chromium automatizado da nuvem, o teste disponibilizou WebGL 2 por SwiftShader. O resultado não representa aceleração nativa em aparelhos dos jogadores. Para o volume atual de portais e efeitos, a composição com sprites e recortes em cache atende à integração sem exigir esse segundo pipeline.

A opção de partículas desativa os complementos mais densos. A preferência de movimento reduzido também desativa tremor, rastros e apresentações de tela das supremas, com uma transição de passagem mais curta.
