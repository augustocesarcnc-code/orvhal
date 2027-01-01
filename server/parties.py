"""Authenticated parties and shared encounters using the existing world simulation."""
import json
from math import hypot
from random import SystemRandom
from uuid import uuid4

if __package__:
    from . import gathering, world
    from .registry import require
else:
    import gathering
    import world
    from registry import require

SCHEMA = """
CREATE TABLE IF NOT EXISTS parties (
  id TEXT PRIMARY KEY,
  leader TEXT NOT NULL,
  invite TEXT UNIQUE,
  invite_until INTEGER NOT NULL DEFAULT 0,
  active_until INTEGER NOT NULL DEFAULT 0,
  arena TEXT
);
CREATE TABLE IF NOT EXISTS party_members (
  account INTEGER PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
  slot INTEGER NOT NULL,
  party TEXT NOT NULL REFERENCES parties ON DELETE CASCADE,
  seat TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  class TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS party_members_by_party ON party_members(party);
"""

ACTIONS = ("partyStatus","partyCreate","partyInvite","partyJoin","partyLead","partyLeave","partyStart")
LIMIT = 5
INVITE_DURATION = 600_000
RECONNECT_WINDOW = 25_000
SHARED = ("id","rank","type","phase","time","deadline","room","enemies","seal","route","crisis","voyage","expeditionAmbush","expeditionEvent")


def membership(conn, account, slot):
    return conn.execute("""SELECT p.*, m.seat FROM party_members m JOIN parties p ON p.id=m.party
                           WHERE m.account=? AND m.slot=?""",(account,slot)).fetchone()


def active(conn, account, slot, now):
    group = membership(conn,account,slot)
    return bool(group and group["active_until"] > now)


def members(conn, party):
    return conn.execute("SELECT * FROM party_members WHERE party=? ORDER BY rowid",(party,)).fetchall()


def view(conn, group, now):
    if not group:
        return None
    return {"id":group["id"],"you":group["seat"],"leader":group["leader"],
            "active":group["active_until"]>now,
            "members":[{"id":p["seat"],"name":p["name"],"class":p["class"]} for p in members(conn,group["id"])]}


def save_arena(conn, group, arena):
    until = arena["deadline"] if arena["state"]=="active" else 0
    conn.execute("UPDATE parties SET arena=?, active_until=? WHERE id=?",
                 (json.dumps(arena,ensure_ascii=False,separators=(",",":")),until,group["id"]))


def player_view(arena, seat, now):
    actor = arena["players"].get(seat)
    if not actor:
        return None
    fight = {**arena,**actor}
    if fight["state"]=="active" and arena["state"]!="active":
        fight["state"] = arena["state"]
    if fight["state"]=="active" and now>=arena["deadline"]:
        fight["state"] = "expirada"
    result = world.describe(fight,now)
    result["raid"] = bool(arena.get("raid"))
    result["party"] = [{"id":key,"name":p["name"],"class":p["class"],"looks":p["looks"],
                        "x":p["x"],"y":p["y"],"life":max(0,p["vida"]),"maxLife":p["vidaMax"],
                        "direction":p["dir"],"event":p["event"],"state":p["state"],"team":p.get("team"),
                        "projectiles":world.projectile_view(p),"impacts":p.get("impacts",[]),
                        "summons":list(p.get("activeSummons",{}).values()) if p["state"]=="active" and now-p["seen"]<=RECONNECT_WINDOW else [],
                        "online":now-p["seen"]<=RECONNECT_WINDOW}
                       for key,p in arena["players"].items() if key!=seat]
    return result


