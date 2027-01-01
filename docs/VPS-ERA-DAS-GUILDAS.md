# Publicação e recuperação do Núcleo do Servidor

Use a implantação existente do Orvhal com o serviço `orvhal-05` e o Caddy. Esta atualização inclui cliente e servidor: ambos precisam vir da mesma revisão. O serviço, a origem HTTPS, o caminho do banco e as variáveis de SMTP continuam definidos no VPS.

A Etapa 5.3 ainda está em validação. Use este procedimento para uma homologação autorizada antes de aplicá-lo ao domínio de produção.

No PowerShell, conecte ao Ubuntu.

```powershell
ssh root@194.61.238.157
```

No Ubuntu, confira a linha `ExecStart` e identifique o caminho depois de `--database`.

```bash
systemctl show orvhal-05 -p ExecStart --no-pager
df -h /opt /var/lib
```

O bloco abaixo pede esse mesmo caminho. Ele cria uma cópia consistente do SQLite mesmo em modo WAL, confere a integridade da cópia, troca a revisão e testa a API da Etapa 5.3. O banco ativo permanece no caminho definido na unidade. Se a revisão nova falhar na verificação, o bloco registra o caminho do backup e interrompe a atualização para diagnóstico.

```bash
(
  set -euo pipefail
  cd /opt/orvhal-0.5
  read -r -p 'Caminho absoluto do SQLite no ExecStart: ' banco
  [[ "$banco" == /* && -f "$banco" ]]
  [[ -z "$(git status --porcelain --untracked-files=no)" ]]

  anterior=$(git rev-parse HEAD)
  git fetch origin refs/heads/desenvolvimento/projeto-ascensao
  nova=$(git rev-parse FETCH_HEAD)
  git cat-file -e "$nova:server/world.py"
  git cat-file -e "$nova:server/migration.py"
  git cat-file -e "$nova:server/parties.py"
  git cat-file -e "$nova:server/summons.py"
  git cat-file -e "$nova:server/raids.py"
  git cat-file -e "$nova:server/patrols.py"
  git cat-file -e "$nova:server/gathering.py"
  git cat-file -e "$nova:src/relatos-expedicao.json"

  umask 077
  backup=$(mktemp -d /root/orvhal-era53-XXXXXXXX)
  python3 - "$banco" "$backup/contas.sqlite3" <<'PY'
import sqlite3
import sys
from pathlib import Path

fonte = Path(sys.argv[1]).resolve().as_uri() + "?mode=ro"
with sqlite3.connect(fonte, uri=True) as origem, sqlite3.connect(sys.argv[2]) as copia:
    origem.backup(copia)
    if (copia.execute("PRAGMA quick_check").fetchall() != [("ok",)]
            or copia.execute("PRAGMA foreign_key_check").fetchone() is not None):
        raise SystemExit("Backup não passou na verificação")
PY
  printf 'Backup validado em %s\n' "$backup"
  sha256sum "$backup/contas.sqlite3" > "$backup/contas.sha256"

  printf '%s\n' "$anterior" > "$backup/revisao-anterior"
  printf 'Revisão anterior %s\n' "$anterior"
  git switch --detach "$nova"

  if systemctl restart orvhal-05 &&
     curl -fsS --connect-timeout 2 --retry 5 --retry-connrefused --retry-delay 1 --max-time 6 \
       http://127.0.0.1:3015/api/guild-board | python3 -c 'import json,sys; b=json.load(sys.stdin); assert len(b["offers"]) == 3 and "crisis" in b' &&
     [[ "$(curl -sS --max-time 6 -o /dev/null -w '%{http_code}' -X POST \
       -H 'Content-Type: application/json' --data '{"action":"resume","slot":0}' \
       http://127.0.0.1:3015/api/world)" == 401 ]]
  then
    printf 'Revisão de unificação ativa no commit %s\n' "$(git rev-parse --short HEAD)"
  else
    echo 'A verificação falhou. Consulte o diário do serviço antes de voltar a atender jogadores.'
    exit 1
  fi
)
```

Depois da publicação, faça a validação com uma conta de teste. Abra **Auren → Migrar para a aventura unificada**, baixe a cópia anterior e entre na Cripta pelo menu **Fendas**. Recarregue durante a luta, confirme a retomada e confira o registro depois de uma vitória e de uma ação na forja. A ativação é por personagem. A ficha legada fica arquivada e somente os feitos e bens já verificados entram no registro oficial. Depois, use duas contas de teste para gerar e aceitar um convite, entrar juntas numa Fenda, reconectar e conferir a mesma instância. Confirme no registro que o prêmio foi creditado uma vez aos participantes elegíveis. O grupo, a composição da instância e os recibos ficam no SQLite. Faça a simulação de reinício em homologação antes de levar a atualização ao domínio de produção. Teste também a confirmação de dois grupos, o embarque da raid, a reconexão e a entrega do troféu de uma caverna. As tabelas de grupos, mensagens e migração são criadas ao abrir o banco. Valide que as fichas anteriores ainda podem ser exportadas em Auren.

Em homologação, caminhe até o veio no Bosque, inicie a coleta, recarregue e confirme a entrega ao inventário uma vez. Teste as abas de aprimoramento, imbuimento, engaste e reciclagem, incluindo uma peça protegida. Confira que os equipamentos recém-obtidos entram em +0. Para o teste local e isolado de dois grupos de cinco, execute `node tests/raid-stability.mjs` após instalar as dependências. Compare os resultados com o relatório da versão.

Valide a entrega real de e-mails com um cadastro e uma recuperação em uma caixa controlada por você. A suíte automatizada testa o protocolo e as mensagens em SMTP simulado. O processo de publicação mantém a configuração SMTP da unidade.

### Recuperação

Se a validação falhar, consulte `journalctl -u orvhal-05 -n 40 --no-pager`. Identifique o commit anterior em `revisao-anterior` e mantenha uma cópia consistente do banco atual. A partir da primeira escrita de um personagem migrado, a versão anterior pode interpretar incorretamente o patrimônio. Interrompa o serviço antes de trocar arquivos do banco ou a revisão nessa situação.

Se o ambiente ainda estiver em homologação e nenhuma escrita precisar ser preservada após o backup, confira a soma de verificação com `sha256sum -c contas.sha256` no diretório privado do backup e restaure o SQLite validado em um novo arquivo, com o mesmo proprietário e permissões do original. Aponte a unidade para o arquivo restaurado, use o commit registrado no backup e reinicie o serviço. Verifique a autenticação e campanhas de teste antes de reabrir o acesso. Se houver dados novos de jogadores, preserve ambos os bancos e reconcilie os registros antes de aceitar uma restauração.
