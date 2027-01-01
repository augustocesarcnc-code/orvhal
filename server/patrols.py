"""Server-authoritative Association patrols, field intelligence and credentials."""
import json
from pathlib import Path
from random import SystemRandom
from time import time
from uuid import uuid4

if __package__:
    from .journey import progress_field
    from .registry import association_reputation, grant_experience, require
else:
    from journey import progress_field
    from registry import association_reputation, grant_experience, require

ASSETS = Path(__file__).resolve().parents[1]/"src"
DATA = json.loads((ASSETS/"patrulhas-veyr.json").read_text())
NPCS = json.loads((ASSETS/"companheiros-veyr.json").read_text())
REGIONS = json.loads(Path(__file__).with_name("routes.json").read_text())["expedicoes"]
ACTIONS = ("dispatchPatrol","claimPatrol","archiveDiscovery","issueCredential")


def evidence(register):
    return {
        "portal": bool(register.get("descobertaBosque")),
        "assinatura": any(p.get("descoberta") for p in register.get("relatoriosPatrulha",[])),
        "cripta": register["vitorias"][0]>0,
        "ruptura": bool(register.get("rupturasContidas")),
        "campo": bool(register.get("patrulhasConcluidas")),
    }


def credentials(register):
    rep = association_reputation(register)
    rank = register["rank"]
    return {
        "solo": any(register["vitorias"]),
        "exploracao": rep>=5,
        "lideranca": rank>=1 and rep>=20,
        "inteligencia": bool(register.get("descobertas")),
        "especial": rank>=5 and rep>=100,
        "restrita": rank>=2 and rep>=50,
    }


def manage(register, data, now=None, rng=None):
    require(register and register.get("migration")==1,"Ative o registro oficial em Auren.")
    now = int(time()) if now is None else now
    rng = rng or SystemRandom()
    command = data["command"]
    if command=="dispatchPatrol":
        dispatch(register,data,now,rng)
    elif command=="claimPatrol":
        claim(register,data,now)
    elif command=="archiveDiscovery":
        identity = data.get("discovery")
        all_seen = register.setdefault("descobertas",[])
        require(isinstance(identity,str) and evidence(register).get(identity) and identity not in all_seen,
                "A descoberta já foi arquivada ou não foi verificada.")
        all_seen.append(identity)
        register["merito"] = min(99999,register.get("merito",0)+5)
    else:
        identity = data.get("credential")
        granted = register.setdefault("credenciais",[])
        require(isinstance(identity,str) and credentials(register).get(identity) and identity not in granted,
                "A credencial já foi emitida ou os requisitos estão pendentes.")
        granted.append(identity)


def dispatch(register, data, now, rng):
    region, task, team = data.get("region"),data.get("task"),data.get("team")
    require(type(region) is int and 0<=region<len(DATA["routes"]) and
            type(task) is int and 0<=task<len(DATA["tasks"]),"Operação desconhecida.")
    require(isinstance(team,list) and 1<=len(team)<=4 and
            all(isinstance(name,str) and name in tuple(NPCS)[:4] for name in team)
            and len(team)==len(set(team)),"Escolha até quatro companheiros da Associação.")
    require(not register.get("patrulhaAtiva"),"Arquive o relatório da operação anterior.")
    location, _, minutes, money, xp = DATA["routes"][region]
    name, role, risk, permit = DATA["tasks"][task]
    rank = REGIONS[location]["rank"]
    require(register["rank"]>=max(rank,risk) and (not permit or permit in register.get("credenciais",[])),
            "O rank ou a credencial ainda não permite a operação.")
    roles = {NPCS[n]["role"] for n in team}
    equipped = [item for item in register.get("itens",[])
                if item["id"]==register.get("equipado") or item["id"] in register.get("armadura",{}).values()]
    power = 36+min(45,register["nivel"]+register["rank"]*6)+5*len(roles)+12*(role in roles)
    power += min(18,sum((i["tier"]+1)*2+i["up"] for i in equipped))
    chance = max(15,min(95,power-rank*11-risk*8))
    roll = rng.randrange(100)
    result = "Concluída" if roll<chance else "Parcial" if roll<chance+15 else "Retirada"
    register["patrulhaAtiva"] = {"id":str(uuid4()),"nome":name,"local":REGIONS[location]["nome"],"equipe":team,
                                "fim":now+minutes*60,"resultado":result,"money":money,"xp":xp,"task":task}


def claim(register, data, now):
    patrol = register.get("patrulhaAtiva")
    require(patrol and patrol["id"]==data.get("patrol") and now>=patrol["fim"],
            "O relatório ainda não está pronto ou já foi arquivado.")
    del register["patrulhaAtiva"]
    result = patrol["resultado"]
    factor = 1 if result=="Concluída" else .5 if result=="Parcial" else 0
    reward,mileage = int(patrol["money"]*factor),int(patrol["xp"]*factor)
    register["cristais"] = min(999999,register["cristais"]+reward)
    grant_experience(register,mileage)
    if factor:
        progress_field(register,now,exp=1)
        register["patrulhasConcluidas"] = register.get("patrulhasConcluidas",0)+1
        register["merito"] = min(99999,register.get("merito",0)+(5 if factor==1 else 3))
        stash = register.setdefault("materiais",{})
        payload = {"mana":3,"essencia":2} if patrol["task"]==10 else {"fragmento":4} if patrol["task"]==2 else {"fragmento":1}
        for material,amount in payload.items():
            stash[material] = min(99999,stash.get(material,0)+max(1,int(amount*factor)))
    reports = register.setdefault("relatoriosPatrulha",[])
    reports.insert(0,{**{key:patrol[key] for key in ("nome","local","equipe","resultado")},
                      "cristaisMana":reward,"xp":mileage,
                      "descoberta":result=="Concluída" and patrol["task"] in (3,8,9)})
    del reports[12:]
