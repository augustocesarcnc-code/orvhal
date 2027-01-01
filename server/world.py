"""Authoritative single-player encounters. HTTP is only the command transport."""
import json
from pathlib import Path
from math import ceil, hypot
from random import SystemRandom
from uuid import uuid4

if __package__:
    from .registry import GUARDIANS, GUILD_CYCLE, crisis, require
    from . import gathering, summons, journey
else:
    from registry import GUARDIANS, GUILD_CYCLE, crisis, require
    import gathering
    import summons
    import journey

STEP = 50
LEASE = 350
DURATION = 360_000
DAY = 86_400_000
BOUNDS = (347, 851, 205, 729)
COMMANDS = ("attack", "skill", "guard", "dash", "summon", "dismiss", "potion", "returnStone")
RETURN_TYPES = ("comum","dupla","oculta","secreta","expedicao")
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
SPECIALTIES = json.loads((Path(__file__).resolve().parents[1]/"src"/"especializacoes.json").read_text())
WEAPONS = {
    "espada": (101,445,0), "montante": (123,680,8), "machado": (116,620,6),
    "lanca": (159,495,2), "maça": (95,600,5), "adaga": (77,345,0),
    "arco": (244,625,0), "cajado": (210,590,0),
}
ROUTE_BOSSES = (
    ("Rei Ossário","caveira","esq"), ("O Afogado","zombie","#8fbf7a"),
    ("Chefe Rikk","goblin","#9ccf5a"), ("Gorum","orc","#6f9f5f"),
    ("Alfa Cinzento","wolf","#b0a8a0"), ("Astério","minotaur","#b07a5a"),
    ("Troll de gelo","troll","#9fd8ff"), ("Conde Varn","vampire","#e0c0d8"),
    ("Senhor das brasas","minotaur","#ff6a4a"), ("O Primordial","vampire","#9a6bff"),
)
TYPES = {"comum": 0, "vermelha": 2, "dupla": 1, "secreta": 3, "individual": 2, "oculta": 0}
ROUTES = json.loads(Path(__file__).with_name("routes.json").read_text())
MARITIME = json.loads((Path(__file__).resolve().parents[1]/"src"/"despojos-orvhal.json").read_text())["caves"]
NPCS = json.loads((Path(__file__).resolve().parents[1]/"src"/"companheiros-veyr.json").read_text())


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
    if fight["type"]=="prova":
        spawn_trial_wave(fight,phase)
        return
    if fight["type"]=="ruptura":
        rank = fight["rank"]
        if phase==1:
            enemies = [enemy(n+1,"Invasor da Brecha",737+n*47,590,34+rank*12) for n in range(4)]
            for mob in enemies:
                mob["tema"] = ["zombie","#788bc6"]
        else:
            enemies = [enemy(10,"Arauto da Brecha",823,590,155+34*rank,True),
                       *[enemy(11+n,"Escolta da Brecha",x,614,40+rank*8) for n,x in enumerate((773,873))]]
            for mob in enemies:
                mob["tema"] = ["orc","#bb7363"]
        fight["enemies"] = enemies
        return
    if fight["type"] == "treino":
        fight["enemies"] = [enemy(i, name, x, y, 999999) for i, (x,y,name) in
                            enumerate(((483,446,"Boneco de combate"),(732,439,"Alvo de arco"),(596,328,"Foco mágico")),1)]
        return
    name = GUARDIANS[rank] if rank<len(GUARDIANS) else ROUTE_BOSSES[rank][0]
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
        elif fight["type"] in (*TYPES,"guilda","testemunha"):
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
    variants = {
        "vermelha":("Varkel, o Carcereiro Rubro","minotaur","#ba8fff"),
        "individual":("Contraface","vampire","#9e87bf"),
        "oculta":("Guardião da Capela","caveira","#9ec3b2"),
        "testemunha":("Neral, o Carcereiro do Fio Partido","vampire","#7ad7cb"),
    }
    if room and fight["type"] in variants:
        boss["nome"],*boss["tema"] = variants[fight["type"]]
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


def spawn_trial_wave(fight, phase):
    trial = fight["trial"]
    strong = trial["route"] in ("classe","evolucao")
    hp = (62 if strong else 23)+min(18,phase*3)
    for n,x in enumerate((548,599,651)):
        invader = enemy(phase*10+n,"Vigia do Intervalo",x,579+n*6,hp)
        invader["tema"] = SPECIALTIES[trial["target"]]["inimigos"] if strong else ["caveira","#a9a6d3"]
        fight["enemies"].append(invader)


def trial_tick(fight, now):
    trial = fight["trial"]
    trial["remaining"] = max(0,trial["remaining"]-STEP)
    if trial["remaining"]>0 and now>=trial["next"] and len(targets(fight))<=9:
        fight["enemies"] = targets(fight)
        trial["wave"] += 1
        spawn_trial_wave(fight,trial["wave"])
        trial["next"] = now+(7000 if trial["route"]=="evolucao" else 9000)


