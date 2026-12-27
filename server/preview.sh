#!/usr/bin/env bash
# Foreground supervisor for the private Cloud preview.
set -euo pipefail

if [[ $# -ne 3 ]]; then
  printf 'Uso: %s RAIZ_ESTATICA BANCO_SQLITE ORIGEM_HTTPS\n' "$0" >&2
  exit 2
fi

site=$(realpath -e -- "$1")
banco=$(realpath -m -- "$2")
origem=${3%/}
porta=${ORVHAL_PREVIEW_PORT:-3000}
servidor=$(dirname -- "$(realpath -e -- "$0")")/orvhal.py

if [[ ! -d "$site" || ! -f "$site/index.html" || "$origem" != https://* ||
      ! "$porta" =~ ^[0-9]{1,5}$ || "$porta" -lt 1024 || "$porta" -gt 65535 ]]; then
  printf 'Informe uma raiz válida, uma origem HTTPS e uma porta entre 1024 e 65535.\n' >&2
  exit 2
fi
case "$banco" in
  "$site"|"$site"/*)
    printf 'O banco deve ficar fora da raiz estática.\n' >&2
    exit 2 ;;
esac

umask 077
mkdir -p -- "$(dirname -- "$banco")"
exec 9>"$(dirname -- "$banco")/preview-${porta}.lock"
if ! flock -n 9; then
  printf 'A prévia já está supervisionada na porta %s.\n' "$porta" >&2
  exit 1
fi

filho=
encerrar() {
  if [[ -n "$filho" ]]; then
    kill "$filho" 2>/dev/null || true
    wait "$filho" 2>/dev/null || true
  fi
  exit 0
}
trap encerrar TERM INT

while true; do
  inicio=$SECONDS
  python3 "$servidor" --directory "$site" --database "$banco" --bind 0.0.0.0 \
    --port "$porta" --origin "$origem" 9>&- &
  filho=$!
  if wait "$filho"; then codigo=0; else codigo=$?; fi
  filho=
  atraso=2
  if (( SECONDS - inicio < 5 )); then atraso=8; fi
  printf '%s Servidor encerrou (%s). Nova tentativa em %ss.\n' "$(date -Is)" "$codigo" "$atraso" >&2
  sleep "$atraso" 9>&- &
  filho=$!
  wait "$filho" || true
  filho=
done
