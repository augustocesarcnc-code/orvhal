# Auditoria de Orvhal 0.4 — O Despertar do Sistema

**Escopo:** abertura jogável da branch `desenvolvimento/0.4`, a partir de `a465734`. Foram usadas três fontes de evidência: uma jornada a partir de um personagem novo, testes automatizados de sistemas e leitura da implementação. As propostas mantêm personagens e monstros LPC, cenários 2.5D semirrealistas e interface holográfica azul e roxa.

## Jornada jogada

Criei **Íria da Névoa** no primeiro espaço de uma sessão de navegador sem saves. Escolhi Tanque em Status, caminhei até Maelis, entrei na Associação, emiti a licença com Seren e convoquei os quatro NPCs pelo menu Grupo. Entrei e concluí a Cripta de rank E. Distribuí os pontos e fui ao mercado antes de usar a Chave Bifurcada. Atravessei a Cripta e o Pântano nas duas margens, sem a equipe, até o epílogo.

A jornada usou os controles da interface e a opção **Auto** existente nas Fendas. O navegador avançou o relógio da simulação em passos fixos, com aleatoriedade reproduzível. O personagem começou no nível 1, com 30 de ouro, duas poções e nenhum equipamento. Nenhum save, atributo, inimigo ou contador foi alterado para alcançar o epílogo. Os números abaixo são dessa ocorrência e dependem da composição e dos drops.

| Marco | Nível / rank oficial | Abates / Fendas oficiais | Ouro / ecos |
| --- | --- | --- | --- |
| Criação | 1 / E | 0 / 0 | 30 / 0 |
| Primeira Cripta, Sistema aberto | 3 / E | 19 / 1 | 142 / 15 |
| Epílogo após a Fenda dupla | 6 / E | 57 / 1 | 408 / 55 |

O retorno da primeira Cripta deixou oito pontos livres. No epílogo, havia 21 sigilos e nove peças em +0 na mochila, incluindo compra e saque. A prova privada alimenta o nível e os abates, enquanto a contagem de Fendas oficiais ficou em uma. Isso explica parte da diferença entre nível 6 e rank E. A jornada com Auto mede o caminho executável e a consistência de progressão. A avaliação de leitura de ataques e dificuldade manual usa os comportamentos observados e a inspeção das regras. Falta uma amostra de jogadores manuais por classe e dispositivo.

## Avaliação por área

