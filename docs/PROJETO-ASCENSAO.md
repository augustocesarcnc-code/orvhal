# Orvhal · Projeto Ascensão

Este documento acompanha o código da branch `desenvolvimento/projeto-ascensao`. A base é o HUD imersivo com os mapas 2.5D semirrealistas, personagens LPC, campanha do Intervalo, expedições marítimas e catálogo de 30 conjuntos. O refinamento LPC ainda tem seis amostras na bancada de aprovação. A aparência aprovada do jogo, o HUD, a campanha salva, os identificadores dos itens e a forja de +0 a +15 são critérios de continuidade.

## Referência de design

Solo Leveling serve de referência de estrutura em seu manhwa, anime e universo. O início urbano dá contraste às incursões, a Associação mede um poder que a sociedade tenta classificar, e as guildas organizam recursos porque entrar em uma Fenda tem custo. O Sistema abre um caminho pessoal que a hierarquia pública não consegue explicar. Incursões com condições anômalas, equipes de coleta e guardiões memoráveis dão consequências práticas a essa estrutura.

Aplicação em Orvhal:

- A Associação mede e registra uma avaliação oficial. XP indica aprendizado, mana medida indica capacidade, rank autoriza acesso e reputação registra confiança institucional. Um novo despertar pode abrir uma nova trajetória sem apagar a história do personagem.
- Veyr reage ao que o jogador descobre. O Intervalo pede ações e guarda provas privadas, enquanto Seren, Maelis e Odran dispõem de registros e interesses próprios.
- Cada incursão comunica a ameaça antes da entrada e demonstra suas regras no cenário. Risco deve mudar a decisão do jogador, a composição da equipe ou a rota de saída.
- Recursos entram na economia por fontes identificáveis e saem por usos legíveis. A raridade de um troféu exige uma origem coerente, sem depender de tamanho exagerado, repetição ou inflação.
- Chefes usam silhuetas, gestos e regras originais de Orvhal. Os arquétipos são uma referência de função narrativa e de combate. A direção usa novas histórias, personagens, nomes, equipamentos, efeitos e outros materiais originais.

## Auditoria por sistema

| Área | Implementado na base | Lacuna observada e consequência |
| --- | --- | --- |
| Conta e campanha salva | Servidor Python, sessões e campanha em SQLite, três personagens, baú por conta, saldos antigos, importação local e controle de revisão de campanha. [Servidor](../server/campaign.py) · [Save](../src/save.js) | O cliente ainda envia estado de personagem. As validações protegem a estrutura e a transferência do baú, mas o servidor não calcula cada recompensa. Um mercado entre jogadores depende de autoridade sobre transações. |
| Cenários e navegação | Veyr, Associação, Presidência, cidades continentais, seis regiões terrestres, duas ilhas e cavernas. Camadas de profundidade, malhas, rotas NPC, placas e minimapa. [Ambientes](../src/ambientes.js) · [NPCs](../src/npcs.js) | Placas e nomes podiam disputar a mesma área. Vários marcos continentais ainda têm uma fala informativa e pouca consequência na campanha. |
| HUD e controles | Câmera proporcional, perfil completo, combate, chat, configurações persistentes e um canal de avisos acima das habilidades. [HUD](../src/hud.js) · [Avisos](../src/sistema.js) | Uma incursão que altera as regras precisa de uma indicação de estado durante a luta e de contexto no aviso de entrada. O nome do perigo por si só não é suficiente. |
| Economia e forja | Loot, lojas municipais, venda, receitas com materiais, proteção contra venda de itens equipados ou protegidos e forja até +15. [Mercado](../src/lojas.js) · [Forja](../src/forja.js) · [Saques](../src/economy.js) | Lojas são balcões de NPCs. As fontes iniciais se parecem demais e o gasto é dominado por equipamento e reforço. Ingredientes de famílias de monstros e mineração especializada pedem conexão explícita com receitas. |
| Associação e caça | Licença, recepção, medição, sete ranks oficiais, histórico de feitos, reputação, contratos, arquivo, patrulhas, Presidência e convocações marítimas. [Associação](../src/association.js) · [Rank](../src/rank.js) · [Operações](../src/operations.js) | A elegibilidade de rank ainda depende principalmente de contagens. Medição, poder real e rank precisam de leituras separadas. Segundo despertar, autoridade continental e equipes técnicas dedicadas estão pendentes. |
| Guildas e expedições | Guildas de NPCs, fundação local, reputação, contratações, tesouro, duas ilhas, travessias, incursões e formação de raid com NPCs. Expedições perigosas já podem aplicar perda de XP, nível e rank. [Guildas](../src/guilds.js) · [Ilhas](../src/primordiais.js) | Interações sociais e raids são simulações com NPCs. Contratos guilda a guilda, extração coordenada e multiplayer real exigem regras e persistência próprias. |
| Fendas | Dez faixas/áreas de rank, provas duplas e de Vigília, Fendas ocultas, incursões de guilda, instabilidade, Defesa de Veyr e portais de viagem. [Fendas](../src/dungeons.js) · [Rupturas](../src/incursoes.js) · [Provas](../src/system-trials.js) | Fenda vermelha com aprisionamento e Fenda instantânea privada ainda não existem como regras próprias. Diversas Fendas convencionais compartilham o ritmo de ondas e objetivos. |
| Sistema | Intervalo, títulos, práticas, marcas secretas, missões diárias e de contenção, histórico, créditos exclusivos, permuta, inventário dimensional e provas de mudança de classe. [Painel](../src/system-panel.js) · [Eventos](../src/system-missions.js) · [Provas](../src/system-trials.js) | Penalidades hoje consomem recursos ou a tentativa. Zona física de penalidade, pedras rúnicas equipáveis e invocação de entidades derrotadas precisam de mecânicas persistentes. |
| Classes e combate | Seis classes, atributos, proficiência, energia, recargas, movimentos LPC, habilidades, supremas e efeitos sincronizados. Provas já registram mudanças de classe. [Combate](../src/combat.js) · [Habilidades](../src/skills.js) · [Animação](../src/combat-motion.js) | As classes ainda compartilham parte da barra e dos padrões táticos. A prova existente troca a classe base. Especializações devem alterar papéis, passivas, oportunidade de uso e contrajogo. |
| Inimigos e chefes | Perseguição, ataques e avisos, Rei Ossário, guardiões por rank, dois Primordiais e rotinas de invasão. [Inimigos](../src/enemies.js) · [Chefes](../src/bosses.js) · [Primordiais](../src/primordiais.js) | Muitos guardiões compartilham comportamento. Falas situacionais, fases com gatilhos, memória de alvos e recompensas vinculadas a decisões de combate precisam ser projetadas por chefe. |
| Equipamentos e ícones | Equipamentos antigos, 30 conjuntos por classe/faixa, ícones gerados de seus desenhos, forja até +15 e seis pilotos com atlas mais nítido. [Catálogo](../src/arsenal.js) · [Pilotos](../src/arsenal-refino.js) | O catálogo ainda combina conjuntos antigos volumosos com seis amostras proporcionais. É preciso revisar os 24 conjuntos restantes e o equipamento avulso, mais ícones de materiais e consumíveis. |
| História | Quatro capítulos de abertura e epílogo, licença, Rei Ossário, Intervalo e duas margens. A Presidência já apresenta o eixo marítimo. [Campanha](../src/system-journey.js) | Cidades, ilhas e chefes tardios estão ligados por atividades mais do que pela história. O próximo arco precisa conectar as marcas de Nharok, a guerra dimensional e a origem dos poderes. |

