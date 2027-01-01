"""Server-owned Association ledger and certified incursions.

An account supplies commands. Encounter state, eligibility, combat outcomes and
payments are calculated here, in the existing campaign write transaction.
"""
import json
from pathlib import Path
from time import time
from uuid import uuid4


RANKS = ("E", "D", "C", "B", "A", "S", "SS")
DATA = json.loads((Path(__file__).resolve().parents[1] / "src" / "registro-associacao.json").read_text())
GUARDIANS = DATA["guardioes"]
AFFINITIES = DATA["afinidades"]
CLASSES = {
    "guerreiro": (22, 9, 8), "arqueiro": (23, 11, 6), "mago": (19, 15, 6),
    "clerigo": (19, 9, 14), "guardiao": (19, 9, 10), "assassino": (24, 11, 5),
}
FIELD = "registroOficial"
GUILD_CYCLE = 480


def require(condition, message):
    if not condition:
        raise ValueError(message)


def initial():
    return {"rank": 0, "nivel": 1, "xp": 0, "cristais": 0, "despertar": None,
            "classe": None, "vitorias": [0]*7, "bosses": [], "conquistas": [],
            "historico": [], "incursao": None}


def ledger(character):
    return character.setdefault(FIELD, initial())


def crisis(cycle):
    if cycle % 3 == 2:
        return {"id": cycle, "rank": 2, "nome": "Ruptura da Vigília"}


def record(register, text):
    register["historico"] = [text, *register["historico"]][:24]


def association_reputation(register):
    return (sum(register["vitorias"])*2+register.get("missoes",{}).get("guilda",0)*8
            +register.get("rupturasContidas",0)*12+register.get("merito",0))


def grant_experience(register, experience):
    register["xp"] += experience
    while register["xp"] >= register["nivel"]*60:
        register["xp"] -= register["nivel"]*60
        register["nivel"] += 1
        register["pontos"] = register.get("pontos", 0)+3


def settle(register, fight, now):
    rank = fight["rank"]
    experience = 82 + rank*36
    payout = 42 + rank*18
    register["cristais"] = min(999999, register["cristais"] + payout)
    grant_experience(register,experience)
    fallback = GUARDIANS[rank] if rank<len(GUARDIANS) else "Guardião do Alto Véu"
    boss = next((m["nome"] for m in fight.get("enemies",[]) if m["chefe"]),fallback)
    if rank<len(GUARDIANS):
        register["vitorias"][rank] += 1
    else:
        advanced = register.setdefault("vitoriasAvancadas",{})
        advanced[str(rank)] = advanced.get(str(rank),0)+1
    if rank not in register["bosses"]:
        register["bosses"].append(rank)
        register["conquistas"].append("Selo de " + (fallback if register.get("migration")!=1 else boss))
    record(register, {"id": fight["id"], "guardiao":boss, "quando": now,
                      "resultado": "vitória", "xp": experience, "cristais": payout,
                      "tipo": fight.get("type","prova")})
    register["incursao"] = None


def mutate_registry(character, data, clock=None):
    require(isinstance(character, dict) and character.get("criado") == 1,
            "Crie um caçador antes de abrir o registro.")
    now = int(time()) if clock is None else clock
    register = ledger(character)
    command = data.get("command")
    if command == "enroll":
        chosen = character.get("classe")
        require(register["classe"] is None and isinstance(chosen, str) and chosen in CLASSES,
                "O caçador precisa de uma classe e só se registra uma vez.")
        register["classe"] = chosen
        return
    require(register["classe"] in CLASSES, "Conclua o registro de incursões com Auren.")
    fight = register["incursao"]
    if command == "measure":
        require(fight is None, "Conclua a incursão em andamento antes da medição.")
        rank = register["rank"]
        if rank < 6 and register["vitorias"][rank] >= 2 and register["nivel"] >= rank+2:
            register["rank"] += 1
            register["conquistas"].append("Rank " + RANKS[rank+1])
        if register["rank"] >= 2 and register["vitorias"][2] and not register["despertar"]:
            register["despertar"] = now
            register["conquistas"].append("Segundo Despertar")
        return
    if command == "enter":
        rank = data.get("rank")
        require(fight is None and type(rank) is int and 0 <= rank <= register["rank"],
                "A rota está indisponível ou já existe uma incursão ativa.")
        maximum = 100 + rank*10 + register["nivel"]*3
        mana = 28 + (12 if register["despertar"] else 0)
        register["incursao"] = {"id": str(uuid4()), "rank": rank, "turno": 0, "vida": maximum,
                                "vidaMax": maximum, "mana": mana, "manaMax": mana,
                                "boss": 84+rank*30, "bossMax": 84+rank*30}
        return
    require(fight is not None and data.get("encounter") == fight["id"],
            "A incursão já terminou ou não pertence a este registro.")
    require(type(data.get("turn")) is int and data["turn"] == fight["turno"],
            "Esta rodada já foi resolvida.")
    rank = fight["rank"]
    if command == "leave":
        record(register, {"id": fight["id"], "guardiao": next((m["nome"] for m in fight.get("enemies",[]) if m["chefe"]),GUARDIANS[rank]), "quando": now,
                          "resultado": "retirada"})
        register["incursao"] = None
        return
    attack, bonus, healing = CLASSES[register["classe"]]
    pressure = 11 + rank*2 + (8 if fight["turno"]%3 == 1 else 0)
    power = attack + register["nivel"]*2
    if command == "attack":
        fight["boss"] -= power
    elif command == "guard":
        fight["mana"] = min(fight["manaMax"], fight["mana"] + 8)
        fight["vida"] = min(fight["vidaMax"], fight["vida"] + healing)
        pressure //= 3
    elif command == "skill":
        require(fight["mana"] >= 8, "Mana insuficiente para a técnica.")
        fight["mana"] -= 8
        fight["boss"] -= power + bonus
    else:
        raise ValueError("Ação desconhecida no registro.")
    fight["turno"] += 1
    if fight["boss"] <= 0:
        settle(register, fight, now)
        return
    fight["vida"] -= pressure
    if fight["vida"] <= 0 or fight["turno"] >= 30:
        record(register, {"id": fight["id"], "guardiao": next((m["nome"] for m in fight.get("enemies",[]) if m["chefe"]),GUARDIANS[rank]), "quando": now,
                          "resultado": "derrota"})
        register["incursao"] = None
