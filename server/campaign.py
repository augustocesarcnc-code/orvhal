"""Account campaign and vault. Both sides of a transfer commit together."""
import json
import re
from time import time_ns
from random import SystemRandom
if __package__:
    from . import patrols, raids, world, certified_items, migration, parties, summons, journey
    from .registry import settle, record
    from .guilds import mutate_guild
    from .registry import FIELD, mutate_registry
else:
    import patrols
    import raids
    import world
    import certified_items
    import migration
    import parties
    import summons
    import journey
    from registry import settle, record
    from guilds import mutate_guild
    from registry import FIELD, mutate_registry

SCHEMA = """
CREATE TABLE IF NOT EXISTS campaigns (
  account INTEGER PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
  revision INTEGER NOT NULL,
  content TEXT NOT NULL,
  last_operation TEXT
);
CREATE TABLE IF NOT EXISTS world_instances (
  account INTEGER REFERENCES accounts ON DELETE CASCADE,
  slot INTEGER,
  active_until INTEGER NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (account, slot)
);
CREATE TABLE IF NOT EXISTS certified_operations (
  account INTEGER REFERENCES accounts ON DELETE CASCADE,
  operation TEXT,
  PRIMARY KEY (account, operation)
);
""" + migration.SCHEMA + parties.SCHEMA + raids.SCHEMA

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
                registered = registers[slot]
                original = character
                if migration.unified(registered):
                    character = migration.project(character,registered)
                character[FIELD] = {**registered, "combate": world.combat_profile(registered)
                                    if registered.get("classe") in world.PROFILES else None}
                if migration.unified(registered):
                    character[FIELD]["planosForja"] = {
                        item["id"]:certified_items.forge_plan(item,original)
                        for item in registered.get("itens",[]) if item["up"]<15}
                    character[FIELD]["entidades"] = summons.roster(registered)
                    character[FIELD]["evidenciasPatrulha"] = patrols.evidence(registered)
                    character[FIELD]["credenciaisDisponiveis"] = patrols.credentials(registered)
                    character[FIELD]["agendaCampo"] = journey.field_journal(registered,time_ns()//1_000_000_000)
                    if active_patrol := registered.get("patrulhaAtiva"):
                        character[FIELD]["patrulhaAtiva"] = {key:active_patrol[key]
                                                           for key in ("id","nome","local","equipe","fim")}
                    character[FIELD]["contratosVisiveis"] = journey.contracts(registered,character,time_ns()//1_000_000_000)
        guild = character and character.get("guildaFundada")
        if guild and guild.get("era") == 5:
            # The operation outcome becomes public to the owner on settlement.
            active = [{key: value for key, value in op.items() if key != "resultado"}
                      for op in guild["ativos"]]
            character = {**character, "guildaFundada": {**guild, "ativos": active}}
        characters.append(character)
    return {"revision": revision, "characters": characters, "vault": state["vault"], "certifiedVault": state.get("certifiedVault", []), "certifiedMaterials": state.get("certifiedMaterials", {})}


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
    if data.get("action") == "migrationArchive":
        row = conn.execute("SELECT body FROM migration_archives WHERE account=? AND slot=?", (account,slot)).fetchone()
        return (200, {"archive":json.loads(row["body"])}) if row else (404, {"error":"Sem cópia de migração."})
    conn.execute("BEGIN IMMEDIATE")
    revision, state, last = load(conn, account)
    reply = lambda rev: public_state(rev, state)
    kind = data.get("action")
    certified = kind in ("registry","guild","certified","migrate")
    if last == operation or certified and conn.execute(
        "SELECT 1 FROM certified_operations WHERE account=? AND operation=?", (account,operation)
    ).fetchone():
        return 200, reply(revision)
    if not integer(data.get("revision"), 0, 9007199254740991) or data["revision"] != revision:
        return 409, {"error": "Outro dispositivo atualizou a campanha. Abra novamente a seleção antes de transferir."}
    characters = state["characters"]
    registers = state.setdefault("registers", [None, None, None])
    archive = None
    try:
        if kind == "migrate":
            if active_world(conn,account,slot,time_ns()//1_000_000):
                raise ValueError("Encerre a Fenda antes de migrar.")
            if not migration.unified(registers[slot]):
                archive = json.dumps(migration.archive(characters[slot],registers[slot]),ensure_ascii=False)
                registers[slot] = migration.activate(characters[slot],registers[slot])
        elif kind == "save" and migration.unified(registers[slot]):
            migration.preferences(characters[slot],data["character"])
        elif kind == "save":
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
                if active_world(conn, account, slot, time_ns()//1_000_000):
                    raise ValueError("Encerre a Fenda em tempo real antes de excluir o personagem.")
                registers[slot] = None
            characters[slot] = value
        elif kind == "certified":
            if active_world(conn, account, slot, time_ns()//1_000_000):
                raise ValueError("Encerre a Fenda em tempo real antes de editar o registro.")
            if data.get("command") in patrols.ACTIONS:
                patrols.manage(registers[slot],data)
            elif data.get("command") in journey.ACTIONS:
                journey.manage(registers[slot],characters[slot],data)
            else:
                certified_items.manage(registers[slot],state.setdefault("certifiedVault",[]),
                                       state.setdefault("certifiedMaterials",{}),data,character=characters[slot])
        elif kind in ("registry", "guild"):
            if active_world(conn, account, slot, time_ns()//1_000_000):
                raise ValueError("Encerre a Fenda em tempo real antes de editar o registro.")
            character = characters[slot]
            if character is not None:
                # Legacy saves predate the reserved field. Only the campaign
                # ledger, outside the client-writable character, is trusted.
                character.pop(FIELD, None)
                if registers[slot] is not None:
                    character[FIELD] = registers[slot]
            if kind == "registry" and migration.unified(registers[slot]) and data.get("command") != "measure":
                raise ValueError("Use os portais da aventura para evoluir o registro unificado.")
            apply = mutate_registry if kind == "registry" else mutate_guild
            apply(character, data)
            registers[slot] = character.pop(FIELD, None)
        elif kind == "transfer":
            if migration.unified(registers[slot]):
                raise ValueError("Use o baú do registro oficial deste personagem.")
            transfer(state, characters[slot], data)
        else:
            raise ValueError("Operação desconhecida.")
        ensure_unique(state)
        content = json.dumps(state, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
        if len(content.encode()) > 1_500_000:
            raise ValueError("A campanha excedeu o limite de armazenamento.")
    except (KeyError, ValueError) as error:
        return 422, {"error": str(error)}
    if kind == "save" and characters[slot] is None:
        conn.execute("DELETE FROM world_instances WHERE account=? AND slot=?", (account,slot))
    if archive is not None:
        conn.execute("INSERT INTO migration_archives VALUES (?,?,?,?)",
                     (account,slot,migration.VERSION,archive))
    if certified:
        conn.execute("INSERT INTO certified_operations VALUES (?,?)", (account,operation))
    save_campaign(conn, account, revision+1, content, operation)
    return 200, reply(revision + 1)


def save_campaign(conn, account, revision, content, operation):
    conn.execute("""INSERT INTO campaigns VALUES (?, ?, ?, ?)
                  ON CONFLICT(account) DO UPDATE SET revision=excluded.revision,
                    content=excluded.content, last_operation=excluded.last_operation""",
                 (account, revision, content, operation))


def active_world(conn, account, slot, now):
    link = raids.lookup(conn,parties.membership(conn,account,slot))
    return (link is not None and link["active_until"]>now) or parties.active(conn,account,slot,now) or conn.execute("SELECT 1 FROM world_instances WHERE account=? AND slot=? AND active_until>?",
                        (account,slot,now)).fetchone() is not None


def world_character(conn, account, slot):
    _, state, _ = load(conn,account)
    return state["characters"][slot], state.get("registers",[None,None,None])[slot]


def settle_world(register, fight, now):
    discipline = fight["stats"].get("discipline")
    if discipline and fight.get("weaponPractice"):
        practice = register.setdefault("proficienciaArmas",{})
        practice[discipline] = min(200,practice.get(discipline,0)+fight["weaponPractice"])
    if fight["type"]=="treino" and fight["state"]=="treino":
        reactions = fight.get("training",{}).get("reactions",0)
        day = now//world.DAY
        if fight.get("contacts",0)>=8 and reactions>=2 and register.get("treinoPremio")!=day:
            register["treinoPremio"] = day
            register["cristais"] = min(999999,register["cristais"]+25)
            if discipline:
                practice = register.setdefault("proficienciaArmas",{})
                practice[discipline] = min(200,practice.get(discipline,0)+5)
        record(register,{"id":fight["id"],"guardiao":"Salão de Treinamento","quando":now//1000,
                         "resultado":"treino","golpes":fight.get("contacts",0),
                         "reacoes":reactions,"dano":fight.get("damage",0)})
        return
    if fight["type"]=="prova":
        journey.finish_trial(register,fight,now//1000)
        record(register,{"id":fight["id"],"guardiao":fight["trial"]["name"],"quando":now//1000,
                         "resultado":fight["state"],"tipo":"prova"})
        if fight["state"]=="vitória":
            world.gain_practice(register,fight)
            loot = certified_items.exclusive_reward(register,fight,SystemRandom())
            if loot:
                register.setdefault("itens",[]).append(loot)
                register["historico"][0]["saque"] = loot
                fight["loot"] = {"item":loot,"x":fight["x"]+18,"y":fight["y"]+6}
        return
    if fight["state"]=="vitória" and fight["type"]!="treino":
        settle(register,fight,now//1000)
        if fight["type"]=="guilda":
            register["mandatoDia"] = now//world.DAY
        register["abates"] = register.get("abates",0)+fight["count"]
        if migration.unified(register):
            if fight["rank"]==0 and fight["type"]=="comum":
                register["vitoriasCripta"] = register.get("vitoriasCripta",0)+1
            if "players" in fight:
                register["vitoriasGrupo"] = register.get("vitoriasGrupo",0)+1
            journey.finish(register,fight,now//1000)
            world.gain_practice(register,fight)
            if fight["type"] in ("expedicao","maritima"):
                journey.progress_field(register,now//1000,exp=1)
            elif fight["type"] in ("comum","dupla","vermelha","secreta","oculta","individual"):
                journey.progress_field(register,now//1000,fendas=1,mortes=fight["count"])
        loot = certified_items.reward(register,fight,now=now//1000)
        if loot:
            register["historico"][0]["saque"] = loot
            if migration.unified(register):
                fight["loot"] = {"item":loot,"x":fight["x"]+18,"y":fight["y"]+6}
    else:
        rank = fight["rank"]
        fallback = world.GUARDIANS[rank] if rank<len(world.GUARDIANS) else world.ROUTE_BOSSES[rank][0]
        boss = next((mob["nome"] for mob in fight["enemies"] if mob["chefe"]),fallback)
        lost = journey.voyage_loss(register,fight,now//1000) if fight["type"]=="maritima" else 0
        record(register,{"id":fight["id"],"guardiao":boss,"quando":now//1000,
                         "resultado":fight["state"],"golpes":fight.get("contacts",0),
                         "dano":fight.get("damage",0),"perdaXp":lost})


CONSUMABLE_COUNTERS = {"pocao":"potions_used","retorno":"returnStonesUsed"}


def consumption(actor):
    return {item:actor.get(counter,0) for item,counter in CONSUMABLE_COUNTERS.items()}


def applied_consumption(before, actor):
    after = consumption(actor)
    return {item:count-before[item] for item,count in after.items() if count>before[item]}


def debit_consumption(register, used):
    for item,count in used.items():
        register["materiais"][item] -= count


def settle_party(conn, group, arena, now, account=None, used=None, gathering_reward=None):
    ended = arena["state"]!="active"
    roster = raids.members(conn,arena["raid"]) if arena.get("raid") else parties.members(conn,group["id"])
    for row in roster:
        own = row["account"]==account
        if row["seat"] not in arena["players"] or not ended and not own:
            continue
        revision, state, last = load(conn,row["account"])
        register = state["registers"][row["slot"]]
        if register is None:
            # An expired encounter cannot act on a slot subsequently deleted.
            continue
        if own and used:
            debit_consumption(register,used)
        if own and gathering_reward:
            certified_items.collect(register,arena,gathering_reward)
        if ended:
            actor = arena["players"][row["seat"]]
            outcome = actor["state"] if actor["state"]!="active" else arena["state"]
            returned = arena["type"]=="expedicao" and actor["state"]=="vitória"
            if (outcome=="vitória" and not returned and (actor.get("contribution",0)<=0
                    or now-actor["seen"]>parties.RECONNECT_WINDOW)):
                outcome = "sem participação"
            actor["state"] = outcome
            fight = {**arena,**actor}
            settle_world(register,fight,now)
            if "loot" in fight:
                actor["loot"] = fight["loot"]
        content = json.dumps(state,ensure_ascii=False,separators=(",",":"))
        save_campaign(conn,row["account"],revision+1,content,last)
    parties.save_arena(conn,group,arena)


def expire_party(conn, group, now):
    if not group or not group["arena"] or not 0<group["active_until"]<=now:
        return
    arena = json.loads(group["arena"])
    if arena["state"]=="active":
        arena["state"] = "expirada"
        settle_party(conn,group,arena,arena["deadline"])


def party_input(conn, account, group, arena, data, now):
    seat = group["seat"]
    actor = arena["players"][seat]
    previous = consumption(actor)
    status, changed = parties.advance(arena,seat,data,now)
    if status==429:
        return status,{"error":"Aguarde o próximo passo da simulação."}
    if changed:
        used = applied_consumption(previous,actor)
        gathering_reward = actor.pop("gatherReward",None)
        if used or gathering_reward or arena["state"]!="active":
            settle_party(conn,group,arena,now,account,used,gathering_reward)
        else:
            parties.save_arena(conn,group,arena)
    return 200,{"world":parties.player_view(arena,seat,now)}


def mutate_world(conn, account, data, now=None):
    slot = data.get("slot")
    if not integer(slot,0,2):
        return 400, {"error":"Personagem inválido."}
    action = data.get("action")
    writing = action not in ("resume","partyStatus",*raids.READ_ACTIONS)
    if writing:
        conn.execute("BEGIN IMMEDIATE")
    now = time_ns()//1_000_000 if now is None else now
    group = parties.membership(conn,account,slot)
    if writing and group and action!="input":
        active_group = raids.encounter(conn,group,"resume")
        expire_party(conn,active_group,now)
        group = parties.membership(conn,account,slot)
    if action in (*parties.ACTIONS,*raids.ACTIONS,*raids.READ_ACTIONS):
        try:
            def character(owner,index):
                return world_character(conn,owner,index)

            def busy(owner,index):
                return active_world(conn,owner,index,now)

            link = raids.lookup(conn,group)
            if action in parties.ACTIONS:
                if link and action!="partyStatus":
                    if link["active_until"]>now:
                        raise ValueError("A formação está em uma raid.")
                    if action=="partyStart":
                        raise ValueError("Saia da formação de raid antes de abrir outra incursão de grupo.")
                result = parties.lobby(conn,account,slot,data,now,group,character,busy)
                if action in ("partyJoin","partyLeave","partyLead"):
                    updated = parties.membership(conn,account,slot)
                    if updated:
                        raids.mark_changed(conn,updated)
                    elif link:
                        conn.execute("UPDATE raid_groups SET confirmed=0 WHERE raid=?",(link["raid"],))
            else:
                result = raids.lobby(conn,group,data,now,character,busy)
            updated = parties.membership(conn,account,slot)
            raid = raids.view(conn,updated,now)
            result["raid"] = raid
            if raid and raid["active"] and result.get("party"):
                result["party"]["active"] = True
            return 200,result
        except ValueError as error:
            return 422,{"error":str(error)}
    group = raids.encounter(conn,group,action,data.get("encounter"))
    if group and group["arena"]:
        arena = json.loads(group["arena"])
        if group["seat"] in arena["players"]:
            try:
                if action=="input" and data.get("encounter")==arena["id"]:
                    return party_input(conn,account,group,arena,data,now)
                if action in ("resume","start") and group["active_until"]>now:
                    return 200,{"world":parties.player_view(arena,group["seat"],now)}
            except ValueError as error:
                return 422,{"error":str(error)}
    row = conn.execute("SELECT body FROM world_instances WHERE account=? AND slot=?", (account,slot)).fetchone()
    fight = json.loads(row["body"]) if row else None
    if action == "resume":
        return 200, {"world":world.describe(fight,now) if fight else None}
    try:
        if action == "start":
            # A repeated launch resumes the existing instance.
            if fight and fight["state"] == "active" and now < fight["deadline"]:
                return 200, {"world":world.describe(fight,now)}
            revision, state, last = load(conn,account)
            register = state.get("registers",[None,None,None])[slot]
            if not register:
                raise ValueError("Abra seu registro certificado com Auren.")
            character = state["characters"][slot]
            expired = fight and fight["state"]=="active" and now>=fight["deadline"]
            if expired:
                fight["state"] = "treino" if fight["type"]=="treino" else "expirada"
                settle_world(register,fight,fight["deadline"])
            fight = world.start(register,data,now,bool(character.get("guilda") or character.get("guildaFundada")))
            if fight["type"]=="prova":
                journey.begin_trial(register,fight)
            if expired or fight["type"]=="prova":
                content = json.dumps(state,ensure_ascii=False,separators=(",",":"))
                save_campaign(conn,account,revision+1,content,last)
        elif action == "input":
            if not fight or data.get("encounter") != fight["id"]:
                return 409, {"error":"A Fenda solicitada já foi encerrada."}
            before = fight["state"]
            previous = consumption(fight)
            sequence = data.get("seq")
            if (before == "active" and type(sequence) is int and sequence > fight["seq"]
                    and now < fight.get("received",0)+45):
                return 429, {"error":"Aguarde o próximo passo da simulação."}
            if not world.advance(fight,data,now):
                return 200, {"world":world.describe(fight,now)}
            fight["received"] = now
            ended = before == "active" and fight["state"] != "active"
            used = applied_consumption(previous,fight)
            gathering_reward = fight.pop("gatherReward",None)
            if ended or used or gathering_reward:
                revision, state, last = load(conn,account)
                register = state["registers"][slot]
                if used:
                    debit_consumption(register,used)
                if gathering_reward:
                    certified_items.collect(register,fight,gathering_reward)
                if ended:
                    if fight["state"]=="vitória" and fight.get("companions") and not fight.get("contribution",0):
                        fight["state"] = "sem participação"
                    settle_world(register,fight,now)
                content = json.dumps(state,ensure_ascii=False,separators=(",", ":"))
                save_campaign(conn,account,revision+1,content,last)
        else:
            return 400, {"error":"Operação de mundo desconhecida."}
    except ValueError as error:
        return 422, {"error":str(error)}
    active = fight["deadline"] if fight["state"] == "active" else 0
    conn.execute("INSERT OR REPLACE INTO world_instances VALUES (?,?,?,?)",
                 (account,slot,active,json.dumps(fight,ensure_ascii=False,separators=(",", ":"))))
    return 200, {"world":world.describe(fight,now)}