## Etapas de desenvolvimento

| Etapa | Entregável jogável | Validação exigida |
| --- | --- | --- |
| 1 · Ascensão inicial | Corrigir Maelis e a hierarquia de nomes em áreas civis. Reestruturar portais orgânicos, migrar a moeda e introduzir um veio de mineração no Bosque. Reutilizar Créditos do Sistema na permuta existente. | Inspecionar Veyr, seis tipos de portal e camadas do HUD. Conferir compra, venda, forja, saldo legado e coleta única após voltar ou recarregar. |
| 2 · Cadeia da Associação | Painel separado de nível, poder medido, rank e reputação. Contratos de extração e coleta com equipes, taxas e objetivos que ligam Bosque, Kaelthor e Valdrak. | Contrato gera, transporta, consome e remunera cada recurso uma vez. Novato consegue progredir sem comprar moeda ou repetir a mesma luta durante horas. |
| 3 · Fenômenos das Fendas | Introduzir Fenda vermelha com condições explícitas de fuga e retirada, Fenda instantânea privada e variantes de risco nos sistemas de incursão existentes. | Verificar desistência, derrota, reconexão, conclusão e persistência em cada caso. VFX por estado e risco legíveis sem perder a câmera ou o HUD. |
| 4 · Despertar e Intervalo | Segundo despertar, especializações das seis classes e habilidades secretas. Integrar runas, zona de penalidade e invocação original baseada em um vestígio vencido, com capacidade e duração limitadas. | Cada especialização precisa de papel, condição de aquisição, telegráficos e custos próprios. Um save legado pode continuar com as classes e itens atuais. |
| 5 · Guardiões e arsenal | Integrar chefes inéditos e multifaixa a expedições específicas. Adaptar os outros conjuntos e o equipamento avulso ao padrão LPC da bancada aprovada. | Revisar mãos, costas, oito direções, ataques e ícones. Cada chefe exige sinais claros, pelo menos duas decisões táticas e recompensa identificável. |
| 6 · Guerra das Marés | Campanha que liga Oráculo de Aetheris, registros de Veyr, Nharok e Vortharys. Autoridade continental nasce da participação nas grandes operações. | Jogar o arco com personagens novo e legado. Registrar rotas, objetivos, perdas, economia e desempenho. |

## Implementação inicial

- Moeda corrente em Cristais de Mana. Cada unidade de ouro existente é convertida em um cristal ao carregar um save. O saldo atual tem prioridade em reaberturas e o zero é preservado. A primeira gravação usa o formato de save v2. O servidor aceita v1 e v2 durante a transição. A atualização deve subir com o servidor e o cliente do mesmo commit. Os preços, recompensas e o tesouro de guilda conservam os valores numéricos desta etapa. O núcleo condensado é um material de forja distinto, a Pedra de Essência continua no inventário e a permuta exclusiva usa o saldo histórico de Créditos.
- O primeiro veio de mana fica no Bosque Sombrio e usa o marcador persistente da exploração. A coleta única dá 9 Cristais de Mana e dois núcleos para a forja. Equipamentos conquistados continuam em +0.
- Maelis foi deslocada para a esquerda do letreiro. Em áreas civis, nomes disputando o mesmo espaço buscam outra altura. Quando duas zonas de interação estão ao alcance, o personagem mais próximo assume o botão. A inspeção da malha confirmou piso e aproximação para 40 NPCs em Veyr, Associação, Presidência, Kaelthor, Aetheris e Valdrak.
- Portais ganham bordas curvadas, textura e filamentos de fluxo, refração do cenário, interior com profundidade e menos faíscas. As formas e as transições reutilizam as entradas, saídas e tipos do próprio jogo.

## Entrega da Etapa 2

| Área | Entrega jogável |
| --- | --- |
| Veyr e Associação | Maelis ocupa o ponto (350, 282) e encaminha o jogador à Associação. Élia permanece disponível como curandeira nas equipes. Auren realiza a medição no interior, com um prisma animado e leituras separadas de nível, reserva de mana, poder estimado de combate e rank oficial. |
| Segundo Despertar | Auren reconhece a segunda assinatura em caçadores de rank C ou superior que manifestaram o Sistema e completaram a Fenda Vermelha. O despertar concede 12 pontos de mana máxima uma única vez. |
| Odran e operações | A Presidência apresenta a rota de Varkel. No Comando de Operações, mineração favorece Tanques e dá Núcleos de Mana e Essências. A coleta favorece Arqueiros e dá fragmentos. O pagamento de Cristais, XP e materiais usa o relatório do despacho existente. |
| Fenda Vermelha | A incursão de rank C sela as saídas convencionais e impede a Pedra de Retorno. A recarga restaura o desafio desde o início. Derrotar Varkel e atravessar a saída rompe o selo. Na segunda fase, Varkel invoca reforços e acelera seus ataques de área. A vitória paga 130 Cristais, 175 XP, duas Essências e uma Pedra Rúnica. |
| Sistema | A Pedra Rúnica desbloqueia Égide Rúnica em K por 22 de mana. O Segundo Despertar habilita a Provação do Pulso Duplo e a evolução passiva da classe-base. O Vestígio de Varkel evolui até grau 3 com Créditos e pode lutar ao lado do caçador em L. A Câmara de Compensação permite cumprir uma sequência de sobrevivência após falhar em provas elegíveis. |
| Arsenal | Os elmos e ombros das coleções LPC ficaram menores. Armas foram ajustadas por tipo e o rastro usa a ponta da arma ajustada. Varkel tem três troféus lendários em +0, a lança Vinco de Varkel (8%), o Elmo da Cicatriz (4,5%) e a Couraça da Cicatriz (5,5%). Elmo e couraça dão bônus de conjunto quando equipados juntos. O inventário registra as novas silhuetas e distingue pedras, cristais e materiais. |
| Economia | A Associação vende Pedras de Retorno e o mercado compra fragmentos, núcleos e essências por Cristais de Mana. A Pedra de Retorno funciona nas Criptas convencionais. O baú aceita as duas novas pedras usando o empilhamento existente. |

As animações dos portais da Fenda Vermelha, da Câmara de Compensação e do Pulso Duplo usam o motor orgânico da etapa anterior. O teste de navegador cobre o bloqueio de retirada, a recuperação após recarregar, a segunda fase de Varkel, o pagamento único, a aprendizagem da runa, a avaliação de Auren e as transações do Sistema. A arte mantém criaturas e personagens LPC nos cenários 2.5D semirrealistas, com avisos acima da barra de habilidades.

## Próximos desdobramentos

- Variar objetivos, chefes e condições de saída nas Fendas duplas, secretas e individuais, ampliando as rupturas que já existem. O ciclo completo de Varkel pode servir como referência para o ritmo e a legibilidade.
- Ligar os contratos de mineração e coleta diretamente à exploração regional do jogador. As primeiras operações técnicas são despachos de equipes NPC, com pagamento no Comando de Operações.
- Expandir as manifestações de missões diárias, emergenciais e secretas. As evoluções atuais são passivas de classe e a invocação atual é uma entidade, o Vestígio de Varkel.
- Completar o redesenho manual dos equipamentos avulsos e das coleções fora da bancada de refino. Esta etapa aplicou correções de proporção no catálogo e introduziu três troféus desenhados para Varkel.

