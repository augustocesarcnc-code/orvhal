"""Authoritative single-player encounters. HTTP is only the command transport."""
import json
from pathlib import Path
from math import ceil, hypot
from random import SystemRandom
from uuid import uuid4

if __package__:
    from .registry import GUARDIANS, require
else:
    from registry import GUARDIANS, require

STEP = 50
LEASE = 350
DURATION = 360_000
DAY = 86_400_000
BOUNDS = (347, 851, 205, 729)
COMMANDS = ("attack", "skill", "guard", "dash", "summon", "dismiss", "potion")
ABILITIES = (
    ("avanco",12,4000,1,65,2), ("onda",16,8000,1,110,2.6),
    ("cura",22,14000,3,0,0), ("furia",18,20000,5,0,0),
    ("gelo",24,12000,8,140,1.2), ("meteoro",32,10000,12,100,4),
    ("barreira",20,18000,16,0,0), ("suprema",40,30000,1,240,0),
)
SUPREMES = {"guerreiro":4,"assassino":5.6,"mago":5.5,"arqueiro":3.1,"clerigo":3,"guardiao":0}
PROFILES = {
    "guerreiro": (96, 450, 23), "arqueiro": (235, 620, 21), "mago": (205, 650, 20),
    "clerigo": (150, 570, 20), "guardiao": (91, 510, 22), "assassino": (78, 370, 22),
}
WEAPONS = {
    "espada": (101,445,0), "montante": (123,680,8), "machado": (116,620,6),
    "lanca": (159,495,2), "maça": (95,600,5), "adaga": (77,345,0),
    "arco": (244,625,0), "cajado": (210,590,0),
}
ROUTE_BOSSES = (
    ("Rei Ossário","caveira","esq"), ("O Afogado","zombie","#8fbf7a"),
    ("Chefe Rikk","goblin","#9ccf5a"), ("Gorum","orc","#6f9f5f"),
    ("Alfa Cinzento","wolf","#b0a8a0"), ("Astério","minotaur","#b07a5a"),
    ("Troll de gelo","troll","#9fd8ff"),
)
TYPES = {"comum": 0, "vermelha": 2, "dupla": 1, "secreta": 3, "individual": 2}
ROUTES = json.loads(Path(__file__).with_name("routes.json").read_text())


def plan(rank, kind, route=None):
    if kind in ("expedicao","maritima"):
        return ROUTES["expedicoes" if kind=="expedicao" else "ilhas"].get(route)
    if kind == "treino":
        return ROUTES["treino"]
    return ROUTES["fendas"][rank] or ROUTES["cripta"]


def floor(room, x, y):
    def contains(box):
        left, top, right, bottom = box
        return left <= x <= right and top <= y <= bottom
    return (any(contains(box) for box in room["salas"])
            and not any(contains(box) for box in room["obstaculos"]))


def clear_path(room, ax, ay, bx, by):
    if room is None:
        return True
    steps = max(1, ceil(hypot(bx-ax, by-ay)/6))
    return all(floor(room, ax+(bx-ax)*i/steps, ay+(by-ay)*i/steps)
               for i in range(1, steps+1))


def enemy(identity, name, x, y, hp, boss=False):
    return {"id": identity, "nome": name, "x": x, "y": y, "vida": hp, "max": hp,
            "chefe": boss, "next": 0, "attack": 0, "aim": None}


def wave(fight):
    rank, phase = fight["rank"], fight["phase"]
    base = phase * 10
    room = fight.get("room")
    if fight["type"] == "treino":
        fight["enemies"] = [enemy(i, name, x, y, 999999) for i, (x,y,name) in
                            enumerate(((483,446,"Boneco de combate"),(732,439,"Alvo de arco"),(596,328,"Foco mágico")),1)]
        return
    name = GUARDIANS[rank]
    life = 120 + rank*34 + (phase-1)*40
    if room:
        _, bx, by = room["pontos"][-1]
        if not room.get("nome"):
            by = max(by,395)
        if not floor(room,bx,by):
            bx, by = room["entrada"]["x"], room["entrada"]["y"]-70
        escorts = room["pontos"][1:3]
        if room.get("chefe"):
            name, species, tint, life, _ = room["chefe"]
        elif fight["type"] in (*TYPES,"guilda"):
            name, species, tint = ROUTE_BOSSES[rank]
    else:
        bx, by = 600, 440
        escorts = [("Vigia da Cripta",485,505),("Vigia da Cripta",715,505)]
    boss = enemy(base,name,bx,by,life,True)
    if room and room.get("chefe"):
        boss["tema"] = [species,tint]
    elif room and room.get("tema"):
        boss["tema"] = room["tema"]
    elif room:
        boss["tema"] = [species,tint]
    if fight["type"] == "dupla" and phase == 1:
        boss["nome"] = "Sentinela da Primeira Margem"
    enemies = [boss]
    if fight["type"] != "individual":
        for n, (name,x,y) in enumerate(escorts,1):
            if not room or floor(room,x,y):
                scout = enemy(base+n,name,x,y,33+rank*8)
                if room and room.get("tema"):
                    scout["tema"] = room["tema"]
                enemies.append(scout)
    fight["enemies"] = enemies


