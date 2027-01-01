# Documento mestre do Orvhal

A evolução atual, a matriz de auditoria e as etapas jogáveis estão no [Projeto Ascensão](PROJETO-ASCENSAO.md). A [Era das Guildas](PROJETO-ASCENSAO.md#etapa-5--era-das-guildas) documenta as sedes, os contratos, as crises e os limites de persistência. A [Consolidação das Guildas](PROJETO-ASCENSAO.md#etapa-51--consolidação-das-guildas) descreve as plantas exclusivas e o registro certificado por Auren. A [Etapa 5.2](PROJETO-ASCENSAO.md#etapa-52--núcleo-do-servidor-e-integridade-do-mundo) registra a migração do combate e do patrimônio certificados. A [Etapa 5.3](PROJETO-ASCENSAO.md#etapa-53--unificação-do-núcleo-autoritativo) acompanha a unificação em validação, a migração de personagens e os bloqueios da Etapa 6. Os [grupos sincronizados, o Exército e as operações oficiais](PROJETO-ASCENSAO.md#continuação-da-etapa-53-a-partir-de-84d4841) estão registrados no histórico da implementação. A [auditoria de encerramento](PROJETO-ASCENSAO.md#auditoria-de-encerramento-da-etapa-53) reúne a matriz atual, os testes de raid e os critérios ainda abertos. A [validação a partir de `c9fae91`](PROJETO-ASCENSAO.md#validação-a-partir-de-c9fae91) registra as mudanças de coleta, forja, projéteis, expedições e raids. A implantação usa o [guia de atualização e recuperação do VPS](VPS-ERA-DAS-GUILDAS.md).

## Histórico e critérios já aceitos

A fundação, interface e ambientes descritos nas versões anteriores continuam parte do projeto. A direção 2.5D de Veyr, da Cripta e do Bosque faz parte dos critérios de continuidade.

- [Fundação 0.2](AUDITORIA.md)
- [Mundo 0.3.1](MUNDO.md)
- [A Era dos Caçadores 0.3.2](ERA-DOS-CACADORES.md)

A seção abaixo é o pedido mestre da 0.3.3. Ela descreve o produto planejado, com entregas jogáveis independentes de A a F. A documentação de cada etapa registra o que foi implementado e validado.

# ORVHAL 0.3.3 — A ASCENSÃO DOS CAÇADORES

Amplie o documento mestre de desenvolvimento do Orvhal com os requisitos abaixo.

Preserve todas as funcionalidades e a qualidade artística aprovadas nas versões anteriores.

O objetivo é transformar Orvhal em um universo vivo de caçadores, inspirado na atmosfera, na organização social, nas incursões e na progressão sobrenatural de Solo Leveling, mantendo personagens, história, identidade e materiais originais.

## 1. Autenticação e contas

Implemente uma infraestrutura real de autenticação e persistência.

Crie:

- Tela de login.
- Cadastro de conta.
- Recuperação de senha por e-mail.
- Redefinição segura de senha.
- Verificação de e-mail.
- Gerenciamento de sessões.
- Logout.
- Proteção contra tentativas excessivas de login.
- Configurações de conta.

Utilize armazenamento seguro de senhas, autenticação no servidor e banco de dados persistente.

Não armazene senhas em texto puro ou LocalStorage.

Não apresente autenticação simulada como autenticação real.

Caso seja necessária infraestrutura externa, documente as dependências e configure o que estiver disponível.

## 2. Tela inicial cinematográfica

Crie uma tela de entrada com arte original em 2.5D, utilizando os próprios personagens, classes, monstros, portais e elementos do universo de Orvhal.

Utilize como referência a atmosfera sombria e sobrenatural de Solo Leveling: Arise.

Inclua:

- Logotipo de Orvhal.
- Personagens em destaque.
- Portal dimensional animado.
- Partículas ambientais.
- Movimento de câmera discreto.
- Efeito de paralaxe.
- Música temática.
- Transições cinematográficas.
- Interface de login elegante e minimalista.

Não utilize personagens de outras franquias ou imagens protegidas.

A tela inicial deverá possuir qualidade artística equivalente ou superior aos cenários aprovados de Veyr.

## 3. Criação e seleção de personagens

Permita até três personagens por conta.

Crie uma tela profissional de seleção de personagens.

Cada personagem deverá possuir:

- Nome.
- Classe.
- Nível.
- Rank.
- Aparência.
- Equipamentos.
- Tempo de jogo.
- Última localização.
- Progressão individual.

Permita personalizar:

- Base masculina ou feminina.
- Cabelo.
- Cor do cabelo.
- Tom de pele.
- Aparência facial, conforme os assets disponíveis.
- Classe inicial.

Apresente uma pré-visualização real do personagem.

Implemente confirmação segura para exclusão de personagens.

Cada personagem deverá possuir inventário, atributos, missões, equipamentos, habilidades e progressão independentes.

## 4. Baú compartilhado

Crie um banco físico em Veyr.

Implemente:

- Baú individual.
- Baú compartilhado entre os três personagens da conta.
- Depósito e retirada de itens.
- Organização por categorias.
- Busca e filtros.
- Expansão de capacidade.
- Proteção contra duplicação de itens.
- Histórico de movimentações.

Itens vinculados ao personagem ou relacionados a missões não poderão ser transferidos indevidamente.

Todas as movimentações deverão ser validadas no servidor quando a infraestrutura estiver disponível.

## 5. Associação dos Caçadores

Crie um edifício próprio, com cenário interior original em 2.5D, acessível fisicamente em Veyr.

A Associação deverá ser a instituição responsável pela organização dos caçadores e pela segurança dos territórios.

Crie os seguintes departamentos:

- Registro de caçadores.
- Avaliação de rank.
- Administração de guildas.
- Recrutamento para incursões.
- Central de inteligência.
- Central de patrulhas.
- Delegação de operações.
- Recompensas oficiais.
- Arquivo e histórico.

Cada departamento deverá possuir NPCs, identidade visual, equipamentos e funcionalidades próprias.

## 6. Registro de caçadores

Ao iniciar a jornada, o personagem deverá passar pelo processo de registro na Associação.

Crie uma identificação oficial contendo:

- Nome.
- Classe.
- Rank.
- Guilda.
- Número de registro.
- Histórico de incursões.
- Reputação.
- Especialização.

A identificação deverá evoluir conforme o progresso do personagem.

## 7. Avaliação e reavaliação de rank

Separe o nível individual do personagem de sua classificação oficial.

Ranks:

E, D, C, B, A, S e SS.

O aumento de nível não deverá alterar automaticamente o rank oficial.

O jogador deverá solicitar uma avaliação na Associação.

Crie uma sala de avaliação com:

- Cristal de medição de energia.
- Animação de manifestação de poder.
- Avaliação de atributos.
- Avaliação de capacidade de combate.
- Provas práticas quando necessário.
- Resultado oficial.
- Atualização da identificação de caçador.

Permita reavaliações quando o jogador atingir os requisitos necessários.

Crie apresentações especiais para classificações S e SS.

## 8. Sistema completo de guildas

A criação de guildas deverá ocorrer exclusivamente na Associação dos Caçadores.

Somente caçadores Rank S ou SS poderão fundar uma guilda.

Implemente:

- Nome.
- Emblema personalizável.
- Descrição.
- Registro oficial.
- Taxa de fundação.
- Recrutamento.
- Convites.
- Solicitações de entrada.
- Aprovação de membros.
- Hierarquia.
- Permissões.
- Chat.
- Avisos.
- Histórico.
- Reputação.
- Nível da guilda.
- Cofre compartilhado.
- Registro de contribuições.

Cargos:

- Mestre.
- Vice-mestre.
- Oficiais.
- Membros.
- Recrutas.

Crie progressão de capacidade e benefícios conforme o desenvolvimento da guilda.

## 9. Conteúdo exclusivo de guildas

Implemente:

- Fendas especiais.
- Incursões de guilda.
- Contratos da Associação.
- Expedições coletivas.
- Missões semanais.
- Operações de emergência.
- Bosses especiais.
- Recompensas coletivas.
- Sede de guilda.
- Evolução da sede.
- Melhorias e benefícios coletivos.

As guildas deverão possuir funções relevantes, não apenas nome e emblema.

## 10. Sistema de grupos

Limite os grupos a cinco integrantes.

Implemente:

- Criação de grupo.
- Convites.
- Aceitação e recusa.
- Líder.
- Transferência de liderança.
- Expulsão.
- Saída voluntária.
- Indicadores de vida e mana.
- Classe e rank dos integrantes.
- Localização.
- Estado de conexão.
- Verificação de prontidão.
- Chat de grupo.
- Distribuição de recompensas.
- Entrada coletiva em Fendas.

Permita completar vagas com caçadores NPCs enquanto o multiplayer real não estiver disponível.

Identifique claramente os NPCs.

A composição dos grupos deverá valorizar diferentes classes, incluindo tanque, curandeiro e personagens ofensivos.

## 11. Central de patrulhas e delegações

Reconstrua o sistema de patrulhas como uma central estratégica de operações.

Crie um mapa interativo apresentando:

- Territórios.
- Rotas.
- Ameaças.
- Fendas detectadas.
- Áreas instáveis.
- Operações disponíveis.
- Pontos de interesse.
- Equipes em atividade.

Tipos de operações:

- Reconhecimento.
- Investigação.
- Escolta.
- Resgate.
- Caçada.
- Contenção.
- Coleta de recursos.
- Proteção de território.
- Investigação de Fendas ocultas.

Permita selecionar integrantes e definir equipes.

Considere rank, classe, atributos, equipamentos, dificuldade e composição para calcular resultados.

Apresente antecipadamente:

- Duração.
- Risco.
- Requisitos.
- Probabilidade de sucesso.
- Recompensas possíveis.

Implemente relatórios de operações com acontecimentos, descobertas, recompensas e consequências.

Evite que o sistema seja apenas um cronômetro com recompensas automáticas.

## 12. O SISTEMA — MECÂNICA CENTRAL

Reconstrua completamente o Sistema como uma entidade sobrenatural e misteriosa que acompanha individualmente o jogador.

O Sistema deverá ser independente da Associação dos Caçadores.

A Associação representa a classificação pública do personagem.

O Sistema representa sua evolução sobrenatural particular.

Crie uma narrativa original que explique gradualmente sua existência.

O jogador deverá descobrir o Sistema através de um acontecimento importante da campanha.

## 13. Interface do Sistema

Crie uma interface holográfica original, com aparência tecnológica e sobrenatural.

Utilize:

- Transparência.
- Bordas luminosas.
- Azul elétrico.
- Tipografia elegante.
- Efeitos sonoros exclusivos.
- Animações de materialização.
- Transições cinematográficas.

As notificações pessoais deverão aparecer no centro inferior da tela.

Notificações importantes poderão surgir no centro da tela.

Alertas mundiais da Associação deverão aparecer no centro superior.

Não confunda as mensagens da Associação com as mensagens privadas do Sistema.

Crie histórico de notificações e controle de prioridade.

## 14. Missões diárias do Sistema

Crie desafios relacionados à evolução individual:

- Treinamento de força.
- Treinamento de resistência.
- Treinamento de agilidade.
- Treinamento de combate.
- Eliminação de criaturas.
- Utilização de habilidades.
- Exploração.

Os desafios deverão ser realizados através de mecânicas jogáveis.

Recompensas possíveis:

- Pontos de atributos.
- Experiência.
- Recuperação de vitalidade.
- Recuperação de mana.
- Materiais.
- Baús misteriosos.
- Chaves especiais.

As missões deverão possuir progressão e dificuldade adaptadas ao personagem.

## 15. Missões especiais e secretas

Implemente:

- Missões de emergência.
- Missões ocultas.
- Missões de sobrevivência.
- Desafios de evolução.
- Provas de classe.
- Missões de Despertar.
- Missões de mudança de classe.
- Missões relacionadas à história.
- Missões condicionais desbloqueadas por acontecimentos específicos.

Algumas missões deverão aparecer inesperadamente durante a exploração ou combate.

Crie escolhas e consequências coerentes.

Não revele antecipadamente todos os segredos do Sistema.

## 16. Evolução individual

Permita que o Sistema conceda pontos distribuíveis nos atributos:

- Força.
- Agilidade.
- Vitalidade.
- Inteligência.
- Percepção.

Revise a compatibilidade com os atributos existentes.

Cada atributo deverá produzir efeitos reais e mensuráveis.

Crie uma janela de distribuição de pontos, com pré-visualização das mudanças.

Implemente:

- Evolução de habilidades pelo uso.
- Proficiência com armas.
- Habilidades passivas.
- Desbloqueios condicionais.
- Títulos especiais.
- Resistências.
- Evoluções de classe.

O jogador deverá perceber sua evolução visualmente e durante o combate.

## 17. Inventário e loja do Sistema

Crie funções sobrenaturais desbloqueáveis conforme a narrativa:

- Inventário especial.
- Recompensas armazenadas.
- Chaves dimensionais.
- Itens misteriosos.
- Loja exclusiva do Sistema.
- Moeda própria obtida por desafios.

Não confunda a loja do Sistema com os comerciantes convencionais de Veyr.

Balanceie sua economia para não tornar as lojas e a forja irrelevantes.

## 18. Fendas exclusivas do Sistema

Crie Fendas especiais acessíveis através de chaves dimensionais.

Essas Fendas deverão possuir:

- Requisitos ocultos.
- Desafios individuais.
- Objetivos especiais.
- Inimigos exclusivos.
- Bosses.
- Recompensas únicas.
- Eventos narrativos.
- Possibilidades de evolução.

Diferencie as Fendas do Sistema das incursões públicas organizadas pela Associação.

## 19. Classes secretas

Prepare a arquitetura para classes secretas obtidas exclusivamente por desafios especiais.

Crie futuramente uma classe original relacionada ao domínio de essências abissais, capaz de vincular criaturas derrotadas e invocá-las em combate.

Desenvolva regras próprias, limitações, progressão e identidade narrativa.

Não copie diretamente personagens, nomes, habilidades ou acontecimentos de Solo Leveling.

## 20. Imersão do mundo

Faça com que o mundo continue transmitindo atividade enquanto o jogador estiver conectado.

Implemente:

- Caçadores circulando pela cidade.
- NPCs treinando.
- Equipes sendo convocadas.
- Guildas recrutando.
- Fendas sendo detectadas.
- Patrulhas retornando.
- Mercadores trabalhando.
- Guardas patrulhando.
- Eventos regionais.
- Alertas de emergência.

Utilize comportamentos reais de NPCs, sem apresentá-los como jogadores humanos.

## 21. Infraestrutura multiplayer

Prepare o Orvhal para uma arquitetura online real.

Separe cliente e servidor.

Implemente persistência de:

- Contas.
- Personagens.
- Inventários.
- Equipamentos.
- Baús.
- Guildas.
- Grupos.
- Progressão.
- Missões.
- Economia.
- Histórico.

Valide no servidor as operações críticas.

Implemente controles contra duplicação de itens, manipulação de atributos, alteração indevida de moedas e recompensas.

Não utilize LocalStorage como fonte de verdade para funcionalidades online.

## 22. Organização do desenvolvimento

Divida esta atualização em etapas independentes:

0.3.3A — Autenticação, contas, seleção de personagens e baús.

0.3.3B — Associação dos Caçadores, registro e avaliação de rank.

0.3.3C — Guildas, grupos, recrutamento e delegações.

0.3.3D — O Sistema, notificações, atributos e missões.

0.3.3E — Fendas especiais, evolução sobrenatural e integração narrativa.

0.3.3F — Testes, segurança, balanceamento e otimização.

Mantenha uma versão jogável ao final de cada etapa.

## 23. Regras obrigatórias

- Preserve os cenários 2.5D aprovados.
- Preserve as funcionalidades existentes.
- Não utilize interfaces genéricas ou placeholders como entrega final.
- Não simule autenticação, multiplayer ou persistência real.
- Não remova progresso durante migrações sem autorização.
- Realize testes automatizados e inspeções visuais.
- Registre commits intermediários no GitHub.
- Disponibilize prévias jogáveis.
- Documente dependências e limitações.
- Não avance para a versão 0.4 sem aprovação.

Incorpore todos estes requisitos ao documento mestre do Orvhal.

Conclua e valide as pendências da versão 0.3.2 antes de iniciar a versão 0.3.3A.

Não entregue somente um planejamento. Execute efetivamente o desenvolvimento por etapas.
## Associação dos Caçadores e saque de campo

Equipamentos novos passam pelo gerador de itens. Saques de monstros e chefes, baús, recompensas de operações e compras começam em +0. A forja continua responsável por +1 a +15. A migração preserva as melhorias, gemas e vínculos de equipamentos existentes. Material, raridade, qualidade, requisitos, bônus e aprimoramento têm funções separadas. O balanceamento atual mantém nível 1 e rank E como requisitos de equipamentos.

O jogador pode segurar Tab para revelar nomes e quantidades no chão ou escolher o modo alternado nas configurações. A coleta manual depende de distância e caminho livre. Inventário e rótulos compartilham as cores de raridade. Os feixes do saque e os sons variam por raridade.

| Setor | Sistema integrado |
| --- | --- |
| Recepção e arquivo | Licença com retrato, identidade, serviços, credenciais e avaliações |
| Cristal de avaliação | Requisitos de Despertar existentes, medição de atributos e promoção oficial de E a SS |
| Departamento de guildas | Guildas de NPCs, filtros, solicitações e fundação local a partir de S |
| Central de incursões e sala de estratégia | Fases dinâmicas de Fendas, disponibilidade, convocação e grupo de até cinco incluindo o jogador |
| Comando de operações | Delegações no atlas, composição de equipe, chance prevista, recompensas e relatórios |
| Arquivo de inteligência | Ameaças, descobertas comprovadas e credenciais para investigações |
| Mural de contratos | Objetivos da Associação vinculados aos contadores de campo, prazos e reputação |

Maelis orienta o acesso ao interior em Veyr. A identificação dos balcões é feita no cenário e as interações funcionam pela tecla E ou pelo botão contextual. A campanha e as expedições de campo continuam disponíveis. O treinamento conserva o salão em Veyr e os contadores de proficiência. As notificações oficiais da Associação aparecem no alto e as privadas do Sistema aparecem junto à base.

A reputação individual é calculada a partir de Fendas, incursões e rupturas, mais o mérito obtido com contratos, operações e descobertas. O rank oficial é persistido separadamente do nível. No primeiro carregamento, personagens anteriores recebem o maior rank compatível com seus requisitos já alcançados. Avaliações futuras são registradas por Auren. Delegações antigas seguem seu prazo e recompensa originais. O registro de guilda e o recrutamento desta etapa pertencem à campanha local e usam NPCs.

O Arquivo de Inteligência libera o contrato Ressonância da Cripta ao registrar coordenadas da fenda oculta ou uma assinatura inédita de operação. O mandato de guilda Selo do Reino Perdido usa o mapa existente, exige credencial de operações especiais e uma equipe, e concede uma recompensa diária própria.

## 0.4 — O Despertar do Sistema

A direção artística oficial combina cenários semirrealistas detalhados em 2.5D com personagens, NPCs e monstros em sprites LPC. A interface holográfica azul e roxa acompanha a atmosfera de fantasia sombria e a evolução sobrenatural. As próximas iterações trabalham com os assets disponíveis e refinam seus encaixes, animações, sombras, efeitos e variações.

A auditoria encontrou três bases que serão ampliadas. O mural privado já reúne contratos, o jogo já separa mensagens pessoais dos comunicados da Associação e os mapas já comportam Fendas dinâmicas, uma passagem oculta e rupturas. O Sistema passa a reagir a eventos do jogo por meio dessas integrações. Nível, rank oficial, reputação, forja, proficiência de arma e campanha conservam estados próprios. A nova ressonância do Sistema e a prática de habilidades são registradas separadamente no save.

A abertura jogável se passa em Veyr. O registro com Seren leva à primeira Fenda. O guardião da Cripta revela o Intervalo, uma entidade que encontra um segundo registro do protagonista datado do futuro. A correspondência entre as duas margens encerra o arco de abertura. O painel **Campanha** acompanha os capítulos e se torna **Sistema** após a manifestação.

- A missão diária usa os abates já contabilizados pelo jogo. A missão emergencial usa o incidente dinâmico da Associação. Sobreviver no limiar da vida, derrotar um guardião de rank superior e descobrir a passagem oculta registram recompensas por personagem.
- Ecos determinam a ressonância. Sigilos financiam permutas. O inventário dimensional guarda chaves e fragmentos de memória. Títulos equipados concedem bônus de ataque ou defesa. A cada dez usos válidos, a habilidade evolui separadamente dos pontos manuais e da proficiência de arma.
- A Fenda dupla reutiliza dois mapas aprovados e carrega a vida restante entre as câmaras. A Vigília usa ondas de inimigos na Cripta e exige a saída pelo portal. A prova de classe muda a classe ao ser concluída e desequipa peças incompatíveis, que voltam a ficar disponíveis na mochila. Abandono, prazo ou recarga de página encerram a tentativa ativa. A penalidade da Vigília e da prova de classe é limitada a dois sigilos. A chave da primeira Fenda dupla é devolvida após tentativa interrompida.
- A partir da descoberta e durante a avaliação, a Central apresenta a Fenda como de classificação desconhecida. O laudo revela o conteúdo antes da mobilização. A passagem oculta do Bosque, o mandato de guilda, as fases instáveis e as rupturas continuam vinculados às rotas existentes.

### Auditoria da primeira implementação

A [auditoria de Orvhal 0.4](AUDITORIA-0.4.md) registra a jornada de uma personagem criada do zero até o epílogo, as correções de entrada, saque e patrulhas, e as prioridades para as próximas versões.

## 0.4.1 — Manifestação do Sistema

O Intervalo reage aos eventos reais da jornada. Os registros comuns aparecem acima da barra de habilidades, os importantes abrem uma projeção central com ação opcional e as transmissões narrativas, o despertar de poderes e a mudança de classe usam a manifestação cinematográfica. A Associação conserva seus comunicados públicos no alto. O registro do caçador pode sinalizar progressão antes da revelação. As seções privadas são reveladas com a história.

A fila central ordena registros por prioridade. Um alerta urgente pode suspender a mensagem em curso. A fila agrupa registros da mesma categoria e origem de evento em uma janela curta, conserva as últimas 60 entradas no save do personagem e sinaliza mensagens não lidas. Janelas abertas suspendem a exibição privada. O jogador pode escolher os níveis visíveis e regular o volume da voz em Ajustes. O modo silencioso conserva o histórico.

O Protocolo de Contenção surge durante o encontro com um guardião de rank superior até duas faixas acima do rank oficial ou com um guardião de expedição. Há um protocolo por dia, com prazo de combate e sem punição por falha. Derrotar a ameaça libera o resgate de ecos e sigilos pela aba Recompensas. A ruptura de Veyr continua usando a operação da Associação, com uma manifestação privada adicional. Vigília, mudança de classe, treinamento e as missões anteriores conservam suas regras. Prática exige uma ameaça próxima ou um alvo válido para a habilidade.

O Arquivo do Intervalo reaproveita os controles de atributos e habilidades e reúne os contratos, títulos, provas, permutas, inventário dimensional e histórico. A trilha de campanha preserva Veyr, a Associação, as Fendas existentes, os sprites LPC e os cenários 2.5D semirrealistas.

## 0.4.2 — Amostra do Arsenal

A [amostra do arsenal](ARSENAL-0.4.2.md) documenta a auditoria dos sprites LPC, os 26 equipamentos iniciais, o estúdio e as evidências de combate. O padrão segue para avaliação visual antes da expansão progressiva em direção aos 300 modelos.

### Criação e atributos

A classe inicial é escolhida gratuitamente na criação do personagem. Personagens antigos sem classe podem completar essa etapa pelo menu do jogo. O Status contém apenas Força, Agilidade, Vitalidade, Energia e os pontos disponíveis. Vitalidade conserva os pontos anteriormente salvos como Vigor. Energia inicia em zero nos saves anteriores e reduz a recarga das habilidades em 1% por ponto, até 20%. A prova de mudança de classe do Sistema continua disponível.

O [balanceamento de Status e habilidades](BALANCEAMENTO-COMBATE.md) detalha a reserva de Energia, os custos, as recargas, as armas e os valores iniciais de cada classe. O Status passou a mostrar os resultados desses atributos ao lado da distribuição de pontos.

### Portais e combate cinematográficos

O Orvhal usa personagens e monstros LPC sobre cenários 2.5D, com portais e habilidades compostos em Canvas 2D. Os efeitos têm assinaturas por rank, tipo de Fenda e classe. O momento de impacto continua ligado à animação e ao contato real do combate. O Estúdio de efeitos permite revisar quadro a quadro. [Direção artística, infraestrutura e créditos](EFEITOS-0.4.2.md)

### Expedições dos Primordiais

A versão 0.5 acrescenta a Presidência, as rotas continentais, as ilhas de Nharok e Vortharys e o baú compartilhado por conta. A expansão mantém os personagens LPC, os cenários 2.5D semirrealistas e o motor cinematográfico da 0.4.2. [Rotas, penalidades, baú e direção artística](EXPEDICOES-DOS-PRIMORDIAIS.md)