## Entrega da Etapa 3

| Área | Entrega jogável |
| --- | --- |
| Seis especializações | Após o Pulso Duplo, a árvore de cada classe tem um fundamento passivo, uma técnica secreta em P e a Suprema Ascendente. Os três nós exigem, respectivamente, graus 1, 2 e 3 de prática da habilidade-base e custam 3, 6 e 9 Créditos. A técnica usa 28 de mana e recarrega em 19 s. A prática alta reforça os efeitos visuais e sonoros usando o relógio de impacto das animações existentes. |
| Prova de mudança de classe | A Outra Assinatura usa a Cripta existente. Cada classe de destino determina o guardião final, seus telegráficos, sua aparência LPC e o padrão de área. O Pulso Duplo usa criaturas diferentes por classe-base. |
| Exército do Limiar | Após o Segundo Despertar, criaturas elegíveis deixam um eco temporário. O cálculo da chance compara a leitura de poder do caçador com a vida e o dano da criatura. A tentativa é consumida ao extrair e a captura fica salva. A aba Exército permite nomear, priorizar, convocar, dispensar e evoluir entidades. O Vestígio mantém seu grau anterior. A capacidade sobe de uma para duas entidades com poder 280 e 82 de mana máxima e para três com poder 430 e 120 de mana. |
| Fendas | A Contraface abre depois do Pulso Duplo e tem três profundidades, sem apoio de NPCs ou entidades. Neral seleciona a área em função da distância do jogador e muda aos 66% e 29% da vitalidade. As Rotas Vermelhas revisitadas ganham um ataque à frente do jogador na segunda fase. Após a campanha, a Fenda Dupla ganha o Vigia do Espelho na segunda margem. O Bosque leva ao Ocultador das Raízes e ao Véu das Raízes. |
| Missões | Leitura em Campo exige fechar duas Fendas no dia e usa o registro diário atual. A contenção avançada de Neral tem 75 segundos e paga 7 ecos, 4 Créditos e uma Pedra Rúnica. O contrato oculto Os Nomes que Permanecem aparece após três profundidades e uma extração e concede uma Máscara do Fio Partido em +0 uma vez. |
| Rupturas | Uma ruptura de rank C ou superior tem duas ondas e o Arauto da Brecha. Uma guilda pode enviar um NPC temporário pelo mesmo sistema de grupo. O pagamento ocorre ao derrotar a segunda onda, e o reforço sai do grupo ao encerrar a defesa. |
| Arsenal | Seis conjuntos míticos de Contraface incluem elmo, peito, perneiras, manoplas, botas, capa e arma com silhueta própria. Neral pode conceder uma peça da classe atual em +0 na terceira profundidade (28% por vitória). As 30 coleções anteriores mantêm seus IDs, requisitos e origens. As seis peças-piloto completas passam a usar suas artes a 2× no jogo. As outras coleções e equipamentos avulsos recebem novos cortes, materiais e detalhes no atlas existente. Os ícones usam as mesmas peças. Materiais, gemas e poção receberam silhuetas e cortes próprios, e anéis e amuletos ganharam montagens distintas. |

### Validação e escopo artístico

- O comparativo usa o commit da Etapa 2 como referência. As pranchas mostram as seis classes, as oito direções e quadros de caminhada, corrida, ataque e habilidade. O Estúdio de efeitos continua permitindo inspeção em movimento.
- O redesenho manual em alta definição foi aplicado aos seis conjuntos-piloto. Os seis conjuntos da Contraface têm novas armas e combinações próprias de peças. As demais coleções receberam melhorias no desenho compartilhado de couraças, tecidos, capas e empunhaduras. A revisão manual de cada equipamento avulso e de cada ícone legado segue pendente.
- O escopo de balanceamento inclui os limiares de mana do exército, a economia de Créditos e as recompensas de profundidade. O servidor mantém o formato de save existente. O limite de progressão e aprimoramento de equipamento permanece +15.

## Entrega da Etapa 4

| Área | Entrega jogável |
| --- | --- |
| Monstros | As dez rotas têm fauna identificável. Nas expedições e rupturas, as criaturas também adotam a tática da própria espécie. As patrulhas podem cercar, guardar um líder, recuar, preparar tiros e cargas ou aguardar uma aproximação. A posição do alvo fica registrada durante a preparação dos ataques à distância. O movimento e a queda reutilizam os quadros LPC. A partir de C entram elites e, nas rotas de A em diante, também comandantes e uma chance de 3,5% de criatura rara nas ondas intermediárias. |
| Guardiões | Os dez guardiões das rotas convencionais têm apresentação, vestes, ataques e ritmos próprios. Aos 61% e 27% de vida aumentam a pressão. Gorum e Astério também chamam guarda de apoio. O Primordial Abissal ganha uma silhueta alada construída sobre o LPC. Nharok e Vortharys ganham apresentação e telegráficos refinados e preservam suas regras de expedição. |
| Exército | Rikk, Gorum, Astério, Varn e Asa Abissal podem deixar ecos após o Segundo Despertar. Gorum protege, Astério explora inimigos feridos, Varn cura e Asa Abissal atinge grupos. Os quatro últimos tornam-se comandantes no grau 3 e dão 14% de dano às demais entidades. Extração, convocação e desaparecimento têm filamentos próprios e preservam as identidades LPC. |
| Incursões | A partir do nível 5, a Central pode oferecer uma rota um rank acima. Cada rank de diferença aumenta a vida e o dano em 11%, até quatro ranks. Na derrota convencional perde-se XP corrente, limitado a 16% do custo de um nível. A partir de B, salas intermediárias armam selos de pressão e o baú lateral pode exigir o Zelador dos Lacres. |
| Saque | Cada guardião das rotas convencionais tem um troféu de sua rota. O Juramento do Ossário continua ligado à Cripta. Os nove outros troféus entram em +0 com chance de 4,5% a 11% na vitória. Criaturas de categoria especial podem soltar materiais extras. |
| Arsenal | Os desenhos da etapa foram feitos peça por peça em coordenadas de referência LPC, com contornos, facetas e ornamentação próprios. Os membros usam a máscara de cada quadro. Os ícones reaproveitam a mesma arte do jogo. O formato dos saves, os IDs e as regras de forja foram preservados. |

A galeria compara o render da Etapa 3 com a Etapa 4. A [relação do arsenal](./ARSENAL-ETAPA-4.md) registra as peças cuja arte entrou nesta entrega. As 24 coleções antigas fora da bancada-piloto tiveram elmo, couraça, capa, perneiras, botas, manoplas e arma redesenhados. Armas, armaduras avulsas e peças já identificadas como legadas também estão na relação. O elmo de aço LPC original continua como referência de acabamento.

Os testes cobrem encaixe e recorte do atlas em caminhada e ataque, retirada e derrota abaixo do rank recomendado, transições de fase, reforços e evolução de Astério. Personagens, NPCs e monstros permanecem LPC nos cenários 2.5D. Os avisos de apresentação usam a faixa acima das habilidades.

## Etapa 5 — Era das Guildas