def combat_profile(register):
    build = register.get("atributos", {})
    weapon = next((i for i in register.get("itens", []) if i["id"] == register.get("equipado")), None)
    gear = [item for item in register.get("itens",[]) if item["id"] in register.get("armadura",{}).values()]
    equipment = ([weapon] if weapon else [])+gear
    gems = [gem for item in equipment for gem in item.get("g",[])]
    imbuements = [item.get("imbuido") for item in equipment]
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
    discipline = (weapon_type or ("espada" if weapon else "desarmado")) if unified else None
    mastery = min(10,register.get("proficienciaArmas",{}).get(discipline,0)//20)
    power = round((power+register["nivel"]*2+build.get("forca",0)*2+gems.count("rubi")*3
                   +2*min(3,imbuements.count("brasa")))*(1+mastery*.008))
    return {"hp":hp+gems.count("esmeralda")*7, "mana":mana+gems.count("safira")*4,
            "reach":reach, "cadence":max(290,cadence-agility*(5 if weapon_type=="arco" else 3)),
            "power":power,"weaponMastery":mastery,"discipline":discipline,
            "defense":3+build.get("vigor",0)+(3 if register.get("titulo")=="Sobrevivente do Limiar" else 2*bool(register.get("titulo")))+
                      sum(2+item["tier"]+item["up"] for item in gear)+gems.count("topazio")*2+2*min(3,imbuements.count("guarda")),
            "lifesteal":min(3,imbuements.count("sede")),
            "projectile": (weapon_type if weapon_type in ("arco","cajado") else
                           {"arqueiro":"arco","mago":"cajado","clerigo":"cajado"}.get(register["classe"])
                           if not weapon_type and unified else None),
            "skill":register.get("habilidade",0), "specialty":register.get("especializacao"),
            "arcane": 1+min(.45,spirit*.015), "healing": 1+min(.3,spirit*.01)}


def ability_profiles(register):
    practice = register.get("dominioHabilidades",{})
    result = {}
    for name,cost,cooldown,level,radius,multiplier in ABILITIES:
        grade = min(5,practice.get(name,0)//10)
        result[name] = {"cost":cost,"cooldown":round(cooldown*(1-.025*grade)),
                        "level":level,"radius":radius,"multiplier":multiplier,
                        "available":register["nivel"]>=level,"grade":grade}
    classe = register["classe"]
    specialty = SPECIALTIES[classe]
    talent = register.get("talentosOficiais",{}).get(classe,0)
    if register.get("especializacao")==classe:
        result["tecnica"] = {"cost":28,"cooldown":19000,"level":1,"radius":specialty["raio"],
                             "multiplier":2.25,"available":talent>=2,"name":specialty["secreto"]}
        if talent==3:
            result["suprema"]["ascended"] = True
    if register.get("missoes",{}).get("individual"):
        result["pulso"] = {"cost":26,"cooldown":22000,"level":1,"radius":115,
                          "multiplier":1.4,"available":True,"name":"Pulso do Intervalo"}
    if register.get("egideOficial"):
        result["egide"] = {"cost":22,"cooldown":15000,"level":1,"radius":50,
                          "multiplier":0,"available":True,"name":"Égide Rúnica"}
    return result


def gain_practice(register, fight):
    learned = register.setdefault("dominioHabilidades",{})
    for name,count in fight.get("practiced",{}).items():
        learned[name] = min(50, learned.get(name,0)+count)


def start(register, data, now, guild_member=False):
    rank, kind = data.get("rank"), data.get("type", "comum")
    require(register.get("classe") in PROFILES and register.get("incursao") is None,
            "Conclua a inscrição e encerre a incursão de Auren antes de entrar.")
    unified = register.get("migration") == 1
    route = data.get("route")
    breach = crisis(now//1000//GUILD_CYCLE) if kind=="ruptura" and unified else None
    if kind=="ruptura":
        require(breach and register["rank"]>=breach["rank"] and register.get("rupturaConcluida")!=breach["id"],
                "A convocação expirou, já foi concluída ou exige rank C.")
        rank = breach["rank"]
    trial = journey.trial_profile(register,route,data.get("trialClass")) if kind=="prova" and unified else None
    if trial:
        rank = 0
    expedition = kind in ("expedicao","maritima") and unified
    room = plan(0,kind,route) if expedition and isinstance(route,str) else None
    if expedition:
        require(room and room["rank"] <= register["rank"] and room.get("nivel",1) <= register["nivel"],
                "Expedição indisponível para o nível ou rank oficial.")
        if kind=="maritima":
            require(register.get("convocacoes",{}).get(route),"Apresente a convocação de Odran para esta ilha.")
        rank = room["rank"]
    witness = (kind=="testemunha" and unified and register["rank"]>=2 and register.get("despertar")
               and register.get("especializacao") and register.get("testemunhaConvocada")
               and not register.get("testemunhaLiberta"))
    if witness:
        rank = 2
    mandate = kind == "guilda" and unified and guild_member and type(rank) is int and rank == 5 and register["rank"]>=5
    if mandate:
        require(register.get("mandatoDia") != now//DAY, "O mandato de hoje já foi concluído.")
    training = kind == "treino" and unified and type(rank) is int and rank == 0
    advanced = (unified and kind=="comum" and type(rank) is int and 7<=rank<len(ROUTE_BOSSES)
                and register["rank"]==6 and register.get("despertar")
                and (rank==7 or register.get("vitoriasAvancadas",{}).get(str(rank-1),0)>0))
    hidden = (unified and kind=="oculta" and type(rank) is int and rank==0
              and register.get("descobertaBosque"))
    require(training or trial or expedition or mandate or breach or advanced or hidden or witness or (isinstance(kind,str) and kind in TYPES
            and kind not in ("oculta","testemunha") and type(rank) is int and TYPES[kind]<=rank<=register["rank"] and rank<len(GUARDIANS)),
            "Fenda indisponível para este rank.")
    require(kind not in ("secreta", "individual") or register.get("despertar"),
            "O Segundo Despertar é exigido nesta Fenda.")
    if unified and kind=="dupla" and register.get("capitulo",1)<4:
        require(register.get("capitulo",1)==3 and register.get("chavesOficiais",{}).get("dupla",1)>0,
                "Conclua o Arquivo Impossível para receber a Chave Bifurcada.")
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
        if breach:
            room = ROUTES["ruptura"]
            fight["crisis"] = breach["id"]
        room = room or plan(rank,kind)
        fight["room"] = room
        fight["route"] = route if expedition else None
        fight["abilities"] = ability_profiles(register)
        fight["class"] = register["classe"]
        fight["returnStones"] = register.get("materiais",{}).get("retorno",0)
        fight["returnStonesUsed"] = 0
        fight["army"] = summons.profiles(register)
        fight["activeSummons"] = {}
        fight["preferredSummon"] = register.get("entidadePreferida")
        power = stats["power"]*5+stats["defense"]*6+hp*.5
        fight["summonLimit"] = 1+int(power>=280 and mana>=82)+int(power>=430 and mana>=120)
        fight.update(room["entrada"])
    if trial:
        fight["deadline"] = now+trial["duration"]*1000
        fight["trial"] = {**trial,"remaining":trial["survival"]*1000,"next":now+9000,"wave":1}
        fight["enemies"] = []
        fight.update(x=600,y=648)
    if training:
        fight["deadline"] = now+30_000
        fight["damage"] = 0
        fight["contacts"] = 0
        fight["training"] = {"next":now+4000,"reactions":0}
    if kind == "secreta":
        _, x, y = fight["room"]["pontos"][1] if "room" in fight else ("Selo",484,346)
        fight["seal"] = {"x":x,"y":y}
        fight["enemies"] = []
    else:
        wave(fight)
    if unified:
        if kind=="maritima":
            fight["voyage"] = {"stage":"boss","island":route}
        if kind=="expedicao":
            fight["spentSites"] = list(register.get("veiosEsgotados",[]))
            fight["expeditionAmbush"] = SystemRandom().randrange(2)==0
        journey.watch(register,fight,now//1000)
        assign_companions(fight,data,guild_member)
    return fight


def assign_companions(fight, data, guild_member):
    names = data.get("companions",[])
    require(isinstance(names,list) and len(names)<=4 and all(isinstance(n,str) and n in tuple(NPCS)[:4] for n in names)
            and len(names)==len(set(names)),"Escolha até quatro companheiros de Veyr.")
    raid = data.get("formation")=="raid"
    if raid:
        require(fight["type"]=="maritima" and guild_member,"A raid marítima exige vínculo com uma guilda.")
        names = list(NPCS)
        for mob in fight["enemies"]:
            hp = round(mob["max"]*1.34)
            mob.update(vida=hp,max=hp)
        fight["formation"] = "raid"
    if names:
        require(fight["type"] not in ("individual","testemunha","treino","prova"),"Esta rota é individual.")
        fight["companions"] = [
            {"id":"npc:"+name,"name":name,"class":NPCS[name]["class"],"role":NPCS[name]["role"],
             "x":fight["x"],"y":fight["y"],"direction":[0,-1],"next":fight["time"]+500,
             "looks":{},"life":0,"maxLife":0,"online":True,"state":"active","summons":[]}
            for name in names
        ]


def tick_companions(fight, now):
    room = fight["room"]
    for actor in fight["companions"]:
        nearby = (m for m in targets(fight) if hypot(m["x"]-fight["x"],m["y"]-fight["y"])<=210)
        mob = min(nearby,key=lambda m:hypot(m["x"]-actor["x"],m["y"]-actor["y"]),default=None)
        target = mob or fight
        x,y = target["x"]-actor["x"],target["y"]-actor["y"]
        role = actor["role"]
        if hypot(x,y)>(110 if mob and role in ("Mago","Arqueiro","Curandeiro") else 34):
            move(actor,x,y,110*STEP/1000,room)
            actor["direction"] = [x,y]
            continue
        if not mob or now<actor["next"] or not clear_path(room,actor["x"],actor["y"],mob["x"],mob["y"]):
            continue
        actor["next"] = now+1250
        actor["event"] = {"seq":now,"action":"attack"}
        damage = round(fight["stats"]["power"]*(.16 if fight.get("formation")=="raid" else .23))
        mob["vida"] = max(0,mob["vida"]-max(1,damage))
        if mob["vida"]==0:
            fight["count"] += 1
        if role=="Curandeiro" and fight["vida"]<fight["vidaMax"]*.72 and now>=actor.get("support",0):
            fight["vida"] = min(fight["vidaMax"],fight["vida"]+round(fight["vidaMax"]*.14))
            actor["support"] = now+10000
        if role=="Tanque" and now>=actor.get("support",0):
            fight["guard"] = max(fight["guard"],now+1150)
            actor["support"] = now+11000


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
    actual = min(target["vida"],amount)
    fight["contribution"] = fight.get("contribution",0)+actual
    target["vida"] -= actual
    if lifesteal := fight["stats"].get("lifesteal",0):
        fight["vida"] = min(fight["vidaMax"],fight["vida"]+actual*lifesteal/100)
    if target["vida"] == 0:
        fight["count"] += 1


def launch_projectile(fight, target, power, critical, now, weapon, action=None):
    x, y = fight["x"],fight["y"]
    distance = hypot(target["x"]-x,target["y"]-y)
    speed = 490 if weapon=="arco" else 310
    if action in ("tecnica","suprema"):
        speed = 500
    flight = max(110,ceil(1000*distance/speed))
    flights = fight.setdefault("projectiles",[])
    if len(flights)<32:
        flights.append({"id":fight["seq"]*32+len(flights),"weapon":weapon,"action":action,
                        "x":x,"y":y,"tx":target["x"],"ty":target["y"],"target":target["id"],
                        "launched":now,"arrives":now+flight,"power":power,"critical":critical,"room":fight["room"]["arte"]})


def practice_weapon(fight):
    if fight["type"]!="treino" and fight["stats"].get("discipline"):
        fight["weaponPractice"] = min(200,fight.get("weaponPractice",0)+1)


def practice(fight, action):
    if fight["type"]!="treino":
        practiced = fight.setdefault("practiced",{})
        practiced[action] = min(10,practiced.get(action,0)+1)


def tick_projectiles(fight, now):
    if "projectiles" not in fight:
        return
    effects = [impact for impact in fight.get("impacts",[]) if now-impact["time"]<=750]
    remaining = []
    for shot in fight["projectiles"]:
        if shot["room"]!=fight["room"]["arte"]:
            continue
        if now<shot["arrives"]:
            remaining.append(shot)
            continue
        mob = next((m for m in fight["enemies"] if m["id"]==shot["target"] and m["vida"]>0),None)
        landed = (mob and hypot(mob["x"]-shot["tx"],mob["y"]-shot["ty"]) <= (37 if mob["chefe"] else 26)
                  and clear_path(fight.get("room"),shot["x"],shot["y"],mob["x"],mob["y"]))
        if landed:
            strike(fight,mob,shot["power"])
            if not shot["action"]:
                practice_weapon(fight)
            if shot["action"] and not any(hit.get("action")==shot["action"] and hit["id"]//32==shot["id"]//32
                                          and hit["damage"] for hit in effects):
                practice(fight,shot["action"])
        effects.append({"id":shot["id"],"time":now,"weapon":shot["weapon"],"action":shot["action"],
                        "x":mob["x"] if landed else shot["tx"],"y":mob["y"] if landed else shot["ty"],
                        "damage":shot["power"] if landed else 0,"critical":shot["critical"]})
    fight["projectiles"] = remaining
    fight["impacts"] = effects


def projectile_view(fight):
    return [{key:value for key,value in shot.items() if key not in ("target","power","critical","room")}
            for shot in fight.get("projectiles",[])]



def targets(fight):
    return [m for m in fight["enemies"] if m["vida"] > 0]


def tick_actor(fight, t):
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


def tick_enemies(arena, actors, t):
    room = arena.get("room")
    for mob in targets(arena):
        if t < mob.get("frozen",0):
            continue
        if mob["attack"] and t >= mob["attack"]:
            aim_x, aim_y = mob["aim"]
            for actor in actors:
                if (actor["vida"] <= 0 or t < actor["evade"]
                        or hypot(actor["x"]-aim_x,actor["y"]-aim_y) > (72 if mob["chefe"] else 44)
                        or not clear_path(room,mob["x"],mob["y"],actor["x"],actor["y"])):
                    continue
                base = (room or {}).get("chefe",["",0,0,0,19])[4] if mob["chefe"] else 9
                damage = max(1,base+arena["rank"]*3-actor["stats"]["defense"])
                actor["vida"] -= max(1,damage//3) if t < actor["guard"] else damage
                if mob["chefe"] and t >= actor["guard"]:
                    actor["slow"] = t+650
            mob["attack"], mob["aim"] = 0, None
        if mob["attack"]:
            continue
        reachable = (actor for actor in actors if actor["vida"] > 0)
        target = min(reachable,key=lambda actor:hypot(actor["x"]-mob["x"],actor["y"]-mob["y"]),default=None)
        if not target:
            continue
        x, y = target["x"]-mob["x"], target["y"]-mob["y"]
        distance = hypot(x,y)
        if distance <= (130 if mob["chefe"] else 52) and t >= mob["next"]:
            charge = 570 if mob["chefe"] else 360
            if mob["chefe"] and mob["vida"]*2 < mob["max"]:
                charge -= 120
            mob["attack"], mob["next"] = t+charge, t+1200+charge
            mob["aim"] = [target["x"],target["y"]]
        elif distance > 38:
            move(mob,x,y,(72 if mob["chefe"] else 88)*STEP/1000,room)


def tick_summon(fight, t):
    if "activeSummons" in fight:
        update_army(fight,t)
        return
    entity = fight["entity"]
    if entity and t >= entity["until"]:
        fight["entity"] = None
    elif entity and t >= entity["next"]:
        target = next((m for m in targets(fight) if hypot(m["x"]-fight["x"], m["y"]-fight["y"]) < 180
                       and clear_path(fight.get("room"),fight["x"],fight["y"],m["x"],m["y"])), None)
        if target:
            strike(fight, target, 8+3*fight["affinity"])
            entity["next"] = t+800


def update_army(fight, now):
    active = fight["activeSummons"]
    room = fight["room"]
    for identity, entity in list(active.items()):
        if now>=entity["until"]:
            del active[identity]
            continue
        if hypot(fight["x"]-entity["x"],fight["y"]-entity["y"])>210:
            move(entity,fight["x"]-entity["x"],fight["y"]-entity["y"],145*STEP/1000,room)
            continue
        target = min((mob for mob in targets(fight)
                      if hypot(fight["x"]-mob["x"],fight["y"]-mob["y"])<=220
                      and clear_path(room,entity["x"],entity["y"],mob["x"],mob["y"])),
                     key=lambda mob:hypot(entity["x"]-mob["x"],entity["y"]-mob["y"]),default=None)
        if not target:
            move(entity,fight["x"]-entity["x"],fight["y"]-entity["y"],(105 if hypot(fight["x"]-entity["x"],fight["y"]-entity["y"])>38 else 0)*STEP/1000,room)
            continue
        ranged = entity["role"] in ("Mago","Curandeiro","Arqueiro")
        x,y = target["x"]-entity["x"],target["y"]-entity["y"]
        if hypot(x,y)>(145 if ranged else 43):
            move(entity,x,y,(165 if entity["role"]=="Assassino" else 125)*STEP/1000,room)
            continue
        if now<entity["next"]:
            continue
        entity["next"] = now+900
        entity["attack"] = now
        entity["strikes"] += 1
        bonus = 1.14 if any(other["commander"] for other in active.values() if other is not entity) else 1
        damage = max(1,round(fight["stats"]["power"]*(entity["power"]+entity["grade"]*.05)*bonus))
        if entity["role"]=="Assassino" and target["vida"]<target["max"]*.4:
            damage = round(damage*1.66)
        strike(fight,target,damage)
        if entity["role"]=="Tanque" and entity["strikes"]%4==0:
            fight["guard"] = max(fight["guard"],now+(1700 if entity["tech"]=="guarda" else 1150))
        if entity["role"]=="Curandeiro" and entity["strikes"]%3==0:
            fight["vida"] = min(fight["vidaMax"],fight["vida"]+round(fight["vidaMax"]*.16))
        if entity["tech"] in ("cristal","tormenta") and entity["strikes"]%3==0:
            for nearby in targets(fight):
                if hypot(target["x"]-nearby["x"],target["y"]-nearby["y"])<=56 and clear_path(room,target["x"],target["y"],nearby["x"],nearby["y"]):
                    strike(fight,nearby,max(1,damage//2))
                    if entity["tech"]=="cristal":
                        nearby["frozen"] = now+(450 if nearby["chefe"] else 1200)


def summon_command(fight, action, target, now):
    available, active = fight["army"], fight["activeSummons"]
    if target is not None and (not isinstance(target,str) or target not in available):
        return
    if action=="dismiss":
        entity = target if target else next(iter(active),None)
        if entity in active:
            del active[entity]
        return
    if fight["type"] in ("individual","testemunha","treino","prova") or len(active)>=fight["summonLimit"]:
        return
    def ready(identity):
        return identity not in active and fight["mana"]>=available[identity]["cost"] and now>=fight["next"].get("summon:"+identity,0)
    preferred = fight["preferredSummon"]
    identity = target if target is not None else (preferred if preferred in available and ready(preferred) else next((key for key in available if ready(key)),None))
    if identity is None or not ready(identity):
        return
    profile = available[identity]
    fight["mana"] -= profile["cost"]
    fight["next"]["summon:"+identity] = now+36000
    active[identity] = {**profile,"x":fight["x"],"y":fight["y"],"until":now+12000+2000*profile["grade"],
                        "next":now+400,"attack":0,"strikes":0}


def tick_training(fight, now):
    drill = fight.get("training")
    if not drill:
        return
    hazard = drill.get("hazard")
    if hazard and now>=hazard["impact"]:
        protected = fight["guard"]>now or fight["evade"]>now
        dodged = hypot(fight["x"]-hazard["x"],fight["y"]-hazard["y"])>46
        if protected or dodged:
            drill["reactions"] += 1
        del drill["hazard"]
    if now>=drill["next"]:
        drill["hazard"] = {"x":fight["x"],"y":fight["y"],"impact":now+1120,"active":True}
        drill["next"] = now+5000



def tick(fight, t):
    tick_actor(fight,t)
    cave_hazard(fight,fight,t)
    if fight["type"]=="treino":
        tick_training(fight,t)
    else:
        tick_enemies(fight,[fight],t)
        tick_summon(fight,t)
        if fight.get("companions") and fight["vida"]>0:
            tick_companions(fight,t)
    if fight["vida"] <= 0:
        fight["state"] = "derrota"
    else:
        tick_projectiles(fight,t)
    if fight["state"]=="active" and fight["type"]=="prova":
        trial_tick(fight,t)


def ability(fight, name, now, random, allies=()):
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
    if name=="tecnica" and classe not in ("guardiao","clerigo") and (not nearest or distance(nearest)>profile["radius"]):
        return
    life_before = fight["vida"]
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
    elif name in ("barreira","egide"):
        duration = 2800 if name=="egide" else 7000 if classe=="guardiao" else 5000
        fight["evade"] = max(fight["evade"],now+duration)
    elif name == "furia":
        fight["fury"] = now+8000
    elif name=="tecnica":
        if classe=="guardiao":
            fight["evade"] = now+5000
        elif classe=="clerigo":
            fight["vida"] = min(fight["vidaMax"],fight["vida"]+round(fight["vidaMax"]*.30))
        elif classe=="assassino":
            mobs.sort(key=lambda mob:mob["vida"]/mob["max"])
            mobs = [mob for mob in mobs if distance(mob)<=profile["radius"]][:1]
        elif classe=="arqueiro":
            mobs = sorted(mobs,key=distance)[:3]
    elif name == "suprema":
        multiplier = SUPREMES[classe]*(1.12 if profile.get("ascended") else 1)
        if classe in ("clerigo","guardiao"):
            fight["vida"] = fight["vidaMax"]
        if classe == "guardiao":
            fight["evade"] = now+10000
    healed = 0
    if classe == "clerigo" and name in ("cura","suprema"):
        for ally in allies:
            if (0 < ally["vida"] < ally["vidaMax"] and distance(ally) <= 135
                    and clear_path(fight["room"],fight["x"],fight["y"],ally["x"],ally["y"])):
                amount = min(ally["vidaMax"]-ally["vida"],round(ally["vidaMax"]*(.32 if name=="cura" else .55)))
                ally["vida"] += amount
                healed += amount
        fight["contribution"] = fight.get("contribution",0)+healed
    hits = []
    ranged = classe=="arqueiro" and name in ("tecnica","suprema")
    if multiplier:
        for mob in mobs:
            if hypot(mob["x"]-origin["x"],mob["y"]-origin["y"])>profile["radius"]:
                continue
            critical = random.randrange(100)<12
            power = stats["power"] * multiplier * (1+.15*stats["skill"]+.04*profile.get("grade",0))
            if name=="tecnica" and classe=="assassino" and mob["vida"]<mob["max"]*.4:
                power *= 1.55
            power *= (1.5 if fight.get("fury",0)>now else 1)*(1.5 if critical else 1)
            if classe == "mago":
                power *= 1.35*stats.get("arcane",1)
            damage = round(power)
            if ranged:
                launch_projectile(fight,mob,damage,critical,now,"arco",name)
                continue
            strike(fight,mob,damage)
            hits.append({"id":mob["id"],"x":mob["x"],"y":mob["y"],"damage":damage,"critical":critical})
            if name in ("gelo","pulso") or name=="tecnica" and classe not in ("arqueiro","assassino"):
                mob["frozen"] = now+(450 if mob["chefe"] else 1250)
    if fight["type"]!="treino" and (hits or healed or fight["vida"]>life_before
            or name in ("barreira","furia") and nearest and distance(nearest)<130):
        practice(fight,name)
    fight["event"] = {"seq":fight["seq"],"action":name,"hits":hits,
                      "x":origin["x"],"y":origin["y"],"damage":sum(hit["damage"] for hit in hits)}


def command(fight, action, target, now, random, allies=()):
    if action in ("summon","dismiss") and "army" in fight:
        summon_command(fight,action,target,now)
        return
    if isinstance(action,str) and action in fight.get("abilities",{}):
        if now >= fight["next"].get(action,0):
            ability(fight,action,now,random,allies)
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
        projectile = stats.get("projectile") if action=="attack" else None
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
            if projectile:
                launch_projectile(fight,mob,dealt,critical,now,projectile)
                dealt = 0
            else:
                strike(fight,mob,dealt)
                if action=="attack":
                    practice_weapon(fight)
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
    elif action=="returnStone" and fight["type"] in RETURN_TYPES and fight.get("returnStones",0)>0:
        fight["returnStones"] -= 1
        fight["returnStonesUsed"] += 1
        fight["state"] = "retirada"
        fight["motion"] = [0,0,False]
        fight["activeSummons"] = {}
    elif action == "dismiss":
        fight["entity"] = None


def intention(actor, data, now):
    x, y, sprint = data.get("x",0), data.get("y",0), data.get("sprint",False)
    require(type(x) is int and type(y) is int and abs(x)<=1 and abs(y)<=1 and type(sprint) is bool,
            "Direção inválida.")
    actor["motion"], actor["until"] = [x,y,sprint], now+LEASE
    if x or y:
        actor["dir"] = [x,y]


def voyage_points(fight):
    voyage = fight.get("voyage")
    if not voyage:
        return []
    stage = voyage["stage"]
    cave = MARITIME[voyage["island"]]
    if stage=="shore":
        points = [{"action":"sail","x":600,"y":722,"label":"Concluir expedição no ancoradouro"}]
        if not voyage.get("explored"):
            points.append({"action":"cave","x":cave["entrance"][0],"y":cave["entrance"][1],"label":"Entrar na caverna"})
        return points
    if stage=="cave-cleared":
        relic = cave["relic"]
        return [{"action":"relic","x":relic["x"],"y":relic["y"],"label":relic["name"]},
                {"action":"shore","x":600,"y":709,"label":"Voltar à superfície"}]
    return []


def voyage_action(fight, actor, action, all_actors, present):
    if action not in ("cave","shore","sail","relic") or not fight.get("voyage"):
        return False
    gate = next((point for point in voyage_points(fight) if point["action"]==action),None)
    if not gate or hypot(actor["x"]-gate["x"],actor["y"]-gate["y"])>57:
        return True
    if action=="relic":
        actor["relicFound"] = True
        return True
    if any(hypot(other["x"]-gate["x"],other["y"]-gate["y"])>115 for other in present):
        return True
    voyage = fight["voyage"]
    island = voyage["island"]
    cave = MARITIME[island]
    if action=="sail":
        fight["state"] = "vitória"
        return True
    if action=="cave":
        voyage["stage"] = "cave"
        voyage["surfaceEnemies"] = fight["enemies"]
        fight["room"] = {"arte":cave["arte"],"nome":cave["nome"],"salas":cave["salas"],
                         "obstaculos":cave["obstaculos"],"entrada":{"x":600,"y":709}}
        fight["phase"] += 1
        cave_wave(fight)
        x,y = 600,709
    else:
        voyage.update(stage="shore",explored=True)
        fight["enemies"] = voyage.pop("surfaceEnemies")
        fight["room"] = ROUTES["ilhas"][island]
        x,y = cave["entrance"]
    for player in all_actors:
        player.update(x=x,y=y,motion=[0,0,False],activeSummons={})
    for companion in fight.get("companions",[]):
        companion.update(x=x,y=y)
    return True


def cave_wave(fight):
    cave = MARITIME[fight["voyage"]["island"]]
    rank = fight["rank"]
    final = fight["phase"]==3
    name = ("Arauto das Três Vozes" if fight["voyage"]["island"]=="nharok" else "Sentinela do Selo Enterrado") if final else "Guardião da Passagem"
    boss = enemy(fight["phase"]*10,name,604,334 if final else 432,(175+rank*46) if final else 70+rank*21,True)
    # Island cave geometry is shared with the original 2.5D scene.
    boss["tema"] = cave["theme"]
    escorts = [enemy(fight["phase"]*10+n,"Vigia da Caverna",x,358,40+rank*12)
               for n,x in enumerate((554,662),1)]
    for mob in escorts:
        mob["tema"] = cave["theme"]
    fight["enemies"] = [boss,*escorts]


def voyage_progress(fight):
    voyage = fight.get("voyage")
    if not voyage:
        return False
    stage = voyage["stage"]
    if stage=="boss":
        voyage["stage"] = "shore"
    elif stage=="cave":
        if fight["phase"]==2:
            fight["phase"] = 3
            cave_wave(fight)
        else:
            voyage["stage"] = "cave-cleared"
    return True


def cave_hazard(fight, actor, now):
    if (fight.get("voyage",{}).get("stage")!="cave" or actor["evade"]>now
            or actor.get("hazardAt",0)>now or (now//1000)%6!=0):
        return
    if hypot(actor["x"]-605,actor["y"]-485)<42:
        actor["vida"] -= max(3,12+fight["rank"]*3-actor["stats"]["defense"])
        actor["hazardAt"] = now+1000


def expedition_event(fight, actors, scale=1):
    if fight["type"]!="expedicao" or not fight.get("route") or fight.get("expeditionEvent"):
        return
    _,_,x,y,_,_ = gathering.sites(fight)[0]
    if not any(hypot(actor["x"]-x,actor["y"]-y)<=80 for actor in actors):
        return
    if not fight.get("expeditionAmbush"):
        fight["expeditionEvent"] = "supplies"
        return
    if not floor(fight["room"],x+17,y+24):
        x,y = x-17,y-24
    rank = fight["rank"]
    pursuer = enemy(91,"Batedor da Emboscada",x,y,round((42+rank*20)*(1+.4*(scale-1))))
    pursuer["tema"] = fight["room"]["tema"]
    fight["enemies"].append(pursuer)
    fight["expeditionEvent"] = "ambush"



def next_phase(fight):
    if fight["type"]=="prova":
        return fight["trial"]["route"]=="classe" and fight["phase"]<2
    maximum = {"dupla":2,"ruptura":2,"testemunha":3,"individual":3}.get(fight["type"],1)
    return fight["phase"]<maximum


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
            intention(fight,data,now)
            fight["seq"] = seq
            expedition_event(fight,[fight])
            gathering.advance(fight,fight,now,clear_path)
            if (not gathering.intention(fight,fight,data,now,clear_path)
                    and not voyage_action(fight,fight,data.get("command"),[fight],[fight])):
                command(fight,data.get("command"),data.get("target"),now,random)
            if fight["state"]!="active":
                return True
            seal = fight.get("seal")
            if seal:
                if hypot(fight["x"]-seal["x"],fight["y"]-seal["y"]) <= 42:
                    fight["seal"] = None
                    wave(fight)
            elif not targets(fight):
                if voyage_progress(fight) or fight["type"]=="expedicao":
                    return True
                if fight["type"]=="prova" and fight["trial"]["remaining"]>0:
                    return True
                if next_phase(fight):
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
            "returnStones":fight.get("returnStones",0) if fight["type"] in RETURN_TYPES else 0,
            "expeditionEvent":fight.get("expeditionEvent"),
            "passages": [point for point in voyage_points(fight) if point["action"]!="relic" or not fight.get("relicFound")]+gathering.passages(fight,now),
            "hazard": {"x":605,"y":485,"active":(now//1000)%6==0} if fight.get("voyage",{}).get("stage")=="cave"
                      else fight.get("training",{}).get("hazard"),
            "reactions":fight.get("training",{}).get("reactions"),
            "room": fight.get("room"), "loot": fight.get("loot"), "pocoes": fight.get("pocoes",0), "contacts": fight.get("contacts"), "damage": fight.get("damage"),
            "party":fight.get("companions",[]), "abilities":fight.get("abilities"),"army":fight.get("army"),"containment":fight.get("containment"),"trial":fight.get("trial"),
            "summons":list(fight.get("activeSummons",{}).values()),"summonLimit":fight.get("summonLimit"),
            "summonCooldowns":{identity:max(0,fight["next"].get("summon:"+identity,0)-now) for identity in fight.get("army",{})},
            "cooldowns": {action:max(0,fight["next"].get(action,0)-now)
                          for action in (*COMMANDS,*fight.get("abilities",{}))},
            "projectiles":projectile_view(fight),"impacts":fight.get("impacts",[]),
            "enemies": [{k:v for k,v in m.items() if k != "next"} for m in targets(fight)]}
