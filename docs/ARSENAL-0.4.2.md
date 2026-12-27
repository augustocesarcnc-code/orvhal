# Orvhal 0.4.2 — Amostra do Arsenal

A primeira entrega é uma amostra para aprovação visual. São **26 modelos novos**, incluindo 13 armas, um escudo e seis pares de torso e cabeça. A expansão para a meta de 300 fica condicionada à aprovação das silhuetas e das animações. Tintas, níveis de forja e variações de atributos não entram na contagem.

## Auditoria dos sprites e das licenças

| Material | Resultado da revisão |
| --- | --- |
| Bases locais | Os 60 PNGs LPC reúnem corpo, cabeça, cabelos, roupas, calças, armaduras, botas, escudo, três conjuntos de espada e monstros. Incluem quatro linhas direcionais nos recortes auditados. O corpo disponível tem nove quadros por direção para caminhada e seis para golpes. |
| Dimensões | As bases e o escudo usam recortes de 64×64 px. As folhas de frente e verso das espadas LPC usam recortes maiores nos golpes. A amostra desenha suas próprias sobreposições de 88×88 px, com origem e empunhadura explicitadas por direção e quadro. |
| Encaixe | O equipamento novo segue o corpo LPC existente. Ombros, cabeça e mãos são alinhados com as folhas locais. Ataques estilizados reaproveitam poses de golpe, com tempos e ordem de quadros próprios. As diagonais usam a deformação já existente. A exportação local não traz uma segunda folha feminina identificada, de modo que a compatibilidade com essa outra base permanece por validar. |
| Oportunidades | As peças de torso, escudo e espada locais aproveitavam variações por material. O gerador público também documenta poses de estocada, conjuração, disparo e animações grandes, além de peças por base. Importar esses componentes em uma próxima amostra requer conferência da folha de créditos e teste das quatro linhas no corpo local. |
| Procedência | A referência original de Veyr é o HTML fornecido. O [registro de créditos locais](../assets/CREDITOS.md) conserva a lista recebida e a limitação de autoria por PNG. O gerador público fornece créditos por entrada e licenças como OGA-BY, CC-BY, CC-BY-SA e GPL conforme o componente. A página do kit-base no OpenGameArt também apresenta as condições e a atribuição. Nenhum PNG externo foi incorporado nesta amostra. [Inicialização e créditos do gerador](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator/blob/505d947928f051c420a5e7edd495e7649c21855c/README.md) · [Kit-base no OpenGameArt](https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles) |
| Arte nova | Silhuetas, ornamentos, sobreposições de equipamento, ícones, VFX rasterizados e sons de interação desta atualização foram criados no próprio projeto. Os arquivos-fonte são `src/arsenal.js`, `src/arsenal-art.js`, `src/combat-art.js` e `src/combat-motion.js`. As condições de licenciamento dos sprites LPC preexistentes continuam separadas da arte original. |

## Amostra jogável

| Classe | Peças de referência | Demonstração |
| --- | --- | --- |
| Combatente | Fio do Estandarte, Talhador de Basalto, Pique do Vigia e Estandarte Partido | Corte, machado pesado, estocada e impacto de Terremoto |
| Assassino | Par de Eclipse e Véu do Eclipse | Empunhadura dupla, cortes cruzados e imagem residual no Avanço |
| Tanque | Peso do Bastião, Parapeito de Veyr e Bastião de Bronze | Golpe pesado, proteção do Bastião e escudo alinhado |
| Mago | Prisma da Geada e Ordem do Prisma | Conjuração, projétil arcano, gelo, Meteoro e Tempestade |
| Arqueiro | Arco de Freixo Curvo e Patrulha de Freixo | Aljava, tensionamento, disparo e Saraivada com tempo de voo |
| Curandeiro | Vara da Primeira Fonte e Vigília da Fonte | Cura, feixe e Julgamento |

O mercado distribui as peças comuns em +0. Os pares dão pequenos bônus de ataque ou defesa quando as duas peças estão equipadas. O ícone e a representação no chão compartilham a silhueta do modelo. O corpo usa uma camada direcional própria, distinta do ícone. Os modelos antigos continuam legíveis, incluindo os itens aprimorados antes desta versão.

Os exemplares exclusivos têm origem e passivo próprio. Juramento do Ossário é uma rolagem de 8% no Rei Ossário. O Arco da Bruma Partida tem 9% no baú do Bosque até a primeira obtenção. A Órbita de Fratura tem 12% na conclusão da Fenda dupla. O Farol do Silêncio tem 7% na Vigília. A Âncora de Vhar tem 5% em guardiões de rank SS ou superior. Permanecem em +0 quando obtidos. A forja segue limitada a +15 com brilho azul, roxo, dourado e vermelho conforme a faixa, independente da cor de raridade e da aura de rank.

## Animação e validação

Ataques básicos e habilidades passam pela mesma sequência de preparação, impacto e recuperação. Cortes têm arcos de lâmina. Estocadas têm desenho direcional. Gelo forma estilhaços, cura usa feixe e selos, barreira projeta placas, raios bifurcam e o Meteoro tem queda visível. A flecha e o projétil arcano saem na direção da ação e aplicam dano somente ao atingir o ponto de contato dentro do alcance do alvo. As habilidades que já atingiam uma área continuam usando seus alcances do jogo. O arco apressado, os cajados, as duas adagas e as armas pesadas têm tempos de preparação diferentes.

O [estúdio](../src/estudio.html) seleciona classe, peças, escudo, direção, habilidade e brilho. Reproduz a ação em tempo normal e em câmera lenta e avança ou recua por quadros. A bancada de carga desenha oito caçadores e oito monstros com VFX e projéteis sobre o mesmo cenário. Em 120 amostras no Chromium do ambiente, mediu **1,20 ms de mediana e 10,60 ms no p95** para a chamada de desenho. É uma medida local de CPU na bancada e não uma garantia de quadros por segundo em celulares. Folhas de VFX pré-carregadas, cache de quadros LPC e de equipamentos, descarte por janela de câmera e limites de projéteis e efeitos mantêm o custo controlado.

Amostras foram capturadas com as peças vestidas e as habilidades supremas em execução, com o brilho de forja escolhido no estúdio. A comparação do arco foi capturada no mesmo enquadramento da Cripta usando as versões 0.4.1 e 0.4.2. Um teste de navegador compra o Arco de Freixo Curvo em +0 e verifica que o alvo permanece com a mesma vitalidade na preparação e durante o voo da flecha.

## Limites da primeira amostra

Os pares demonstram o padrão visual por classe e o bônus funcional. Aljavas já aparecem no conjunto do arqueiro. As famílias completas de peças leves, médias e pesadas, acessórios, materiais, poções, outras variações de arco e os conjuntos com mais de duas peças pertencem à expansão depois da avaliação. A cura e a barreira preservam as regras atuais de combate. Uma camada de vitalidade e efeitos próprios para NPCs aliados não foi adicionada. Mapas, contas e arquitetura LPC permanecem os mesmos.
