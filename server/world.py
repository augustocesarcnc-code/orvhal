"""Authoritative single-player encounters. HTTP is only the command transport."""
from math import hypot
from random import SystemRandom
from uuid import uuid4

if __package__:
    from .registry import GUARDIANS, require
else:
    from registry import GUARDIANS, require

STEP = 50
LEASE = 350
DURATION = 360_000
BOUNDS = (347, 851, 205, 729)
COMMANDS = ("attack", "skill", "guard", "dash", "summon", "dismiss")
PROFILES = {
    "guerreiro": (96, 450, 23), "arqueiro": (235, 620, 21), "mago": (205, 650, 20),
    "clerigo": (150, 570, 20), "guardiao": (91, 510, 22), "assassino": (78, 370, 22),
}
TYPES = {"comum": 0, "vermelha": 2, "dupla": 1, "secreta": 3, "individual": 2}


def enemy(identity, name, x, y, hp, boss=False):
    return {"id": identity, "nome": name, "x": x, "y": y, "vida": hp, "max": hp,
            "chefe": boss, "next": 0, "attack": 0, "aim": None}


def wave(fight):
    rank, phase = fight["rank"], fight["phase"]
    base = phase * 10
    boss = enemy(base, GUARDIANS[rank], 600, 440, 120 + rank*34 + (phase-1)*40, True)
    if fight["type"] == "dupla" and phase == 1:
        boss["nome"] = "Sentinela da Primeira Margem"
    enemies = [boss]
    if fight["type"] != "individual":
        for n, x in enumerate((485, 715), 1):
            enemies.append(enemy(base+n, "Vigia da Cripta", x, 505, 33+rank*8))
    fight["enemies"] = enemies


def combat_profile(register):
    build = register.get("atributos", {})
    weapon = next((i for i in register.get("itens", []) if i["id"] == register.get("equipado")), None)
    hp = 132 + register["nivel"]*6 + build.get("vigor", 0)*8
    mana = 36 + (12 if register.get("despertar") else 0) + build.get("espirito", 0)*3
    reach, cadence, power = PROFILES[register["classe"]]
    if weapon:
        power += weapon["tier"]*4 + weapon["up"]*2
    return {"hp":hp, "mana":mana, "reach":reach, "cadence":cadence,
            "power":power+register["nivel"]*2+build.get("forca",0)*2,
            "defense":3+build.get("vigor",0)+2*bool(register.get("titulo")),
            "skill":register.get("habilidade",0), "specialty":register.get("especializacao")}


def start(register, data, now):
    rank, kind = data.get("rank"), data.get("type", "comum")
    require(register.get("classe") in PROFILES and register.get("incursao") is None,
            "Conclua a inscrição e encerre a incursão de Auren antes de entrar.")
    require(isinstance(kind, str) and kind in TYPES and type(rank) is int
            and TYPES[kind] <= rank <= register["rank"], "Fenda indisponível para este rank.")
    require(kind not in ("secreta", "individual") or register.get("despertar"),
            "O Segundo Despertar é exigido nesta Fenda.")
    stats = combat_profile(register)
    hp, mana = stats["hp"], stats["mana"]
    fight = {"id": str(uuid4()), "rank": rank, "type": kind, "phase": 1, "state": "active",
             "time": now, "deadline": now+DURATION, "seq": 0, "event": None,
             "x": 600.0, "y": 685.0, "vida": hp, "vidaMax": hp, "mana": mana, "manaMax": mana,
             "stamina": 100.0, "dir": [0, -1], "motion": [0, 0, False], "until": now,
             "next": {}, "guard": 0, "evade": 0, "slow": 0, "count": 0,
             "stats": stats,
             "entity": None, "affinity": register.get("vestigio", 0)}
    if kind == "secreta":
        fight["seal"] = {"x":484,"y":346}
        fight["enemies"] = []
    else:
        wave(fight)
    return fight