| Área | Implementação |
| --- | --- |
| Mundo e sede | Seis ordens NPC com liderança, níveis de entrada, forças militares, patrimônios iniciais e brasões. As sedes são visitáveis a partir do Registro de Guildas. O mobiliário e os personagens distinguem suas especialidades. A sede própria abre pontos de tesouraria, arsenal e formação. A ampliação instala mobiliário, libera vagas e abre anexos visitáveis de arsenal, conselho, depósito e treinamento. |
| Fundação e administração | A conta conectada registra a guilda com rank S ou SS, feitos correspondentes e taxa de 300 Cristais. Nome, sede inicial, brasão e paleta são escolhidos na Associação. Cargos de comando, recrutamento e recursos alteram operações, contratação e comércio. O mestre da conta é o administrador. |
| Recrutamento e equipes | Sete candidatos têm classe, rank, nível, equipamento, especialidade, custos e carreira próprios. Formação de até cinco NPCs para delegação ou quatro e o jogador para combate. Soldos e infraestruturas são debitados ao despachar. Experiência, equipamento de serviço, lealdade e recuperação influenciam as próximas operações. |
| Contratos e diplomacia | A Associação publica três ofertas por janela de oito minutos. O relógio do servidor determina a disponibilidade e o boletim das operações NPC. Especialidade, composição, liderança e reputação influenciam a disputa. Negociações alteram a chance e podem dar apoio à operação. Uma composição em campo ocupa suas vagas até o relatório. |
| Tesouraria, categorias e crises | A tesouraria recebe contribuições, contratos e venda de minerais. Equipamento coletivo, contratação, soldo, manutenção e ampliação têm lançamentos no histórico. A evolução combina patrimônio, reputação, equipe, vitórias e infraestrutura. Rupturas podem mobilizar o grupo do jogador ou uma resposta delegada de Odran. Uma retirada pode abrir resgate. O Sistema pode recompensar uma resposta sem publicar o segredo no livro da guilda. Uma defesa delegada vitoriosa abre a convocação privada A Testemunha Sem Nome. Com o Pulso Duplo concluído, o Cárcere das Vozes usa a Contraface para um desafio individual contra o carcereiro e sua escolta. |
| Segurança e persistência | Fundação, tesouraria, contratação, ofertas, resultados e relatórios administrados ficam no registro autenticado, com validação de revisão no SQLite. O save genérico preserva o registro oficial mantido no servidor. Arquivar uma operação consome sua identidade na mesma transação que paga a recompensa. Contas e personagens continuam isolados e o baú usa a operação anterior. |

### Auditoria e limites

- O mundo das ordens é uma simulação NPC determinística, calculada sob demanda. As disputas são contra NPCs e as guildas fundadas são administradas pelo próprio personagem. A revisão da campanha impede que duas alterações concorrentes paguem o mesmo relatório. Permissões de cargos para jogadores distintos dependem de multiplayer.
- As sedes reutilizam três interiores 2.5D do jogo com mobiliário, colisão, NPCs, decoração e pontos de serviço específicos. A autoria de seis bases arquitetônicas inéditas e raids sincronizadas entre várias contas seguem como trabalho futuro.
- A presença na Associação é verificada na interface. O servidor confere rank oficial e feitos registrados na campanha. Combate, XP e saldo pessoal ainda usam o sistema anterior de sincronização de saves. Autoridade integral sobre a progressão depende de tornar esses sistemas autoritativos no servidor.
- O save local mantém a fundação legada. A administração transacional exige conta conectada. Guildas que já estavam na campanha autenticada preservam seu registro e recebem os novos campos na primeira ação. A importação de um personagem local para uma conta traz o inventário e o progresso pessoal, e o registro oficial de guilda precisa ser criado pelo fluxo da Associação.
- Guias de implantação, backup e recuperação da Etapa 5 estão em [Atualização segura do VPS](./VPS-ERA-DAS-GUILDAS.md).

### Validação jogável e pendências

| Área | Verificação |
| --- | --- |
| Jogabilidade e arte | Em Chromium a 1440 × 900, um caçador com rank S visitou as seis sedes, voltou à Associação, fundou a própria guilda, contratou dois caçadores, promoveu um comandante, montou uma equipe, disputou um contrato e visitou o arsenal após ampliar a sede. |
| Conta, salvamento e segurança | Os testes exercitam cadastro, login, recuperação de senha, perfis isolados, cópia de saves antigos, baú compartilhado, bloqueio de fundação por rank insuficiente, pagamentos únicos, retirada com resgate e resposta emergencial. A API omite o resultado das operações ativas até o arquivamento do relatório. |
| Desempenho | A amostra no arsenal em Chromium registrou 84 intervalos entre quadros, com mediana de 16,7 ms e percentil 95 de 16,8 ms. A amostra cobre uma sede em repouso. O boletim das ordens é calculado por janela de tempo com histórico limitado e o mobiliário é reutilizado pelo renderizador. |
| Sistemas anteriores | A regressão exercita campanhas, HUD, encaixes LPC, forja até +15, saque em +0, expedições, invocações e as rotas da Associação. O banco de produção fica fora da validação. |

O resgate de desaparecidos e os convites das seis ordens têm desdobramentos jogáveis. Um teste em navegador verificou o Cárcere, o bloqueio da saída até eliminar a escolta e o prêmio único. O combate sincronizado entre contas e a autoridade de servidor sobre os feitos pessoais requerem implementação adicional.

## Etapa 5.1 — Consolidação das Guildas

| Área | Implementação |
| --- | --- |
| Sedes oficiais | Seis cenários 2.5D originais, com malhas feitas sobre a própria arte. O Juramento tem pátio militar, o Arquivo tem galerias de expedição, os Rebites têm bastiões laterais, o Meridiano tem rotunda e cristal contornável, o Véu tem passagens assimétricas e as Sete Mesas têm galerias de comando em meia-lua. Cada sede abre a própria ficha de recepção, chefia ou operações. Uniformes, armas, capas e retratos dos mestres usam o arsenal LPC. |
| Registro certificado | Na Associação, Auren inscreve o personagem em incursões certificadas por turnos. O servidor mantém a ficha com classe, vida e mana da incursão, nível, XP, rank, Segundo Despertar, selos de guardiões, histórico, conquistas e Cristais certificados. O navegador escolhe a ação da rodada. A mesma transação encerra a incursão e concede a recompensa. |
| Ingresso e fundação | A inscrição em ordens NPC considera rank certificado, nível, poder, classe, reputação e vitórias. A fundação exige rank certificado S ou SS, vitórias de rank A e 300 Cristais certificados. A tesouraria recebe contribuições dessa carteira. Os cargos, a central de disputas, a formação de equipes de cinco, o resgate e as ampliações da sede própria continuam inscritos na campanha. |
| Rupturas | O quadro da Associação registra os momentos de convocação de Odran pelo relógio do servidor. A guilda pode despachar uma equipe elegível uma vez por convocação. Resultados continuam disponíveis depois de recarregar. |
| Migração | A campanha mantém os personagens, inventários, saldos de aventura e guildas canônicas anteriores em seus slots originais. Cada pessoa abre a própria ficha com Auren. Feitos, ranks e dinheiro de saves antigos ficam na aventura e não são promovidos ao registro certificado. O registro é gravado fora do objeto do personagem editável pelo cliente. Um campo de mesmo nome presente em saves anteriores ou enviado por uma gravação genérica é ignorado. |

### Validação e pendências

