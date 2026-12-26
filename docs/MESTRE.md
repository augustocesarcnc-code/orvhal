# Orvhal 0.3.3 — A Ascensão dos Caçadores

Resumo dos requisitos do autor. Atmosfera inspirada em Solo Leveling, com personagens, história, identidade e materiais originais.

## Regras
Preservar cenários 2.5D, funcionalidades e progresso. Sem placeholders como entrega final. Sem autenticação, multiplayer ou persistência simulados. Testes, inspeção visual, commits intermediários, prévias jogáveis e limitações documentadas. Versão jogável ao fim de cada etapa. Validar a 0.3.2 antes da 0.3.3A. Não iniciar a 0.4 sem aprovação.

## Etapas
- **A** Login, cadastro, recuperação e redefinição de senha por e-mail, verificação, sessões, logout, limite de tentativas, configurações de conta (senhas com hash no servidor, nunca em LocalStorage). Tela inicial cinematográfica (arte, logotipo, portal animado, partículas, câmera, paralaxe, música, transições). Até 3 personagens (base M/F, cabelo, cor, pele, rosto, classe; nome, nível, rank, equipamentos, tempo de jogo, local; exclusão com confirmação; progresso independente). Banco em Veyr: baú individual e compartilhado, categorias, busca, filtros, expansão, anti-duplicação, histórico, itens vinculados ou de missão não transferíveis, validação no servidor.
- **B** Associação em interior 2.5D: registro, avaliação, guildas, recrutamento, inteligência, patrulhas, delegação, recompensas, arquivo, com NPCs e identidade próprios. Identificação de caçador (classe, rank, guilda, número, histórico, reputação, especialização). Rank E–SS separado do nível, por avaliação solicitada (cristal, animação, atributos, combate, provas, resultado; apresentação especial S e SS; reavaliação).
- **C** Guildas fundadas só na Associação por Rank S/SS (nome, emblema, descrição, taxa, convites, pedidos, cargos Mestre, Vice, Oficial, Membro, Recruta, permissões, chat, avisos, histórico, reputação, nível, cofre, contribuições, sede, fendas, incursões, contratos, expedições, semanais, emergências, bosses, benefícios). Grupos de até 5 (líder, convites, expulsão, vida, mana, classe, local, conexão, prontidão, chat, recompensas, entrada em fendas, NPCs identificados, papéis de tanque, cura e dano). Central de patrulhas com mapa interativo, tipos de operação, equipes, cálculo por rank, classe, atributos e equipamento, duração, risco, chance e recompensas visíveis, relatórios.
- **D** O Sistema: entidade sobrenatural individual, separada da Associação, descoberta em um evento da campanha. Interface holográfica azul com som e materialização; avisos pessoais no centro inferior, importantes no centro, alertas da Associação no topo; histórico e prioridade. Diárias jogáveis (força, resistência, agilidade, combate, caça, habilidades, exploração). Missões de emergência, ocultas, sobrevivência, evolução, classe, Despertar e história, com escolhas. Atributos Força, Agilidade, Vitalidade, Inteligência e Percepção, com prévia; habilidades por uso, proficiência, passivas, títulos, resistências. Inventário, chaves, loja e moeda do Sistema, sem anular lojas e forja.
- **E** Fendas do Sistema por chave (requisitos ocultos, inimigos e bosses exclusivos, narrativa). Classe secreta original de essências abissais, com regras e limites próprios. Cidade viva com NPCs (circulação, treino, convocações, patrulhas, guardas, mercadores, alertas).
- **F** Testes, segurança, balanceamento e otimização.

## Infraestrutura online
Separar cliente e servidor; persistir contas, personagens, inventários, equipamentos, baús, guildas, grupos, progressão, missões, economia e histórico; validar operações críticas no servidor; impedir duplicação e adulteração.

## Estado
- 0.3.2: 4 testes de salvamento e 14 de navegador passaram. Inspeção manual pelo autor pendente.
- 0.3.3A: tela inicial com arte, câmera, paralaxe e partículas. Seleção de até 3 personagens salvos no dispositivo, com exclusão confirmada. Pendentes: base masculina/feminina, tempo de jogo, portal animado, música própria da abertura, contas (exigem servidor, banco e serviço de e-mail), seleção de personagens e baús.
