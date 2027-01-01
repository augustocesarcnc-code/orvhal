"""Continental expedition interactions from authoritative encounter positions."""
from math import hypot

BOSQUE = (
    ("monumento","Marco da Patrulha",268,335,"resina",8),
    ("ervas","Ervas na margem",903,403,"erva",6),
    ("capela","Capela da Névoa",603,203,"resina",12),
    ("bau","Carga perdida",843,340,"essencia",28),
    ("veio-bosque","Veio de mana",518,468,"mana",9),
)
DURATION = 1250
RANGE = 46
RETURN = {"action":"expeditionReturn","label":"Retornar em segurança a Veyr","x":600,"y":745}


def collected(actor):
    return actor.get("gathered",[])


def sites(fight):
    route = fight.get("route")
    if route=="bosque":
        return BOSQUE
    points = fight["room"]["pontos"]
    return (
        (route+"-marco",*points[1],"resina",12),
        (route+"-recurso",*points[2],"mana" if route=="vhar" else "erva",11),
        (route+"-guarda",*points[3],"resina",17),
        (route+"-bau","Baú da patrulha",760,410,"essencia",35),
    )


def available(fight, actor, site):
    identity = site[0]
    if identity in collected(actor) or identity in actor.get("spentSites",[]):
        return False
    guarded = identity=="capela" or identity.endswith("-guarda")
    return not guarded or all(mob["vida"]<=0 for mob in fight["enemies"] if mob["chefe"])


def reward(fight, site):
    identity, name, _, _, resource, crystals = site
    unique = identity=="veio-bosque"
    mine = unique or (fight.get("route")=="vhar" and identity.endswith("-recurso"))
    material = resource if resource in ("mana","essencia") else ("mana" if fight["rank"]>=2 else "fragmento")
    materials = {material:2 if mine else 1}
    if resource in ("erva","resina"):
        materials[resource] = 1
    return {"id":identity,"name":name,"materials":materials,"crystals":crystals+(6 if identity=="monumento" and fight.get("expeditionEvent")=="supplies" else 0),
            "chest":resource=="essencia","unique":unique,"mine":mine}


def passages(fight, now):
    if fight["type"]!="expedicao" or not fight.get("route"):
        return []
    channel = fight.get("gathering")
    points = [RETURN]
    for site in sites(fight):
        if not available(fight,fight,site):
            continue
        identity,name,x,y,material,_ = site
        label = ("Minerar · " if material=="mana" else
                 "Abrir · " if material=="essencia" else "Investigar · ")+name
        if channel and channel["id"]==identity:
            label = f"{name} · {max(0,channel['finish']-now)/1000:.1f}s"
        points.append({"action":"gather","target":identity,"label":label,"x":x,"y":y})
    return points


def intention(fight, actor, data, now, clear_path):
    if fight["type"]!="expedicao" or not fight.get("route"):
        return False
    command = data.get("command")
    if command=="expeditionReturn":
        if in_range(fight,actor,("return","",RETURN["x"],RETURN["y"]),clear_path):
            actor.pop("gathering",None)
            complete = sum(site!="veio-bosque" for site in collected(actor))>=3
            if complete:
                actor["expeditionReport"] = True
            boss_dead = all(mob["vida"]<=0 for mob in fight["enemies"] if mob["chefe"])
            actor["state"] = "vitória" if complete or boss_dead else "retirada"
        return True
    if command=="gather" and not actor.get("gathering"):
        site = next((p for p in sites(fight) if p[0]==data.get("target")),None)
        if site and available(fight,actor,site) and in_range(fight,actor,site,clear_path) and not any(actor["motion"][:2]):
            actor["gathering"] = {"id":site[0],"finish":now+DURATION,"life":actor["vida"]}
        return True
    return command=="gather"


def in_range(fight, actor, site, clear_path):
    _,_,x,y,*_ = site
    return (hypot(actor["x"]-x,actor["y"]-y)<=RANGE
            and clear_path(fight.get("room"),actor["x"],actor["y"],x,y))


def advance(fight, actor, now, clear_path):
    channel = actor.get("gathering")
    if not channel:
        return
    site = next(p for p in sites(fight) if p[0]==channel["id"])
    if (actor["state"]!="active" or any(actor["motion"][:2]) or actor["vida"]<channel["life"]
            or not available(fight,actor,site) or not in_range(fight,actor,site,clear_path)):
        del actor["gathering"]
    elif now>=channel["finish"]:
        del actor["gathering"]
        actor.setdefault("gathered",[]).append(site[0])
        actor["gatherReward"] = reward(fight,site)
        actor["event"] = {"seq":actor["seq"],"action":"gathered","name":site[1]}