- A suíte cobre o bloqueio de fundação por rank e saldo importados, verificação de ações por rodada, isolamento de contas, preservação de campanhas anteriores, duas contribuições ou dois pagamentos concorrentes e arquivamento único das operações. No navegador, foram exercitados o caminho entre a entrada e os postos das seis sedes e a retomada de uma incursão certificada pela conta após recarregar.
- O cache de cenário mantém a cidade e a arte carregada da área atual. Os personagens e a ronda são criados apenas para a sede visitada. A decoração de brasões é composta uma vez por área, em vez de recalcular os motivos a cada quadro.
- A aventura de tempo real, seus drops, o baú legado, os contratos locais e o progresso antigo ainda dependem do cliente. A autoridade entregue cobre o registro e as transações de guilda. Unificar esses dois caminhos exige executar o combate, a movimentação e a geração de saques de aventura no servidor. A visita física e a posição do personagem ainda são validadas pelo jogo no navegador.
- A autenticação, a seleção de personagens e a recuperação foram testadas com SMTP simulado. A produção exige conferir a entrega real com o SMTP do VPS. Consulte o [guia de publicação e recuperação](VPS-ERA-DAS-GUILDAS.md).

A regressão desta etapa passou em 53 testes de Chromium, além das suítes de salvamento, campanha, autenticação e das sete verificações de transações de guilda. O fluxo autenticado confirmou que um save antigo com rank SS de aventura não habilita a fundação. Dez vitórias certificadas deram acesso a rank S, fundação e depósito pela interface, com o saldo de aventura intacto.

Em Chromium a 1920 × 1080, foram medidos 55 intervalos entre quadros por sede, durante a caminhada do personagem e a ronda do NPC. A mediana foi 16,7 ms nas seis sedes. O percentil 95 variou de 16,8 a 50 ms, com máximo observado de 83,3 ms. As transições das seis visitas levaram de 17 a 53 ms nesse ambiente, com reaproveitamento do cache HTTP quando presente.

## Etapa 5.2 — Núcleo do servidor e integridade do mundo

Abra o registro de Auren na Associação ou o atalho no painel **Fendas**. A conta pode usar o mesmo registro para entrar em uma Fenda certificada em tempo real, consultar as provas antigas por turnos e gerenciar o patrimônio certificado. Os controles de combate são **1** ou **Espaço** para atacar, **2** ou **Z** para técnica, **H** para guarda, **X** para esquiva e **L/J** para convocar ou dispensar o vestígio. A tela usa os sprites LPC, o cenário da Cripta, os efeitos e o HUD do Orvhal.

| Área | Entrega |
| --- | --- |
| Simulação | A API recebe direção, corrida e ações numeradas. Vida, mana, fôlego, alcance, cadência, críticos, defesa, esquiva, ataques inimigos, posição e derrota são calculados no servidor. Ataques dos guardiões anunciam o alvo antes do impacto. O cliente prevê deslocamentos curtos, interpola os atores e reconcilia com o estado recebido. |
| Incursões | Cada instância tem ID, titular e personagem, limite de seis minutos e estado persistido. A Dupla encadeia duas margens. A Vermelha bloqueia retirada. A Secreta e a Individual exigem o Segundo Despertar. A Secreta abre o combate após encontrar o selo e a Individual é enfrentada sem escolta. Essas implementações certificadas usam a Cripta. Expedições e campanhas anteriores conservam suas próprias rotas. |
| Progressão | Vitórias alimentam o mesmo registro que Auren usa para XP, nível, rank e Segundo Despertar. O servidor concede pontos, registra selos, títulos e histórico, aceita distribuição de atributos e evolução rúnica e valida a especialização após a Fenda Individual. |
| Economia | Vitórias geram materiais e armas com ID do servidor e aprimoramento inicial +0. A economia certificada valida compra, venda, forja até +15, equipamento e movimentação de armas entre mochila, baú pessoal e baú da conta, além do depósito compartilhado de essências e runas. A vitória, o saque e a alteração da instância são gravados na mesma transação. |
| Invocações | Uma vitória elegível permite uma tentativa de extração de vestígio com chance calculada no servidor. Ele pode evoluir até comandante. A instância valida um vestígio ativo, custo de mana, duração, recarga e dano. |

### Persistência e transição

O SQLite cria as tabelas `world_instances` e `certified_operations` na abertura. As tabelas e os dados do registro são aditivos. O processo de migração conserva contas, slots, equipamentos, baús e saldos antigos. As armas e os Cristais de aventura continuam disponíveis no fluxo legado e não entram no patrimônio certificado. Uma vitória certificada pode ser consultada após recarregar ou repetir uma intenção, sem gerar novo pagamento. A origem dos recursos antigos permanece identificável.

O transporte atual é HTTP autenticado na mesma origem, com uma solicitação em voo por cliente e envio nominal a cada 120 ms. A simulação é uma função de estado e intenção, separada do transporte. Uma futura sessão WebSocket pode usar a mesma semântica de comandos, sequências e snapshots. Para cooperação, a próxima integração precisa de participantes registrados no servidor, um executor único por instância, uma fila de comandos por jogador e transmissão seletiva de snapshots. O limite de escrita concorrente do SQLite precisa ser medido antes de ampliar o número de sessões. Esta etapa executa um participante humano por instância.

### Pendências para encerrar a migração

As incursões de aventura já existentes, expedições marítimas, capítulos, inventário e baú legados ainda executam regras de jogo no cliente. A base 5.2 arbitra as Fendas certificadas e o seu patrimônio. Faltam migrar os roteiros, saques e chefes próprios de todas as rotas, a biblioteca completa de habilidades e invocações, equipamentos além da arma certificada e as transações da economia de aventura. A cidade compartilhada, grupos reais, raids, chat em rede, PvP e eventos mundiais continuam fora da entrega. A Etapa 6 depende de concluir essa integração.

A validação passou em 54 testes de Chromium, 11 testes de transações em Python e nas suítes de conta, campanha e salvamento. O teste de navegador executou movimento e ataque pelo canvas, recarregou a página, retomou o mesmo ID e verificou a retirada sem crédito. Os testes de servidor fecharam uma Fenda, verificaram vitória paga uma vez, saque em +0, forja, isolamento de contas, reservas, baú e regras de variantes.

## Etapa 5.3 — Unificação do Núcleo Autoritativo

### Integração em validação

Na Associação, abra **Auren → Migrar para a aventura unificada** com uma conta e um personagem de teste. A partir da ativação, o personagem usa os portais normais e consulta a mesma ficha na Associação, na mochila, na forja e no HUD. A migração grava uma cópia JSON versionada da ficha antiga e do registro anterior, vinculada à conta e ao slot. Auren permite baixar essa cópia. A aparência, o nome, a classe e a associação às guildas são preservados. O servidor continua usando as conquistas e o patrimônio que já haviam sido verificados. As peças, os saldos e o progresso vindos exclusivamente do navegador permanecem no arquivo de recuperação. A ativação é opcional e a remoção do slot migrado ainda precisa de um fluxo próprio.

### Matriz de autoridade

