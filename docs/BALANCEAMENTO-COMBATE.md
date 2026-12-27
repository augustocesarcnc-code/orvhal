# Status e balanceamento de combate

O Status mostra os valores da ficha atual e conserva a escolha de classe na criação. O ataque básico e as habilidades usam as mesmas fórmulas exibidas. A velocidade de ataque indica a cadência teórica do ciclo de preparação, impacto e recuperação. Para projéteis, o tempo de voo é adicional e um disparo pode errar. A interface separa movimento, defesa, dano por golpe, crítico, vida e energia disponível.

## Valores iniciais

Nível 1, sem equipamento nem pontos distribuídos. Os valores de ataque são arredondados como no jogo.

| Classe | Ataque | Vida | Energia | Regeneração por segundo | Especialização |
| --- | ---: | ---: | ---: | ---: | --- |
| Guerreiro | 14 | 100 | 75 | 5 | Multiplica o ataque por 1,20. Força e valor da arma entram antes desse bônus. |
| Assassino | 13 | 100 | 70 | 5 | +20 de movimento, 25% de crítico e +0,65% de cadência por Agilidade. |
| Tanque | 12 | 130 | 80 | 5 | +30% de vida e +6 de defesa. Cada 3 de Vitalidade acrescentam +1 de defesa. |
| Mago | 10 | 100 | 110 | 6 | Habilidades comuns causam 60% mais dano. Cada ponto de Energia acrescenta 1,5% de dano arcano, até 45%. |
| Arqueiro | 13 | 100 | 75 | 5 | Cada ponto de Agilidade dá +1% de cadência com arco e +1,2% de dano com arco, limitado a +30% de dano. |
| Curandeiro | 10 | 110 | 95 | 6 | +10% de vida e regeneração de vida. Energia dá +1% de cura por ponto, até 30%. |

Força dá +3 de ataque antes de multiplicadores. Vitalidade dá +15 de vida antes de multiplicadores. Agilidade dá +4 unidades de movimento por segundo e +0,35% de cadência nas situações sem uma especialização maior. O bônus global de cadência tem teto de 40%.

## Consumo e recarga

Energia dá +4 ao máximo, +0,06 por segundo de regeneração e −1% de recarga por ponto, com teto de −20% na recarga. Reduções de grau, prática e Energia compõem a recarga indicada na aba Habilidades. Uma ação bloqueada por falta de energia, prazo de recarga, nível ou ausência do alvo exigido não inicia a animação nem gasta energia. Ataques básicos não consomem energia. A recuperação em combate é contínua. A reserva volta a encher ao retornar a Veyr, mas o segundo trecho da Fenda dupla herda a energia restante.

| Habilidade | Custo | Recarga base | Efeito para comparar no painel |
| --- | ---: | ---: | --- |
| Avanço | 12 | 4 s | Investida que atinge inimigos no trajeto. |
| Onda | 16 | 8 s | Dano ao redor do personagem. |
| Cura | 22 | 14 s | Até 35% da vida máxima, ou 50% no Curandeiro antes dos bônus de cura. |
| Fúria | 18 | 20 s | +50% de dano durante 8 s. |
| Gelo | 24 | 12 s | Dano e congelamento ao redor do personagem. |
| Meteoro | 32 | 10 s | Exige alvo e acerta na chegada do projétil. |
| Barreira | 20 | 18 s | Proteção por 5 s, ou 7 s para o Tanque. |
| Suprema da classe | 40 | 30 s | Mantém o efeito próprio de cada classe. |
| Pulso Intervalar | 26 | 22 s | Dano e lentidão após o desbloqueio. |

O painel estima dano base por alvo e cura potencial. Fúria, crítico, cura já limitada pela vida faltante e acertos perdidos por movimento podem mudar o resultado observado.

## Influência das armas

A arma acrescenta ataque conforme material e aprimoramento. Armas com mais ataque aumentam o dano básico e o dano das habilidades que escalam com ataque. O formato determina alcance e duração do golpe. Cajados equipados acrescentam **6 + 4 × tier do material** à reserva e passivos específicos continuam funcionando, incluindo alcance, vida, magia e cura. Proficiência modifica o dano básico sem alterar o atributo Ataque da ficha.

| Estilo | Ciclo base | Alcance base |
| --- | ---: | ---: |
| Desarmado | 0,42 s | 48 |
| Espada | 0,44 s | 48 |
| Adaga | 0,34 s | 45 |
| Lança | 0,49 s | 69 |
| Machado | 0,63 s | 55 |
| Maça | 0,61 s | 52 |
| Montante | 0,67 s | 61 |
| Arco | 0,55 s | 174 |
| Cajado | 0,54 s | 145 |

As cifras são o primeiro balanceamento desta atualização. O teste verifica os valores iniciais, os limites mecânicos, a reserva com cajado, o consumo, a regeneração, a recarga e a chegada do projétil. O equilíbrio ao longo de Fendas de ranks altos ainda pede amostras de jogo com equipamento e atributos avançados.