def move(actor, dx, dy, distance):
    length = hypot(dx, dy)
    if length <= 0.01:
        return
    left, right, top, bottom = BOUNDS
    actor["x"] = max(left, min(right, actor["x"] + dx/length*distance))
    actor["y"] = max(top, min(bottom, actor["y"] + dy/length*distance))


def strike(fight, target, amount):
    target["vida"] = max(0, target["vida"]-amount)
    if target["vida"] == 0:
        fight["count"] += 1


def targets(fight):
    return [m for m in fight["enemies"] if m["vida"] > 0]


def tick(fight, t):
    dx, dy, sprint = fight["motion"]
    if t <= fight["until"] and (dx or dy):
        running = sprint and fight["stamina"] >= 1.5
        distance = (158 if running else 105)*STEP/1000
        move(fight, dx, dy, distance*(0.7 if fight["slow"] > t else 1))
        if running:
            fight["stamina"] -= 1.5
    else:
        running = False
    if not running:
        fight["stamina"] = min(100, fight["stamina"]+0.55)
    fight["mana"] = min(fight["manaMax"], fight["mana"]+0.10)
    for mob in targets(fight):
        x, y = fight["x"]-mob["x"], fight["y"]-mob["y"]
        distance = hypot(x,y)
        if mob["attack"] and t >= mob["attack"]:
            aim_x, aim_y = mob["aim"]
            if hypot(fight["x"]-aim_x, fight["y"]-aim_y) <= (72 if mob["chefe"] else 44) and t >= fight["evade"]:
                damage = max(1, (19 if mob["chefe"] else 9)+fight["rank"]*3-fight["stats"]["defense"])
                fight["vida"] -= max(1, damage//3) if t < fight["guard"] else damage
                if mob["chefe"] and t >= fight["guard"]:
                    fight["slow"] = t+650
            mob["attack"], mob["aim"] = 0, None
        elif not mob["attack"]:
            if distance <= (130 if mob["chefe"] else 52) and t >= mob["next"]:
                charge = 570 if mob["chefe"] else 360
                if mob["chefe"] and mob["vida"]*2 < mob["max"]:
                    charge -= 120
                mob["attack"], mob["next"] = t+charge, t+1200+charge
                mob["aim"] = [fight["x"], fight["y"]]
            elif distance > 38:
                move(mob, x, y, (72 if mob["chefe"] else 88)*STEP/1000)
    entity = fight["entity"]
    if entity and t >= entity["until"]:
        fight["entity"] = None
    elif entity and t >= entity["next"]:
        target = next((m for m in targets(fight) if hypot(m["x"]-fight["x"], m["y"]-fight["y"]) < 180), None)
        if target:
            strike(fight, target, 8+3*fight["affinity"])
            entity["next"] = t+800
    if fight["vida"] <= 0:
        fight["state"] = "derrota"


def command(fight, action, target, now, random):
    if action not in COMMANDS or now < fight["next"].get(action, 0):
        return
    stats = fight["stats"]
    if action in ("attack", "skill"):
        if now < fight["next"].get("contact", 0):
            return
        mana = 8 if action == "skill" else 0
        if fight["mana"] < mana:
            return
        available = targets(fight)
        mob = next((m for m in available if m["id"] == target), None)
        if target is None:
            mob = min(available, key=lambda m:hypot(m["x"]-fight["x"], m["y"]-fight["y"]), default=None)
        fight["mana"] -= mana
        especialidade = stats["specialty"]
        fight["next"][action] = now+(1900 if mana else stats["cadence"]-65*(especialidade == "arqueiro"))
        fight["next"]["contact"] = now+min(stats["cadence"], 360)
        dealt = 0
        critical = False
        if mob and hypot(mob["x"]-fight["x"], mob["y"]-fight["y"]) <= stats["reach"]+(55 if mana else 0):
            critical = random.randrange(100) < 12+8*(especialidade == "assassino")
            dealt = stats["power"]*(3 if critical else 2)//2 + (14+stats["skill"]*3 if mana else 0)
            if mana:
                dealt += 8*(especialidade in ("mago","guerreiro"))
                if especialidade == "clerigo":
                    fight["vida"] = min(fight["vidaMax"],fight["vida"]+11)
            strike(fight, mob, dealt)
        fight["event"] = {"seq": fight["seq"], "action": action, "target": mob["id"] if mob else None,
                          "damage": dealt, "critical": critical}
    elif action == "guard" and fight["stamina"] >= 12:
        fight["stamina"] -= 12
        fight["guard"] = now+(1000 if stats["specialty"] == "guardiao" else 780)
        fight["next"][action] = now+1100
        fight["event"] = {"seq":fight["seq"],"action":"guard"}
    elif action == "dash" and fight["stamina"] >= 24:
        fight["stamina"] -= 24
        fight["evade"] = now+300
        move(fight, *fight["dir"], 62)
        fight["next"][action] = now+1300
        fight["event"] = {"seq":fight["seq"],"action":"dash"}
    elif action == "summon" and fight["affinity"] and fight["mana"] >= 14 and not fight["entity"]:
        fight["mana"] -= 14
        fight["entity"] = {"until": now+14000, "next": now+400,
                           "nome": "Comandante do Limiar" if fight["affinity"] == 3 else "Vestígio do Limiar"}
        fight["next"][action] = now+17000
    elif action == "dismiss":
        fight["entity"] = None


def advance(fight, data, now, random=None):
    seq = data.get("seq")
    require(type(seq) is int and 1 <= seq <= 2**31-1, "Sequência inválida.")
    if fight["state"] != "active" or seq <= fight["seq"]:
        return False
    require(seq == fight["seq"]+1, "A intenção anterior ainda não foi reconhecida.")
    random = random or SystemRandom()
    if now >= fight["deadline"]:
        fight["state"] = "expirada"
    elif data.get("command") == "leave" and fight["type"] != "vermelha":
        fight["state"] = "retirada"
    else:
        # Ignore historical idle time beyond the lease. A reconnect cannot
        # accumulate an unlimited simulation backlog or movement budget.
        start_time = max(fight["time"], now-LEASE)
        for t in range(start_time+STEP, now+1, STEP):
            tick(fight, t)
            fight["time"] = t
            if fight["state"] != "active":
                break
        if now - fight["time"] >= LEASE:
            fight["time"] = start_time
        if fight["state"] == "active":
            x, y, sprint = data.get("x", 0), data.get("y", 0), data.get("sprint", False)
            require(type(x) is int and type(y) is int and abs(x) <= 1 and abs(y) <= 1 and type(sprint) is bool,
                    "Direção inválida.")
            fight["motion"], fight["until"] = [x,y,sprint], now+LEASE
            if x or y:
                fight["dir"] = [x,y]
            fight["seq"] = seq
            command(fight, data.get("command"), data.get("target"), now, random)
            seal = fight.get("seal")
            if seal:
                if hypot(fight["x"]-seal["x"],fight["y"]-seal["y"]) <= 42:
                    fight["seal"] = None
                    wave(fight)
            elif not targets(fight):
                if fight["type"] == "dupla" and fight["phase"] == 1:
                    fight["phase"] = 2
                    wave(fight)
                else:
                    fight["state"] = "vitória"
    fight["seq"] = seq
    return True


def describe(fight, now):
    return {**{key: fight[key] for key in ("id","rank","type","state","seq","x","y","vida","vidaMax",
                                           "deadline","mana","manaMax","stamina","phase","event","entity")},
            "serverTime": now, "bounds": BOUNDS, "seal": fight.get("seal"),
            "cooldowns": {action:max(0,fight["next"].get(action,0)-now) for action in COMMANDS},
            "enemies": [{k:v for k,v in m.items() if k != "next"} for m in targets(fight)]}