| Área | Servidor | Navegador e cobertura atual |
| --- | --- | --- |
| Aventura | Cria e persiste as instâncias das Fendas E–SS, Dupla, Vermelha, Secreta e Individual, do treinamento, de seis rotas continentais, das duas ilhas em modo solo e da convocação diária S para membros de guilda. Valida rank, nível quando exigido, Segundo Despertar e geometria. | Portais e mapas usam a arte existente. As rotas E–SS usam seus guardiões LPC originais. Várias rotas ainda usam o roteiro de combate comum e precisam recuperar seus eventos, fases e objetivos específicos. SSS, X e Z ainda estão fora do registro oficial. |
| Combate | Recebe intenções sequenciais, usa o relógio do servidor, resolve posição e colisão, alcance, dano, críticos, defesa, guarda, esquiva, mana, recargas e poções. Resolve Avanço, Onda, Cura, Fúria, Gelo, Meteoro, Barreira e as seis supremas. O tipo da arma muda alcance e cadência. Espírito amplia a reserva, o dano do Mago e a cura do Clérigo; Agilidade contribui para a cadência e o ataque do Arqueiro. Controla um vestígio por instância. | O cliente prevê deslocamentos curtos, interpola, reconcilia e apresenta as animações, efeitos e sons do LPC. O domínio individual, as habilidades secretas e as mecânicas completas das especializações ainda precisam de integração. |
| Patrimônio | Controla Cristais de Mana, equipamentos, materiais, gemas, consumíveis, vendas, compras, forja até +15, baús oficial pessoal e compartilhado, e tesouraria já vinculada ao registro. | O inventário usa as mesmas peças do catálogo e mostra o saque com TAB. A tabela de saques oficial ainda precisa incorporar os troféus, os materiais e as probabilidades de cada rota original. |
| Progressão | Registra nível, XP, atributos, rank, Segundo Despertar, títulos, especialização, vestígio e histórico em Auren. Credita vitórias, conclusões iniciais da campanha e a missão diária. | O HUD e o perfil usam uma projeção do registro. A história completa, as emergências, as condições ocultas e as penalidades do Sistema precisam ser migradas. |
| Persistência | SQLite serializa as escritas. A recompensa é registrada junto com a conclusão da instância. Operações oficiais têm identificador próprio. O save genérico de um slot migrado aceita preferências de interface. | Contas e slots ainda legados conservam a aventura anterior. O servidor veta transferências legadas e provas por turnos em slots migrados. |

Os 180 PNGs da Coleção de Veyr foram comparados byte a byte com o ZIP original. O mesmo catálogo dos 36 elmos, 36 peitorais e 36 armas abastece o jogo e o servidor.

### Verificações

- As suítes automatizadas verificam isolamento do arquivo de migração, rejeição de saldo, XP, rank e fichas enviados pelo navegador, repetição de saques, forja, baús, alterações simultâneas, recargas e custo das supremas. O teste de persistência fecha e reabre o arquivo SQLite durante uma incursão.
- No Chromium, uma conta nova criou uma Arqueira, ativou o registro, entrou pelo menu Fendas, andou, atacou, recarregou, retomou o mesmo ID e saiu sem crédito. Na segunda entrada, venceu o Rei Ossário, conferiu o saque em +0 e aprimorou a peça na forja, com débito de 24 Cristais. As 55 verificações da rodada de regressão e os três testes focados de entrega passaram. As rotinas de cadastro, verificação e recuperação de senha passaram com SMTP simulado.
- Em amostras de 1,5 s com movimentação na Cripta, a mediana entre quadros foi de 16,7 ms com atrasos artificiais adicionais de 0, 80 e 180 ms. Os percentis 95 foram 66,6, 33,4 e 33,4 ms, com 10, 9 e 6 solicitações e heap JavaScript de 7, 8 e 7 MiB. O tempo de tarefas da página acumulado no Chromium foi 1.057, 1.422 e 1.456 ms. A amostra cobre uma sessão e poucos monstros. Em uma rodada separada de estresse direto no SQLite em WAL, oito instâncias enviaram 640 atualizações sem erro. As transações tiveram mediana de 0,97 ms, percentil 95 de 4,04 ms e máximo de 1.236,49 ms. O pico requer investigação antes de ampliar a concorrência. A carga HTTP, a CPU do servidor e múltiplas invocações aguardam validação.

### Pendências que bloqueiam a Etapa 6

- Migrar as raids e os grupos sincronizados entre contas, as operações de campo das guildas, as rupturas e a campanha completa. Recuperar encontros, objetivos, drops, penalidades e rotas de retorno específicos.
- Integrar o exército de invocações, o domínio de cada habilidade, as técnicas secretas, as árvores avançadas, as missões do Sistema, os contratos e todos os fluxos de patrimônio restantes.
- Concluir a migração e a retirada das rotas legadas depois de validar as substituições. Testar jornadas completas com especialização, Segundo Despertar, invocações e guilda, além de carga concorrente e retomada do serviço em condições de lançamento.

### Continuação da Etapa 5.3 a partir de `84d4841`

| Domínio | Autoridade e integração nesta revisão |
| --- | --- |
| Grupos | Até cinco contas distintas entram por convite de uso limitado pela validade e pelas vagas. O servidor mantém liderança, slot, formação e uma instância persistente por grupo. Os portais normais abrem a incursão em grupo quando o líder escolhe essa formação. Cada integrante envia sua própria sequência de intenções e recebe posição, vida, mana, inimigos e aliados. |
| Combate compartilhado | A mesma simulação arbitra golpes, recargas, colisão e inimigos. A Cura e a suprema do Clérigo ajudam aliados vivos ao alcance. Uma presença ausente por mais de 25 segundos deixa de participar até reconectar. Na vitória, a mesma transação registra as recompensas dos participantes elegíveis. Abandono, derrota, ausência prolongada e falta de participação ficam no histórico sem emitir saque. |
| Fendas e ruptura | Os portais SSS, X e Z usam os cenários existentes e uma cadeia de vitórias após rank oficial SS e Segundo Despertar. O Bosque libera a Fenda Oculta. A ruptura usa a convocação vigente do quadro de Odran e duas ondas em Veyr, com pagamento único no ciclo. A Contraface e a Testemunha usam provações de três fases. |
| Mar e NPCs | Odran emite a convocação de acordo com nível, rank e o relatório de Nharok. É possível embarcar só, com um grupo autenticado ou em raid marítima de guilda com seis NPCs. Os papéis, movimentação, dano e auxílio dos NPCs são calculados no servidor. NPCs não recebem recompensas de jogador. A derrota e a retirada após combate podem consumir XP. A regressão de nível exige pontos livres suficientes para estornar os três pontos daquele nível. |
| Exército | O catálogo compartilhado preserva as entidades LPC originais. Ecos elegíveis são registrados após a luta, com uma tentativa por eco, chance baseada no poder e raridade. O jogador pode nomear, escolher sua prioridade e evoluir por Créditos do Sistema. A simulação mantém até três entidades conforme poder e mana, com custos, recargas, duração, comando e técnicas distintas. As fichas oficiais anteriores com vestígio preservam o grau verificado. |
| Campanha, Sistema e Associação | Seren oferece a entrada no fluxo oficial. O registro avança da primeira vitória na Cripta ao Arquivo Impossível e à Chave Bifurcada das Duas Margens. O epílogo, a contenção, o título de sobrevivência e a testemunha consultam resultados oficiais. Contratos registram o ponto inicial, objetivos, prazo e pagamento na mesma carteira. A missão diária também concede Créditos do Sistema para o Exército. A Vigília, a mudança de classe, o Pulso Duplo e a compensação usam instâncias individuais. A tentativa reserva os Créditos de penalidade e o servidor os devolve na vitória. A contagem de sobrevivência só avança durante a simulação ativa. |
| Segurança e migração | A edição genérica continua restrita a preferências para o slot migrado. Associação, mercado, forja, baús, exército e contratos mantêm o registro separado do save editável. O arquivo original de migração continua vinculado à conta e ao slot. O mesmo resultado de incursão ou contrato pode ser consultado novamente sem novo crédito. |

