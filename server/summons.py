"""Persist the official roster and expose encounter-local summon profiles."""
import json
from pathlib import Path

if __package__:
    from .registry import require
else:
    from registry import require

CATALOG = json.loads((Path(__file__).resolve().parents[1]/"src"/"entidades-catalogo.json").read_text())
ACTIONS = ("extractEntity","nameEntity","evolveEntity","preferEntity")
GUARDIANS = ("ossario","raiz","rikk","gorum","brasa","asterio","neral","varn","brasa","abissal")


def roster(register):
    saved = register.get("entidades")
    if saved is not None:
        return saved
    verified = register.get("vestigio",0)
    return {"varkel":{"name":"","grade":verified}} if verified else {}


def mark_echo(register, fight):
    if not register.get("despertar"):
        return
    identity = ("varkel" if fight["type"]=="vermelha" else
                "neral" if fight["type"]=="secreta" else GUARDIANS[min(fight["rank"],len(GUARDIANS)-1)])
    if fight.get("voyage",{}).get("explored"):
        identity = "raiz" if fight["route"]=="nharok" else "brasa"
    boss = next((m for m in fight["enemies"] if m["chefe"]),None)
    if identity not in roster(register) and boss:
        echoes = register.setdefault("ecosEntidades",{})
        echoes[identity] = {"encounter":fight["id"],"life":boss["max"],"rank":fight["rank"]}
    if len(register.get("ecosEntidades",{}))>len(CATALOG):
        raise ValueError("Arquivo de ecos inválido.")


def manage(register, data, random, profile):
    identity = data.get("entity")
    require(isinstance(identity,str) and identity in CATALOG,"Essência desconhecida.")
    command = data["command"]
    owned = register.setdefault("entidades",roster(register))
    if command=="extractEntity":
        echoes = register.setdefault("ecosEntidades",{})
        echo = echoes.get(identity)
        require(register.get("despertar") and identity not in owned and echo
                and data.get("encounter")==echo["encounter"],"Esse eco já foi usado ou não está disponível.")
        del echoes[identity]
        rare = bool(CATALOG[identity].get("raro"))
        ratio = (profile["power"]*4+profile["defense"]*5+profile["mana"]*.4)/(echo["life"]*.48+85+echo["rank"]*15)
        chance = min(.45 if rare else .85, (.10 if rare else .18)+.27*ratio)
        won = random.random()<chance
        if won:
            owned[identity] = {"name":"","grade":0}
        register["ultimaExtracao"] = {"entity":identity,"success":won}
        return
    require(identity in owned,"Essa entidade ainda não responde ao seu registro.")
    entry = owned[identity]
    if command=="nameEntity":
        name = data.get("name")
        require(isinstance(name,str) and (not name.strip() or len(name.strip())<=24 and name.strip().isprintable()),
                "Use até 24 caracteres no nome.")
        entry["name"] = name.strip()
    if command=="preferEntity":
        register["entidadePreferida"] = identity
    if command=="evolveEntity":
        grade = entry["grade"]
        cost = 4+grade*3
        require(grade<3 and register.get("creditosSistema",0)>=cost,"Grau máximo atingido ou Créditos do Sistema insuficientes.")
        register["creditosSistema"] -= cost
        entry["grade"] += 1


def profiles(register):
    return {identity:{"id":identity,"nome":entry["name"] or spec["nome"],"grade":entry["grade"],
                      "cost":spec["mana"],"role":spec["funcao"],"power":spec["dano"],
                      "tech":spec.get("técnica"),"commander":bool(spec.get("comando") and entry["grade"]==3)}
            for identity,entry in roster(register).items() if (spec:=CATALOG.get(identity))}