| Área | Evidência e avaliação | Prioridade predominante |
| --- | --- | --- |
| Experiência inicial e objetivos | Criação e personalização funcionam. A primeira classe gratuita está em Status e o tutorial leva à Cripta. Antes da correção, a trilha principal exigia deduzir que Maelis dá acesso à recepção e que Seren emite a licença. | Alta |
| Imersão narrativa | O registro datado do futuro e a manifestação durante a Cripta são promessas claras. Os capítulos registram as falas principalmente em texto de painel. Auren e Seren precisam de cenas reativas e da consequência visível de cada revelação. | Alta |
| Sistema | A manifestação, a chave, a travessia encadeada e o epílogo funcionam. Ecos, sigilos e fragmentos dão uma direção própria. Depois do epílogo, o ciclo depende da repetição de tarefas e provas já conhecidas. O próximo arco precisa produzir escolhas e consequências novas. | Alta |
| Nível, rank, perícias e reputação | Nível, rank, proficiência de arma, prática das habilidades, forja e reputação têm estados próprios. Falta mostrar ao jogador, junto do ganho, qual trilha recebeu crédito e quais requisitos ainda o separam do próximo rank. A avaliação emite um valor de energia, mas o limiar efetivo vem da lista de feitos. | Alta |
| Combate e habilidades | Avanço, cura e habilidades de área criam escolhas distinguíveis. O Auto derrotou os três guardiões da jornada. No primeiro, a personagem passou por 111 de 151 de vida em uma amostra durante a luta. Isso indica viabilidade da composição testada, com dificuldade solo e manual ainda a medir. | Alta |
| Monstros e chefes | A perseguição segue diretamente a posição do jogador e respeita paredes. Existem padrões de área, com repetição a cada três Fendas pelo código. É possível diferenciar imagem e nome sem exigir outra leitura de posicionamento. Priorizar três comportamentos com aviso, ação e recuperação visíveis. | Alta |
| Economia, recompensas e drops | Os primeiros ganhos permitem gastar após a Cripta. Peças novas começaram em +0 e a sessão não dependeu de forja para avançar. Há muitas fontes de ouro e um conjunto reduzido de decisões de gasto no início. Medir ouro líquido, consumíveis e uso de equipamento por capítulo antes de rebalancear. A coleta automática continua funcionando. | Média |
| Forja | Exibe custo, chance e proteção acumulada. A suíte verifica falha, preservação da peça e persistência de +15. A descoberta dos materiais que faltam depende de abrir outras telas. Faltam ligações claras entre componente, fonte e melhoria desejada. | Média |
| Associação, guildas e grupos | O espaço físico, o registro e a avaliação já dão propósito a Veyr. Grupos de NPCs, filiação, administração local e mandato de guilda existem. Guildas seguem locais ao personagem. A interface precisa explicar esse escopo e os papéis do grupo. | Média |
| Patrulhas e delegações | O atlas mostra equipe, território, chance, tempo e relatório. Hoje o resultado é definido no despacho e a interação seguinte é recolher. O contador antes remontava a janela toda, com perda de foco. A próxima etapa deve acrescentar decisões de risco e aproveitamento do relatório. | Média |
| Fendas e expedições | A dupla encadeia dois mapas reais e preserva a vida na transição. Cripta, Vigília, ocultas, expedições, instabilidade, rupturas e guildas aproveitam sistemas existentes. A Central revela o rank após a avaliação, com pouca consequência jogável para a investigação da ameaça. O cronômetro oficial da fase volta a ser contado após reabrir o jogo. | Alta |
| Menus e identidade visual | O mapa, a silhueta dos sprites e o painel extraordinário são a identidade mais forte. Missões públicas, contratos privados, Despertar, Campanha/Sistema e Status repartem tarefas que o jogador percebe como uma só jornada. O objetivo atual deve apontar para as telas que já existem. Em Veyr, manter o interior e seus balcões como pontos visuais de referência. | Média |
| Desempenho e persistência | O jogo salva JSON local por personagem. As provas registram o início, mas recarregar a página encerra a tentativa conforme a regra atual. As arenas e a progressão exigem perfis de renderização em aparelhos reais. Medir desenho, UI e gravação separadamente antes de otimizar por suposição. | Alta |
| Contas | Revisão defensiva confirmou derivação de senhas por scrypt, cookies HttpOnly e SameSite, Secure no HTTPS, sessão revogável e links com expiração. Os testes usam SQLite isolado e entrega simulada. A prévia retornou `emailAvailable: false`; a entrega de verificação e recuperação depende de SMTP configurado. A autenticação e os personagens locais ainda não têm vínculo de identidade. | Crítica para lançamento com contas |

## Verificação após as correções

Uma segunda jornada também partiu do primeiro espaço vazio e chegou ao epílogo. Nessa volta, aprimorei o elmo de +0 para +1, entrei nas Lâminas de Veyr e despachei uma patrulha. Aguardei o retorno pelo relógio normal, arquivei o relatório e recarreguei a página. Campanha, rank, ouro, abates, sigilos e equipamento persistiram.

Na prévia publicada, usei Chromium sem cache inicial e duas larguras. Da navegação à criação jogável, as amostras foram 4,1 s em desktop e 1,8 s no emulador de toque. O navegador observou cerca de 1,39 MB de transferência e 126–127 recursos. Em uma janela de 90 quadros em Veyr, a mediana dos intervalos foi 33,3 ms em desktop e 16,7 ms na emulação, com p95 de 33,4 ms em ambos. São duas medições locais e sequenciais, feitas enquanto outros testes rodavam. Elas não caracterizam desempenho em celulares físicos nem em grandes batalhas.

## Referências de qualidade

- **Diablo IV** é um parâmetro de clareza dos itens. A comparação de atributos e os efeitos do saque no chão ajudam a decidir rápido. Orvhal já tem cores e ícones. Deve ligar o saque à decisão seguinte, mostrando ganho de atributo e compatibilidade no fluxo de equipar e forjar.
- **Hades** dá valor narrativo à volta de cada incursão. Uma fala nova ou uma mudança no refúgio dá contexto ao que ocorreu. Em Orvhal, Seren e Auren podem reagir ao retorno, ao registro duplicado e ao que ocorreu em cada margem. Os diálogos e o mistério do Intervalo são próprios do jogo.
- **Final Fantasy XIV** é referência de leitura do ataque inimigo, com antecipação, área e resolução reconhecíveis. Os círculos de Orvhal cumprem o básico. O próximo passo é distinguir os sinais por intenção, manter contraste sobre a arte e usar as animações LPC e efeitos existentes para indicar a janela de reação.
- A referência a **Solo Leveling** cabe na sensação de evolução privada e na diferença entre poder percebido e rank oficial. Em Orvhal, a fantasia própria está nos registros impossíveis e no Intervalo. Vale ligar as recompensas a decisões com custo ou a descobertas com consequências em Veyr.