#### Testes desta continuação

- Duas sessões autenticadas juntaram-se por convite, abriram a mesma Cripta, acompanharam o movimento uma da outra, retomaram após recarregar e saíram independentemente. Em uma segunda verificação, as mesmas sessões e a sequência da incursão sobreviveram ao encerramento e reinício do processo HTTP com um banco de teste no disco.
- Os testes de servidor incluem convites, liderança, recusa de acesso de terceiros, validação de intenções, pagamentos da mesma luta, exclusão de participante inativo da recompensa, economia, aprimoramento, eco de uso único, limite de invocações, custo de mana, convocação marítima, perdas e portas avançadas. As seis classes exercitam as supremas nos testes do núcleo.
- Cinco sessões autenticadas em uma instância executaram 200 intenções HTTP sem rejeição no teste local. O tempo de resposta observado teve mediana de 49,7 ms, percentil 95 de 204,4 ms e máximo de 259,4 ms, sem tráfego WAN. As amostras curtas não dimensionam a capacidade de uma raid nem o número de instâncias suportado em produção.
- No Chromium, a prova oficial de classe abriu pelo painel do Sistema e debitou dois Créditos após a retirada, liberando a Câmara de Compensação. A suíte de 25 testes do servidor verificou também que a Vigília não contabiliza o tempo desconectado.
- Os 180 PNGs e os registros da Coleção de Veyr conferem com a importação original. A suíte de conta usa SMTP simulado.

#### Critérios ainda abertos

- Restam partes da apresentação e dos eventos da campanha original, as cavernas e recompensas marítimas específicas, as raids com vários grupos humanos e operações de campo com as equipes contratadas da guilda.
- Ainda faltam o roteiro e a apresentação completos das provações, missões secretas restantes, árvores de talentos, domínio individual das habilidades e os drops e troféus exclusivos de todas as rotas. A economia do registro principal precisa abranger as transações legadas restantes antes de retirar o fluxo antigo.
- Faltam a revisão final de migração e remoção de todos os caminhos legados, jornadas autenticadas de ponta a ponta com as seis classes e as combinações avançadas, testes de desempenho de raids prolongadas e confirmação de entrega real de e-mails. A Etapa 6 segue bloqueada.

### Raids agrupadas e cavernas na Etapa 5.3

| Sistema | Servidor | Cliente |
| --- | --- | --- |
| Raid de caçadores | Mantém dois grupos de até cinco caçadores, convite, confirmação dos líderes, liderança geral, canal da raid e uma instância persistente. Exige convocação individual de Odran, bloqueia alterações da formação durante a incursão e credita recompensas em uma única transação conforme a contribuição. | Forma e confirma no painel Grupo. A liderança geral embarca em Valdrak com **Raid de caçadores**. Os integrantes acompanham o embarque e consultam o canal da raid na formação ou em combate. |
| Cavernas de Nharok e Vortharys | Após a vitória contra o Primordial, valida a entrada pela posição na ilha, duas ondas da caverna, armadilha, descoberta individual da relíquia, retorno coletivo e conclusão no ancoradouro. | Exibe os cenários originais, a atividade da armadilha e os portais. Cada caçador deve investigar a relíquia para registrar a descoberta. Os participantes presentes devem se reunir para atravessar juntos. |
| Troféus | Usa as chances do arsenal para guardiões convencionais e troféus das variantes, ilhas e Vigília. A relíquia investigada pode ser concedida uma vez por modelo e personagem ao concluir a viagem. A mochila precisa ter vaga. O servidor cria as peças em +0 e valida os requisitos ao equipar. | Usa os modelos e ícones existentes e mostra a peça entregue na conclusão. |

No ambiente de teste local, dez sessões automatizadas autenticadas em dois grupos enviaram 400 intenções HTTP e mantiveram até vinte invocações simultâneas. Mediana de resposta de 35,3 ms, p95 de 159,8 ms e pico de 791,1 ms. Durante 8,12 s, o processo HTTP usou 3,63 s de CPU e teve RSS amostrado de até 20,6 MiB. Nove participantes mantiveram a instância após retirada de um membro e reinício do processo. O limite inicial da raid corresponde à configuração testada. Esses números não estabelecem capacidade em produção nem estabilidade de raids prolongadas.

A suíte de 27 testes de servidor cobre o acesso ao canal, confirmação de formação, recompensa por contribuição, repetição de conclusão, geometria de passagem, armadilha e troféu único. Os testes focados do Chromium verificam coleta de regressão dos grupos, aventura oficial, ilhas e Coleção de Veyr.

### Campanha jogada do registro ao epílogo e patrulhas oficiais

Uma jornada automatizada criou Elara no Chromium e emitiu a licença de Seren. O cenário de teste usou as ações normais do servidor, sem inserir experiência ou vitórias no banco. Elara venceu duas Criptas, recebeu a Chave Bifurcada, passou na avaliação de Auren e atravessou as duas margens. Após recarregar a conta, o Chromium exibiu **Epílogo · A linha apagada**. Este percurso valida os capítulos de abertura existentes. Os eventos e encontros legados ainda precisam de uma revisão de paridade.

O Comando da Associação usa o relógio e a resolução da patrulha no servidor. Seleção do território, rank, credenciais, NPCs, duração, resultado e recompensa são validados antes do crédito. O resultado continua privado até arquivar o relatório, que paga uma vez. A Inteligência arquiva evidências já registradas e emite credenciais com os mesmos dados da campanha oficial. O salvamento genérico do navegador envia somente as preferências de um personagem unificado. Ao iniciar um personagem oficial, o cliente deixa de executar as rotinas legadas de expedição, prova e missão diária.

### Mercado e retorno oficiais

Armeiros e comerciantes regionais voltam ao catálogo do personagem oficial. O registro valida o produto, preço, requisitos, vaga e estoque diário antes de creditar a peça em +0. Pedras de Retorno são compradas na Alquimia e consumidas atomicamente com a retirada nas rotas permitidas. As Fendas Vermelhas, as provações e as operações marítimas mantêm suas próprias condições de saída.

### Auditoria de encerramento da Etapa 5.3

O percurso principal disponível, da licença de Seren ao epílogo das Duas Margens, foi concluído por uma personagem nova em teste automatizado. Os testes também abriram uma raid pelo painel Grupo e pelo embarque em Valdrak, confirmaram a recepção automática de mensagens e entraram nas cavernas das Marés e de Obsidiana com duas contas no Chromium. Nesses cenários, a vitória de superfície foi preparada no banco de teste para verificar as transições. O teste ao vivo de carga usou contas de jogo distintas sob automação.

