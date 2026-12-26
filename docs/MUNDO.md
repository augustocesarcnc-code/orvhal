# Mundo 0.3.1

Veyr tem um fundo 2.5D ilustrado com muralhas, praça, fonte, santuário, mercado, forja e salão. Os NPCs dão acesso à Associação, avaliação de rank, guildas, treinamento e expedições. As portas representam os estabelecimentos e os serviços abrem pelos NPCs ou pelos menus. Os interiores continuam representados pelos painéis de serviço.

O Santuário de Veyr e a saída do sepulcro usam uma camada animada sobre os arcos ilustrados. A natureza dimensional altera a silhueta do movimento, com véus, fraturas, raízes ou órbitas, e a transição de travessia combina animação, partículas, runas e áudio sintetizado.

A Cripta dos Esquecidos conserva o Rei Ossário, os abates, as recompensas e os requisitos da Cripta E. A progressão passa pelo Vestíbulo, pela Galeria, pelo Ossuário e pelo Sepulcro. Cada encontro começa por aproximação. A ala lateral tem um baú opcional. Após o chefe e a coleta, a saída abre no arco norte. O movimento respeita paredes e a planta navegável aparece no minimapa.

O atlas mostra seis territórios com rank, perigo, criaturas, recursos e objetivos. O Bosque Sombrio é a primeira expedição de campo jogável. Use **E** ou o botão de interação para investigar marcos, colher recursos, recuperar o baú e voltar para Veyr. O Guardião revela um acesso alternativo à Cripta. Três marcos investigados qualificam o relatório de retorno. As patrulhas delegadas continuam na aba complementar com os dados antigos de expedição.

## Integração

- `ambientes.js` carrega e mantém as texturas de Veyr e do cenário atual. A mesma malha define piso navegável e planta do minimapa.
- Mover, avançar e repelir usam passos curtos na navegação, para manter colisão em ações rápidas. A renderização ordena atores e recortes das estruturas pelo eixo vertical.
- `roteiro.js` rege encontros, tesouro e saída da Cripta. `expedicoes.js` trata o atlas, a névoa, os eventos, o registro de marcos e a coleta.
- O estado de descoberta entra no save local existente. A posição, a névoa por visita e os inimigos permanecem transitórios.
- A iluminação, a ambiência do ambiente, os passos e os portais são gerados em runtime. O jogo carrega os fundos de campo sob demanda e limita as partículas.

## Escopo jogável

A primeira entrega implementa Veyr, a Cripta e o Bosque. As outras cinco regiões têm informações no atlas e entrada bloqueada enquanto aguardam mapas próprios. As outras fendas existentes continuam jogáveis com os mapas anteriores e os portais atualizados. Floresta Corrompida, Cavernas Arcanas, Ruínas do Reino Perdido e Fortaleza Abissal ainda aguardam reconstrução. A próxima etapa de personagens permanece suspensa até aprovação visual.

Validação em Chromium com capturas de Veyr, Santuário, Cripta, atlas e Bosque. As capturas de comparação usam a mesma personagem e resolução de 1440 × 960 nas duas versões. Os testes automatizados cobrem os fluxos anteriores, a colisão da fonte, a interação de NPCs, o gate de rank, a névoa, os materiais persistentes, o baú, o guardião e o retorno seguro. Uma amostra curta de renderização do Chromium em nuvem não estabelece a meta de 60 FPS em hardware intermediário.
