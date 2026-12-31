"""Account campaign and vault. Both sides of a transfer commit together."""
import json
import re
if __package__:
    from .guilds import mutate_guild
    from .registry import FIELD, mutate_registry
else:
    from guilds import mutate_guild
    from registry import FIELD, mutate_registry

SCHEMA = """
CREATE TABLE IF NOT EXISTS campaigns (
  account INTEGER PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
  revision INTEGER NOT NULL,
  content TEXT NOT NULL,
  last_operation TEXT
);
"""

SLOTS = {"arma", "elmo", "peito", "pernas", "botas", "escudo", "anel",
         "amuleto", "capa", "luvas", "cinto", "brinco"}
STACKS = {"pocoes": None, "fragmento": "materiais", "mana": "materiais",
          "essencia": "materiais", "retorno": "materiais", "runa": "materiais", "rubi": "gemas", "esmeralda": "gemas",
          "safira": "gemas", "topazio": "gemas"}
LIMIT = 999999


def empty():
    return {"characters": [None, None, None], "vault": {"items": [], "stacks": {}}}


def load(conn, account):
    row = conn.execute("SELECT * FROM campaigns WHERE account=?", (account,)).fetchone()
    return (row["revision"], json.loads(row["content"]), row["last_operation"]) if row else (0, empty(), None)


def public_state(revision, state):
    characters = []
    registers = state.get("registers", [None, None, None])
    for slot, character in enumerate(state["characters"]):
        if character is not None:
            character = {key: value for key, value in character.items() if key != FIELD}
            if registers[slot] is not None:
                character[FIELD] = registers[slot]
        guild = character and character.get("guildaFundada")
        if guild and guild.get("era") == 5:
            # The operation outcome becomes public to the owner on settlement.
            active = [{key: value for key, value in op.items() if key != "resultado"}
                      for op in guild["ativos"]]
            character = {**character, "guildaFundada": {**guild, "ativos": active}}
        characters.append(character)
    return {"revision": revision, "characters": characters, "vault": state["vault"]}


def snapshot(conn, account):
    revision, state, _ = load(conn, account)
    return public_state(revision, state)


def integer(value, minimum=0, maximum=LIMIT):
    return type(value) is int and minimum <= value <= maximum


def item_id(value):
    return (type(value) is str and 0 < len(value) <= 180) or integer(value, 0, 9007199254740991)


def validate_character(value):
    if value is None:
        return
    if not isinstance(value, dict) or not integer(value.get("versao"), 1, 2):
        raise ValueError("Registro de personagem inválido.")
    if value["versao"] == 2 and not integer(value.get("cristaisMana"), 0, 9007199254740991):
        raise ValueError("Saldo de Cristais de Mana inválido.")
    bag = value.get("bag")
    if not isinstance(bag, list) or len(bag) > 4000 or not isinstance(value.get("eq"), dict):
        raise ValueError("Inventário inválido.")
    if any(not isinstance(i, dict) or not item_id(i.get("id"))
           or not isinstance(i.get("slot"), str) or i["slot"] not in SLOTS
           or not integer(i.get("t"),0,6) or not integer(i.get("up",0),0,15) for i in bag):
        raise ValueError("Equipamento inválido.")
    for key, parent in STACKS.items():
        bucket = value if parent is None else value.get(parent, {})
        if not isinstance(bucket, dict) or not integer(bucket.get(key, 0)):
            raise ValueError("Quantidade inválida.")


def ensure_unique(state):
    ids = [i["id"] for i in state["vault"]["items"]]
    for char in state["characters"]:
        if char:
            ids.extend(i["id"] for i in char["bag"])
    if len(ids) != len(set(ids)):
        raise ValueError("O mesmo equipamento já existe em outro inventário ou no baú.")