def combat_profile(register):
    build = register.get("atributos", {})
    weapon = next((i for i in register.get("itens", []) if i["id"] == register.get("equipado")), None)
    gear = [item for item in register.get("itens",[]) if item["id"] in register.get("armadura",{}).values()]
    gems = [gem for item in ([weapon] if weapon else [])+gear for gem in item.get("g",[])]
    hp = 132 + register["nivel"]*6 + build.get("vigor", 0)*8
    mana = 36 + (12 if register.get("despertar") else 0) + build.get("espirito", 0)*3
    reach, cadence, power = PROFILES[register["classe"]]
    agility, spirit = build.get("agil",0), build.get("espirito",0)
    unified = register.get("migration") == 1
    weapon_type = weapon.get("armaTipo") if weapon and unified else None
    if weapon:
        power += weapon["tier"]*4 + weapon["up"]*2
    if weapon_type in WEAPONS:
        reach, cadence, bonus = WEAPONS[weapon_type]
        power += bonus
        if weapon_type == "cajado":
            mana += 6+weapon["tier"]*4
    if unified and register["classe"] == "arqueiro":
        power += agility//2
    return {"hp":hp+gems.count("esmeralda")*7, "mana":mana+gems.count("safira")*4,
            "reach":reach, "cadence":max(290,cadence-agility*(5 if weapon_type=="arco" else 3)),
            "power":power+register["nivel"]*2+build.get("forca",0)*2+gems.count("rubi")*3,
            "defense":3+build.get("vigor",0)+2*bool(register.get("titulo"))+
                      sum(2+item["tier"]+item["up"] for item in gear)+gems.count("topazio")*2,
            "skill":register.get("habilidade",0), "specialty":register.get("especializacao"),
            "arcane": 1+min(.45,spirit*.015), "healing": 1+min(.3,spirit*.01)}