## Correções aplicadas nesta auditoria

1. A Campanha e o HUD indicam Maelis e Seren no primeiro capítulo. A Campanha oferece acesso direto à seleção de classe de Status. O tutorial ensina poções e identificação de saque.
2. O portal abre ao derrotar o guardião. Atravessar entrega o saque ainda no chão, incluindo antes da troca de margem. Drops procuram piso caminhável, com retorno à posição da criatura se a posição sorteada for inválida.
3. Os papéis dos NPCs são compartilhados entre grupo, incursões, delegações e guildas. As convocações individuais deixam de incrementar o contador de Fendas em grupo.
4. O cronômetro da patrulha atualiza apenas o texto e o botão de resgate. O resgate valida o fim da operação e a identidade do registro. Mensagens extraordinárias preservam seu tempo de exibição enquanto uma janela está aberta, deixando livre a leitura do painel.
5. A prévia ganhou um supervisor com bloqueio de instância, registro de saídas e reinício com intervalo. A correção foi exercitada com um banco e uma porta separados.

## Prioridades para as próximas versões

| Nível | Desenvolvimento necessário | Critério de aceite |
| --- | --- | --- |
| **Crítica** | Vincular personagens à identidade antes de oferecer contas como sincronização. Planejar importação explícita dos saves locais, isolamento por conta e recuperação por backup. Configurar e validar SMTP real antes de prometer recuperação externa. | Duas contas no mesmo dispositivo acessam apenas os próprios personagens. O titular recupera a conta e mantém o progresso. Exportação, restauração e migração são testadas em cópias. |
| **Alta** | Criar o próximo arco do Intervalo com falas em contexto, uma escolha com consequência e um objetivo de exploração. Melhorar leitura dos requisitos e da origem de cada recompensa. | Jogadores novos identificam o próximo objetivo sem consultar menus por tentativa e erro e conseguem explicar as diferenças entre nível, rank e ressonância. |
| **Alta** | Criar identidades mecânicas para o Rei Ossário e o Afogado. Variar famílias de monstros, alcance, recarga e movimentação. Testar solo, com quatro NPCs, no teclado e no toque. | Cada guardião tem sinais distintos e uma janela clara de reação. Medir tentativas, duração, dano recebido, mortes e consumíveis por classe. |
| **Alta** | Persistir as fases oficiais com transições bem definidas. Avaliar retomada de provas privadas e recuperação do servidor após suspensão integral. | Reabrir o ambiente ou a aplicação mantém progresso, operações e situação registrada sem repetir cobrança ou recompensa. |
| **Média** | Colocar diária e contratos nos fluxos existentes, com objetivo destacado e links contextuais. Dar efeitos práticos ao relato da patrulha e revisar a economia e as recompensas de guilda com uma amostra maior de partidas. | Aba acessada a partir do objetivo tem ação clara. Repetição gera uma escolha ou um relato diferente e os gastos da forja permanecem legíveis. |
| **Baixa** | Polir encaixes de armas por direção, silhuetas dos NPCs, sombras, contraste do minimapa e efeitos acima de +7. | Comparativos no mesmo enquadramento em desktop e celular mostram leitura melhor com a arquitetura LPC e a arte 2.5D preservadas. |

## Operação da prévia

O portal HTTP na porta 3000 continuava configurado, mas estava sem processo escutando no retorno desta tarefa. A tentativa anterior baseada em `nohup` também desapareceu, sem traceback da aplicação. Não há evidência do sinal que encerrou aquele processo. Esta instância não oferece `/run/codex/preview.py` e o gerenciador de serviços de usuário estava indisponível.

A prévia passa a usar `server/preview.sh`. O supervisor roda em sessão desacoplada com `setsid`, enquanto os arquivos e o SQLite ficam no volume persistente. Em um ensaio isolado, o processo Python recebeu TERM e foi substituído automaticamente. O endpoint de sessão voltou a retornar HTTP 200. Uma suspensão integral da máquina ainda pode encerrar o supervisor; nesse caso, execute novamente o comando abaixo depois de o ambiente despertar, usando a origem do portal configurado.

```bash
setsid -f bash server/preview.sh CAMINHO_SITE CAMINHO_SQLITE ORIGEM_HTTPS \
  >> CAMINHO_LOG 2>&1 < /dev/null
```

A raiz estática e o banco devem estar em caminhos diferentes. Use `/v0.4/` no portal privado. O arquivo de log deve ficar fora da raiz pública.