def transfer(state, char, data):
    if not char:
        raise ValueError("Crie o personagem antes de usar o baú.")
    vault = state["vault"]
    direction, kind, key = data.get("direction"), data.get("kind"), data.get("key")
    if direction not in ("deposit", "withdraw"):
        raise ValueError("Transferência inválida.")
    deposit = direction == "deposit"
    if kind == "item" and item_id(key):
        src, dst = (char["bag"], vault["items"]) if deposit else (vault["items"], char["bag"])
        if deposit and key in char["eq"].values():
            raise ValueError("Desequipe o item antes de guardá-lo.")
        i = next((i for i, item in enumerate(src) if item["id"] == key), None)
        if i is None:
            raise ValueError("O item já foi movido ou não existe.")
        if len(dst) >= (300 if deposit else 4000):
            raise ValueError("O destino está cheio.")
        dst.append(src.pop(i))
    elif kind == "stack" and isinstance(key, str) and key in STACKS:
        qty = data.get("quantity")
        parent = STACKS[key]
        bag = char if parent is None else char.setdefault(parent, {})
        stacked = vault["stacks"]
        src, dst = (bag, stacked) if deposit else (stacked, bag)
        if not integer(qty, 1) or src.get(key, 0) < qty or dst.get(key, 0) + qty > LIMIT:
            raise ValueError("Quantidade indisponível.")
        src[key] -= qty
        dst[key] = dst.get(key, 0) + qty
    else:
        raise ValueError("Categoria inválida.")


def mutate(conn, account, data):
    operation = data.get("operation")
    slot = data.get("slot")
    if not isinstance(operation, str) or not re.fullmatch(r"[a-f0-9-]{36}", operation) or not integer(slot, 0, 2):
        return 400, {"error": "Operação inválida."}
    conn.execute("BEGIN IMMEDIATE")
    revision, state, last = load(conn, account)
    reply = lambda rev: public_state(rev, state)
    if last == operation:
        return 200, reply(revision)
    if not integer(data.get("revision"), 0, 9007199254740991) or data["revision"] != revision:
        return 409, {"error": "Outro dispositivo atualizou a campanha. Abra novamente a seleção antes de transferir."}
    characters = state["characters"]
    kind = data.get("action")
    registers = state.setdefault("registers", [None, None, None])
    try:
        if kind == "save":
            value = data["character"]
            validate_character(value)
            if value is not None:
                antigo = characters[slot] or {}
                value.pop(FIELD, None)
                if "guildaFundada" in antigo:
                    value["guildaFundada"] = antigo["guildaFundada"]
                else:
                    value.pop("guildaFundada", None)
                value["guilda"] = None if value.get("guildaFundada") else antigo.get("guilda")
                sistema = value.get("sistema")
                anterior = antigo.get("sistema")
                marcas = anterior.get("marcas") if isinstance(anterior, dict) else None
                if isinstance(marcas, dict) and marcas.get("testemunha") is True:
                    if not isinstance(sistema, dict):
                        sistema = value["sistema"] = {}
                    if not isinstance(sistema.get("marcas"), dict):
                        sistema["marcas"] = {}
                    sistema["marcas"]["testemunha"] = True
                elif isinstance(sistema, dict) and isinstance(sistema.get("marcas"), dict):
                    sistema["marcas"].pop("testemunha", None)
            else:
                registers[slot] = None
            characters[slot] = value
        elif kind in ("registry", "guild"):
            character = characters[slot]
            if character is not None:
                # Legacy saves predate the reserved field. Only the campaign
                # ledger, outside the client-writable character, is trusted.
                character.pop(FIELD, None)
                if registers[slot] is not None:
                    character[FIELD] = registers[slot]
            apply = mutate_registry if kind == "registry" else mutate_guild
            apply(character, data)
            registers[slot] = character.pop(FIELD, None)
        elif kind == "transfer":
            transfer(state, characters[slot], data)
        else:
            raise ValueError("Operação desconhecida.")
        ensure_unique(state)
        content = json.dumps(state, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
        if len(content.encode()) > 1_500_000:
            raise ValueError("A campanha excedeu o limite de armazenamento.")
    except (KeyError, ValueError) as error:
        return 422, {"error": str(error)}
    conn.execute("""INSERT INTO campaigns VALUES (?, ?, ?, ?)
                  ON CONFLICT(account) DO UPDATE SET revision=excluded.revision,
                    content=excluded.content, last_operation=excluded.last_operation""",
                 (account, revision + 1, content, operation))
    return 200, reply(revision + 1)
