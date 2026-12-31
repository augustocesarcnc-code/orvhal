# Atualizar o VPS para a Consolidação das Guildas

Use a implantação existente do Orvhal com o serviço `orvhal-05` e o Caddy. Esta atualização inclui cliente e servidor: ambos precisam vir da mesma revisão. O serviço, a origem HTTPS, o caminho do banco e as variáveis de SMTP continuam definidos no VPS.

No PowerShell, conecte ao Ubuntu.

```powershell
ssh root@194.61.238.157
```

No Ubuntu, confira a linha `ExecStart` e identifique o caminho depois de `--database`.

```bash
systemctl show orvhal-05 -p ExecStart --no-pager
df -h /opt /var/lib
```

O bloco abaixo pede esse mesmo caminho. Ele cria uma cópia consistente do SQLite mesmo em modo WAL, confere a integridade da cópia, troca a revisão e testa a API da Etapa 5.1. O banco ativo permanece no caminho definido na unidade. Se a revisão nova falhar na verificação, o bloco registra o caminho do backup e interrompe a atualização para diagnóstico.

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
  git cat-file -e "$nova:server/registry.py"

  umask 077
  backup=$(mktemp -d /root/orvhal-era51-XXXXXXXX)
  python3 - "$banco" "$backup/contas.sqlite3" <<'PY'
import sqlite3
import sys
from pathlib import Path

fonte = Path(sys.argv[1]).resolve().as_uri() + "?mode=ro"
with sqlite3.connect(fonte, uri=True) as origem, sqlite3.connect(sys.argv[2]) as copia:
    origem.backup(copia)
    if copia.execute("PRAGMA quick_check").fetchone()[0] != "ok":
        raise SystemExit("Backup não passou na verificação")
PY
  printf 'Backup validado em %s\n' "$backup"

  printf 'Revisão anterior %s\n' "$anterior"
  git switch --detach "$nova"

  if systemctl restart orvhal-05 &&
     curl -fsS --connect-timeout 2 --retry 5 --retry-connrefused --retry-delay 1 --max-time 6 \
       http://127.0.0.1:3015/api/guild-board | python3 -c 'import json,sys; b=json.load(sys.stdin); assert len(b["offers"]) == 3 and "crisis" in b'
  then
    printf 'Etapa 5.1 ativa no commit %s\n' "$(git rev-parse --short HEAD)"
  else
    echo 'A verificação falhou. Consulte o diário do serviço antes de voltar a atender jogadores.'
    exit 1
  fi
)
```

Depois da publicação, confirme a tela de login, abra **Guilda** e teste o registro de Auren com uma conta de teste. O campo `crisis` no quadro pode ser nulo fora da janela de convocação. O registro certificado nasce vazio em cada personagem e evolui por operações do servidor. Guildas preexistentes, inventários e saldos de aventura continuam no banco.

Valide a entrega real de e-mails com um cadastro e uma recuperação em uma caixa controlada por você. A suíte automatizada testa o protocolo e as mensagens em SMTP simulado. O processo de publicação mantém a configuração SMTP da unidade.

Se precisar reverter, evite servir uma revisão anterior à 5.1 sobre um banco que já recebeu registros certificados. A revisão anterior pode abrir as regras antigas de fundação e perder campos novos ao gravar. Preserve a cópia da revisão e o backup validado e avalie os registros escritos após o corte antes de restaurar dados.

Para investigar falhas de deploy, consulte `journalctl -u orvhal-05 -n 40 --no-pager`. Use o backup do SQLite para recuperação só depois de validar quais alterações de jogadores ocorreram após a cópia.