| Área | Fonte oficial nesta revisão | Pendência para encerrar |
| --- | --- | --- |
| Combate e habilidades | `server/world.py` resolve mana, vida, dano, recargas, invocações e validade da ação. Após vitórias, registra usos que contribuíram para o combate, evolução dos talentos, técnicas de especialização, Égide Rúnica e Pulso do Intervalo. | O tempo de chegada e colisão dos projéteis precisa de paridade completa em `server/world.py` e `src/skills.js`. |
| Campanha e missões | `server/journey.py` e `server/patrols.py` controlam capítulos, provas, créditos, missões diárias da Associação, patrulhas, credenciais e arquivos de Inteligência. A interface exibe dados confirmados e envia intenções. | Cena, diálogos e eventos secundários das rotas continentais ainda precisam de integração em `src/roteiro.js`, `src/expedicoes.js` e `server/world.py`. |
| Itens, comércio e patrimônio | `server/certified_items.py` valida catálogo, estoque diário, cristais, forja, baús, posse, troféus e transferência. A interface usa o arsenal e os modelos existentes. | Faltam regras de coleta e saques de campo, imbuimento, reciclagem e equivalência de algumas receitas entre `src/expedicoes.js`, `src/forja.js` e `server/certified_items.py`. |
| Grupos, raids e cavernas | `server/parties.py`, `server/raids.py` e `server/world.py` controlam formação, embarque, luta, comunicação, contribuição, portas e segredos. | Medir sessões prolongadas e múltiplas instâncias simultâneas antes de ampliar a capacidade publicada. A validação em Chromium cobre duas contas automatizadas. A carga local cobre dez sessões automatizadas. |
| Migração e transição | `server/campaign.py` e `server/migration.py` isolam os registros verificados e preservam os originais arquivados. O salvamento genérico fica restrito às preferências após a migração. | As partidas legadas continuam disponíveis para personagens ainda não migrados. `src/save.js`, `src/combat.js`, `server/campaign.py` e `server/migration.py` concentram a retirada após comprovar a paridade restante e testar recuperação em homologação. |

A rodada de regressão registrou 57 testes de Chromium aprovados. A suíte do servidor passou em 31 testes, além das verificações de salvamento, baú da conta e autenticação. A verificação de e-mail usou SMTP simulado. O backup SQLite da prévia passou em `quick_check` e `foreign_key_check`. Os 180 PNGs da Coleção de Veyr foram comparados byte a byte com o ZIP original.

A Etapa 5.3 permanece em validação. A avaliação de prontidão mantém a Etapa 6 bloqueada pela paridade de jogabilidade, encerramento dos fluxos legados e validação prolongada do multiplayer.


### Validação a partir de `c9fae91`

A versão em homologação mantém personagens, NPCs e monstros LPC sobre os cenários 2.5D semirrealistas. O HUD, a autenticação e as animações aprovadas usam os mesmos componentes. A comparação dos 180 PNGs da Coleção de Veyr com o ZIP original foi feita byte a byte. O catálogo continua com 36 elmos, 36 peitorais e 36 armas.

| Domínio | Dados oficiais e validação | Pendências |
| --- | --- | --- |
| Combate, atributos e experiência | O servidor valida as intenções, posição, mana, recargas, atributos, nível, XP e golpes. A flecha, o disparo de cajado e os projéteis da técnica e da suprema do Arqueiro têm tempo de voo calculado pelo servidor. O alvo pode sair da trajetória ou alcançar cobertura antes do impacto. A proficiência sobe por acertos válidos da arma e conserva o bônus progressivo. O treino diário valida oito acertos e duas defesas ou esquivas, com prêmio de 25 Cristais e prática, sem XP de combate. | Revalidar todas as armas e classes nas rotas avançadas e as diferenças entre seus roteiros anteriores. |
| Coleta e patrimônio | As seis expedições usam marcos do mapa e distância com linha livre. Mover-se ou sofrer dano interrompe a coleta. O veio do Bosque se esgota por personagem. O servidor registra o material, os Cristais, o saque em +0 e o estado de coleta na mesma transação. Inventário, baús, catálogo e compras permanecem sob o registro oficial. | Homologar as rotas com personagens de ranks variados e revisar os saques de salas laterais das Fendas. |
| Forja | O servidor determina preço, insumos, chance e proteção após falha. Aprimorar, imbuir, engastar, proteger e reciclar usam as abas existentes. A forja vai a +15, e a transação de falha mantém a peça e aumenta a chance da tentativa seguinte. O desconto de ingresso da guilda da forja vem da filiação registrada. Doações das fichas legadas não interferem na receita oficial. | Validar no ambiente de homologação o comportamento de equipamentos antigos e com bônus especiais. |
| Campanha e Sistema | Seren, Auren, o Intervalo e o epílogo continuam vinculados às vitórias oficiais. Os relatos continentais, os encontros de patrulha e os contratos de mineração e coleta usam o resultado registrado. Relatos liberam diálogos no Atlas e os contratos consideram apenas o que foi produzido após o aceite. A Capela condiciona a descoberta da passagem oculta à derrota do guardião e ao regresso. | Falta a revisão de paridade dos eventos secundários fora das seis expedições, incluindo câmaras laterais das Fendas. |
| Invocações, guildas e grupos | A extração, o grau e a convocação usam o Exército oficial. Grupos e raids usam uma instância partilhada. O encerramento por prazo agora grava o resultado antes de reutilizar uma formação, mesmo quando todos saíram sem enviar a última intenção. As operações da Associação, os contratos e as autorizações de guilda consultam o registro persistido. | Homologar cenários com todas as classes e funções nos dois grupos e medir carga em mais de uma instância simultânea. |
| Legado e recuperação | O SQLite preserva o arquivo versionado da ficha original e do registro anterior por conta e slot. A aventura oficial restringe o save genérico a preferências. Os itens, níveis, saldos e feitos da ficha antiga não viram patrimônio verificado por valor declarado pelo navegador. | As sessões não migradas ainda usam os caminhos legados. A retirada geral depende da paridade de jogabilidade e de uma validação de migração e recuperação com dados representativos. |

Testes adicionais reproduziram reenvio de forja, consumo em caso de falha, reciclagem de peça protegida, coleta fora da distância autorizada, interrupção e retomada a partir do SQLite, esgotamento persistente do veio, contrato com objetivo forjado, recebimento repetido e colisão tardia dos projéteis. A suíte de conta validou cadastro, login e recuperação com SMTP simulado. A prévia não tem SMTP configurado. A cópia SQLite feita antes de recarregar a prévia passou em `quick_check` e `foreign_key_check`.

Um ensaio separado usou dez contas autenticadas, dois grupos de cinco e fichas preparadas no banco isolado do teste. O combate, as invocações, a derrota e a vitória em Nharok ocorreram por ações HTTP, sem escrever o resultado no banco. As dez contas venceram e receberam a recompensa uma vez. Repetir o encerramento devolveu o mesmo saldo. O ensaio confirmou derrota das dez contas em uma nova incursão sem nova recompensa de vitória.

O roteiro reproduzível de estabilidade roda com `node tests/raid-stability.mjs` em Linux, depois de instalar as dependências. Abre um SQLite e um servidor isolados, forma dois grupos de cinco, registra invocações simultâneas, reinicia o processo durante o combate, autentica novamente uma conta e mede latência HTTP, pico amostrado de RSS e CPU. A duração mínima é de 30 minutos. O ensaio usa tráfego local e perfis preparados para manter o combate. Os dados do teste não dimensionam a capacidade do VPS.

A Etapa 5.3 segue aberta. A retirada dos fluxos legados, as paridades registradas na matriz e a validação da revisão candidata são critérios de encerramento. A Etapa 6 permanece bloqueada.