def start(register, data, now, guild_member=False):
    rank, kind = data.get("rank"), data.get("type", "comum")
    require(register.get("classe") in PROFILES and register.get("incursao") is None,
            "Conclua a inscrição e encerre a incursão de Auren antes de entrar.")
    unified = register.get("migration") == 1
    route = data.get("route")
    expedition = kind in ("expedicao","maritima") and unified
    room = plan(0,kind,route) if expedition and isinstance(route,str) else None
    if expedition:
        require(room and room["rank"] <= register["rank"] and room.get("nivel",1) <= register["nivel"],
                "Expedição indisponível para o nível ou rank oficial.")
        rank = room["rank"]
    mandate = kind == "guilda" and unified and guild_member and type(rank) is int and rank == 5 and register["rank"]>=5
    if mandate:
        require(register.get("mandatoDia") != now//DAY, "O mandato de hoje já foi concluído.")
    training = kind == "treino" and unified and type(rank) is int and rank == 0
    require(training or expedition or mandate or (isinstance(kind,str) and kind in TYPES and type(rank) is int
            and TYPES[kind] <= rank <= register["rank"] and rank < len(GUARDIANS)),
            "Fenda indisponível para este rank.")
    require(kind not in ("secreta", "individual") or register.get("despertar"),
            "O Segundo Despertar é exigido nesta Fenda.")
    stats = combat_profile(register)
    hp, mana = stats["hp"], stats["mana"]
    fight = {"id": str(uuid4()), "rank": rank, "type": kind, "phase": 1, "state": "active",
             "time": now, "deadline": now+DURATION, "seq": 0, "event": None,
             "x": 600.0, "y": 685.0, "vida": hp, "vidaMax": hp, "mana": mana, "manaMax": mana,
             "stamina": 100.0, "dir": [0, -1], "motion": [0, 0, False], "until": now,
             "next": {}, "guard": 0, "evade": 0, "slow": 0, "count": 0,
             "stats": stats, "pocoes": register.get("materiais",{}).get("pocao",0), "potions_used": 0,
             "entity": None, "affinity": register.get("vestigio", 0)}
    if unified:
        room = room or plan(rank,kind)
        fight["room"] = room
        fight["abilities"] = {
            name: {"cost":cost,"cooldown":cooldown,"level":level,"radius":radius,"multiplier":multiplier,
                   "available":register["nivel"]>=level}
            for name,cost,cooldown,level,radius,multiplier in ABILITIES
        }
        fight["class"] = register["classe"]
        fight.update(room["entrada"])
    if training:
        fight["deadline"] = now+30_000
        fight["damage"] = 0
        fight["contacts"] = 0
    if kind == "secreta":
        _, x, y = fight["room"]["pontos"][1] if "room" in fight else ("Selo",484,346)
        fight["seal"] = {"x":x,"y":y}
        fight["enemies"] = []
    else:
        wave(fight)
    return fight


def move(actor, dx, dy, distance, room=None):
    length = hypot(dx, dy)
    if length <= 0.01:
        return
    if room:
        steps = max(1,ceil(distance/5))
        for _ in range(steps):
            x, y = actor["x"], actor["y"]
            tx, ty = x+dx/length*distance/steps, y+dy/length*distance/steps
            if floor(room,tx,y):
                actor["x"] = tx
            if floor(room,actor["x"],ty):
                actor["y"] = ty
        return
    left, right, top, bottom = BOUNDS
    actor["x"] = max(left, min(right, actor["x"] + dx/length*distance))
    actor["y"] = max(top, min(bottom, actor["y"] + dy/length*distance))


def strike(fight, target, amount):
    if fight["type"] == "treino":
        fight["damage"] += amount
        fight["contacts"] += 1
        return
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
        move(fight, dx, dy, distance*(0.7 if fight["slow"] > t else 1), fight.get("room"))
        if running:
            fight["stamina"] -= 1.5
    else:
        running = False
    if not running:
        fight["stamina"] = min(100, fight["stamina"]+0.55)
    fight["mana"] = min(fight["manaMax"], fight["mana"]+0.10)
    if fight["type"] == "treino":
        return
    for mob in targets(fight):
        if t < mob.get("frozen",0):
            continue
        x, y = fight["x"]-mob["x"], fight["y"]-mob["y"]
        distance = hypot(x,y)
        if mob["attack"] and t >= mob["attack"]:
            aim_x, aim_y = mob["aim"]
            if hypot(fight["x"]-aim_x, fight["y"]-aim_y) <= (72 if mob["chefe"] else 44) and t >= fight["evade"] and clear_path(fight.get("room"),mob["x"],mob["y"],fight["x"],fight["y"]):
                damage = max(1, (fight.get("room",{}).get("chefe",["",0,0,0,19])[4] if mob["chefe"] else 9)+fight["rank"]*3-fight["stats"]["defense"])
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
                move(mob, x, y, (72 if mob["chefe"] else 88)*STEP/1000, fight.get("room"))
    entity = fight["entity"]
    if entity and t >= entity["until"]:
        fight["entity"] = None
    elif entity and t >= entity["next"]:
        target = next((m for m in targets(fight) if hypot(m["x"]-fight["x"], m["y"]-fight["y"]) < 180
                       and clear_path(fight.get("room"),fight["x"],fight["y"],m["x"],m["y"])), None)
        if target:
            strike(fight, target, 8+3*fight["affinity"])
            entity["next"] = t+800
    if fight["vida"] <= 0:
        fight["state"] = "derrota"


def ability(fight, name, now, random):
    profile = fight["abilities"][name]
    if not profile["available"] or now < fight["next"].get("contact",0) or fight["mana"] < profile["cost"]:
        return
    stats = fight["stats"]
    classe = fight["class"]
    mobs = [mob for mob in targets(fight)
            if clear_path(fight["room"],fight["x"],fight["y"],mob["x"],mob["y"])]
    distance = lambda mob: hypot(mob["x"]-fight["x"],mob["y"]-fight["y"])
    nearest = min(mobs,key=distance,default=None)
    if name == "meteoro" and (not nearest or distance(nearest)>stats["reach"]+55):
        return
    fight["mana"] -= profile["cost"]
    fight["next"][name] = now+profile["cooldown"]
    fight["next"]["contact"] = now+650
    origin = fight
    multiplier = profile["multiplier"]
    if name == "avanco":
        if nearest and distance(nearest)<210:
            fight["dir"] = [nearest["x"]-fight["x"], nearest["y"]-fight["y"]]
        move(fight,*fight["dir"], min(125,distance(nearest)) if nearest and distance(nearest)<210 else 125,fight["room"])
    elif name == "meteoro":
        origin = nearest
    elif name == "cura":
        fraction = .5*stats.get("healing",1) if classe=="clerigo" else .35
        fight["vida"] = min(fight["vidaMax"],fight["vida"]+round(fight["vidaMax"]*fraction))
    elif name == "barreira":
        fight["evade"] = now+(7000 if classe=="guardiao" else 5000)
    elif name == "furia":
        fight["fury"] = now+8000
    elif name == "suprema":
        multiplier = SUPREMES[classe]
        if classe in ("clerigo","guardiao"):
            fight["vida"] = fight["vidaMax"]
        if classe == "guardiao":
            fight["evade"] = now+10000
    hits = []
    if multiplier:
        for mob in mobs:
            if hypot(mob["x"]-origin["x"],mob["y"]-origin["y"])>profile["radius"]:
                continue
            critical = random.randrange(100)<12
            power = stats["power"] * multiplier * (1+.15*stats["skill"])
            power *= (1.5 if fight.get("fury",0)>now else 1)*(1.5 if critical else 1)
            if classe == "mago":
                power *= 1.35*stats.get("arcane",1)
            damage = round(power)
            strike(fight,mob,damage)
            hits.append({"id":mob["id"],"x":mob["x"],"y":mob["y"],"damage":damage,"critical":critical})
            if name == "gelo":
                mob["frozen"] = now+1250
    fight["event"] = {"seq":fight["seq"],"action":name,"hits":hits,
                      "x":origin["x"],"y":origin["y"],"damage":sum(hit["damage"] for hit in hits)}


def command(fight, action, target, now, random):
    if isinstance(action,str) and action in fight.get("abilities",{}):
        if now >= fight["next"].get(action,0):
            ability(fight,action,now,random)
        return
    if action not in COMMANDS or (action == "skill" and "abilities" in fight) or now < fight["next"].get(action, 0):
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
        if (mob and hypot(mob["x"]-fight["x"], mob["y"]-fight["y"]) <= stats["reach"]+(55 if mana else 0)
                and clear_path(fight.get("room"), fight["x"], fight["y"], mob["x"], mob["y"])):
            critical = random.randrange(100) < 12+8*(especialidade == "assassino")
            dealt = stats["power"]*(3 if critical else 2)//2 + (14+stats["skill"]*3 if mana else 0)
            if fight.get("fury",0)>now:
                dealt = dealt*3//2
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
        move(fight, *fight["dir"], 62, fight.get("room"))
        fight["next"][action] = now+1300
        fight["event"] = {"seq":fight["seq"],"action":"dash"}
    elif action == "summon" and fight["affinity"] and fight["mana"] >= 14 and not fight["entity"]:
        fight["mana"] -= 14
        fight["entity"] = {"until": now+14000, "next": now+400,
                           "nome": "Comandante do Limiar" if fight["affinity"] == 3 else "Vestígio do Limiar"}
        fight["next"][action] = now+17000
    elif action == "potion" and fight.get("pocoes",0)>0 and fight["vida"]<fight["vidaMax"]:
        fight["pocoes"] -= 1
        fight["potions_used"] = fight.get("potions_used",0)+1
        fight["vida"] = min(fight["vidaMax"],fight["vida"]+32)
        fight["next"][action] = now+4500
        fight["event"] = {"seq":fight["seq"],"action":"potion"}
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
        fight["state"] = "treino" if fight["type"] == "treino" else "expirada"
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
            "room": fight.get("room"), "loot": fight.get("loot"), "pocoes": fight.get("pocoes",0), "contacts": fight.get("contacts"), "damage": fight.get("damage"),
            "abilities":fight.get("abilities"),
            "cooldowns": {action:max(0,fight["next"].get(action,0)-now)
                          for action in (*COMMANDS,*fight.get("abilities",{}))},
            "enemies": [{k:v for k,v in m.items() if k != "next"} for m in targets(fight)]}