def launch(rows, data, now, load_character):
    require(data.get("type","comum") in ("comum","dupla","vermelha","secreta","oculta","ruptura","expedicao","maritima","guilda"),
            "Esta rota é individual.")
    require(len(rows)>=2,"Reúna pelo menos dois caçadores ou escolha a entrada individual.")
    require(not data.get("companions") and data.get("formation")!="raid",
            "A raid de destacamentos NPC usa o embarque da guilda.")
    arena = None
    players = {}
    for n,row in enumerate(rows):
        character, register = load_character(row["account"],row["slot"])
        require(register and register.get("migration")==1,"Todos precisam de um registro oficial.")
        fighter = world.start(register,data,now,bool(character.get("guilda") or character.get("guildaFundada")))
        if arena is None:
            arena = {key:value for key,value in fighter.items() if key in SHARED}
        player = {key:value for key,value in fighter.items() if key not in SHARED}
        player.update(name=row["name"],seen=now,received=0,
                      looks={key:character.get(key,0) for key in ("cab","cor","pele")})
        equipped = {equip.get("slot","arma"):equip.get("modelo") for equip in register.get("itens",[])
                    if equip["id"]==register.get("equipado") or equip["id"] in register.get("armadura",{}).values()}
        player["looks"]["gear"] = equipped
        world.move(player,(-1 if n%2 else 1),0,14*((n+1)//2),arena.get("room"))
        players[row["seat"]] = player
    arena.update(players=players,state="active",scale=len(rows))
    scale_wave(arena)
    return arena


def scale_wave(arena):
    for mob in arena["enemies"]:
        hp = round(mob["max"]*(1+.4*(arena["scale"]-1)))
        mob.update(vida=hp,max=hp)


def active_actors(arena, now):
    return [actor for actor in arena["players"].values()
            if actor["state"]=="active" and now-actor["seen"]<=RECONNECT_WINDOW]


def tick(arena, now):
    actors = active_actors(arena,now)
    for actor in actors:
        step_actor(arena,actor,now)
        world.cave_hazard(arena,actor,now)
    world.tick_enemies(arena,actors,now)
    for actor in actors:
        if actor["vida"]<=0:
            actor.update(state="derrota",entity=None,activeSummons={})
        else:
            step_actor(arena,actor,now,summon=True)


def step_actor(arena, actor, now, summon=False):
    simulation = {**arena,**actor}
    if summon:
        world.tick_projectiles(simulation,now)
        world.tick_summon(simulation,now)
    else:
        world.tick_actor(simulation,now)
    update_actor(actor,simulation)


def update_actor(actor, simulation):
    actor.update({key:value for key,value in simulation.items()
                  if key not in SHARED and key not in ("players","scale","raid")})


def advance(arena, seat, data, now):
    actor = arena["players"][seat]
    seq = data.get("seq")
    require(type(seq) is int and 1<=seq<=2**31-1,"Sequência inválida.")
    if arena["state"]!="active" or actor["state"]!="active" or seq<=actor["seq"]:
        return 200,False
    require(seq==actor["seq"]+1,"A intenção anterior ainda não foi reconhecida.")
    if now<actor["received"]+45:
        return 429,False
    if now>=arena["deadline"]:
        arena["state"] = "expirada"
        return 200,True
    leave = data.get("command")=="leave" and arena["type"]!="vermelha"
    if not leave:
        # Validate before changing the common arena or renewing presence.
        world.intention({},data,now)
    actor.update(seen=now,received=now)
    start = max(arena["time"],now-world.LEASE)
    arena["time"] = start
    for t in range(start+world.STEP,now+1,world.STEP):
        tick(arena,t)
        arena["time"] = t
    actor["seq"] = seq
    if leave:
        actor.update(state="retirada",entity=None,activeSummons={})
    elif actor["state"]=="active":
        world.intention(actor,data,now)
        simulation = {**arena,**actor}
        allies = [p for p in active_actors(arena,now) if p is not actor]
        phase = arena["phase"]
        world.expedition_event(arena,[actor],arena["scale"])
        gathering.advance(arena,actor,now,world.clear_path)
        handled = gathering.intention(arena,actor,data,now,world.clear_path)
        if handled and actor["state"]!="active":
            actor.update(entity=None,activeSummons={})
        if not handled and world.voyage_action(arena,actor,data.get("command"),arena["players"].values(),allies+[actor]):
            if arena["phase"]!=phase:
                scale_wave(arena)
        elif not handled:
            world.command(simulation,data.get("command"),data.get("target"),now,SystemRandom(),allies)
            update_actor(actor,simulation)
        if arena["state"]!="active":
            return 200,True
        seal = arena.get("seal")
        if seal and hypot(actor["x"]-seal["x"],actor["y"]-seal["y"])<=42:
            arena["seal"] = None
            world.wave(arena)
            scale_wave(arena)
    if not any(p["state"]=="active" for p in arena["players"].values()):
        outcomes = {p["state"] for p in arena["players"].values()}
        arena["state"] = next(state for state in ("vitória","derrota","retirada") if state in outcomes)
    elif not arena.get("seal") and not world.targets(arena):
        phase = arena["phase"]
        if world.voyage_progress(arena) or arena["type"]=="expedicao":
            if arena["phase"]!=phase:
                scale_wave(arena)
        elif world.next_phase(arena):
            arena["phase"] = 2
            world.wave(arena)
            scale_wave(arena)
        else:
            arena["state"] = "vitória"
    return 200,True


def authorized_character(conn, account, slot, load_character):
    character, register = load_character(account,slot)
    require(character and register and register.get("migration")==1,"Ative a aventura oficial em Auren.")
    return character, register


def lobby(conn, account, slot, data, now, group, load_character, busy):
    action = data["action"]
    if action == "partyStatus":
        return {"party":view(conn,group,now)}
    if action in ("partyCreate","partyJoin"):
        existing = conn.execute("SELECT 1 FROM party_members WHERE account=?",(account,)).fetchone()
        require(not existing and not busy(account,slot),"Encerre a incursão e saia do grupo atual.")
        character, register = authorized_character(conn,account,slot,load_character)
        seat = str(uuid4())
        if action=="partyCreate":
            identity = str(uuid4())
            conn.execute("INSERT INTO parties(id,leader) VALUES (?,?)",(identity,seat))
        else:
            code = data.get("code")
            require(isinstance(code,str) and len(code)==12,"Informe um código de convite válido.")
            destination = conn.execute("SELECT id FROM parties WHERE invite=? AND invite_until>? AND active_until<=?",
                                       (code.casefold(),now,now)).fetchone()
            require(destination,"Convite expirado ou incursão em andamento.")
            identity = destination["id"]
            require(len(members(conn,identity))<LIMIT,"O grupo já tem cinco caçadores.")
        name = str(character.get("nome","Caçador"))[:32]
        conn.execute("INSERT INTO party_members VALUES (?,?,?,?,?,?)",
                     (account,slot,identity,seat,name,register["classe"]))
        return {"party":view(conn,membership(conn,account,slot),now)}
    require(group,"Seu personagem ainda não está em um grupo.")
    identity = group["id"]
    leader = group["seat"]==group["leader"]
    rows = members(conn,identity)
    if action=="partyStart" and group["active_until"]>now:
        require(leader,"Somente o líder abre a incursão.")
        return {"party":view(conn,group,now),"world":player_view(json.loads(group["arena"]),group["seat"],now)}
    require(group["active_until"]<=now,"Encerre a incursão antes de editar o grupo.")
    if action=="partyLeave":
        conn.execute("DELETE FROM party_members WHERE account=?",(account,))
        remaining = [row["seat"] for row in rows if row["account"]!=account]
        if not remaining:
            conn.execute("DELETE FROM parties WHERE id=?",(identity,))
        elif leader:
            conn.execute("UPDATE parties SET leader=?,invite=NULL WHERE id=?",(remaining[0],identity))
        return {"party":None}
    require(leader,"Somente o líder pode fazer essa alteração.")
    if action=="partyInvite":
        code = uuid4().hex[:12]
        conn.execute("UPDATE parties SET invite=?, invite_until=? WHERE id=?",(code,now+INVITE_DURATION,identity))
        return {"party":view(conn,group,now),"invite":code}
    if action=="partyLead":
        target = data.get("member")
        require(any(row["seat"]==target for row in rows),"Esse caçador não integra seu grupo.")
        conn.execute("UPDATE parties SET leader=?,invite=NULL WHERE id=?",(target,identity))
    if action=="partyStart":
        require(not any(busy(row["account"],row["slot"]) for row in rows),"Um integrante ainda está em outra incursão.")
        arena = launch(rows,data,now,load_character)
        save_arena(conn,group,arena)
        return {"party":view(conn,membership(conn,account,slot),now),"world":player_view(arena,group["seat"],now)}
    return {"party":view(conn,membership(conn,account,slot),now)}
