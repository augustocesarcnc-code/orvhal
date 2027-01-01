"""Narrative milestones and quests backed by verified encounter results."""
import json
from pathlib import Path
from time import time
from uuid import uuid4

if __package__:
    from .registry import CLASSES, association_reputation, require
else:
    from registry import CLASSES, association_reputation, require

DAY = 86400
CONTRACTS = {
    row[0]:tuple(row[4:9]) for row in json.loads(
        (Path(__file__).resolve().parents[1]/"src"/"contratos-associacao.json").read_text())
}
ACTIONS = ("hunterLicense","acceptContract","claimContract","claimContainment","authorizeVoyage","purchaseTrialKey","claimFieldQuest")
ISLANDS = json.loads(Path(__file__).with_name("routes.json").read_text())["ilhas"]


TRIALS = {
    "classe": ("Prova de mudança de classe",480,0),
    "vigilia": ("A Vigília",180,45),
    "evolucao": ("Provação do Pulso Duplo",240,48),
    "penalidade": ("Câmara de Compensação",180,32),
}


def trial_profile(register, route, target):
    require(isinstance(route,str) and route in TRIALS and register.get("capitulo",1)>=3,
            "Conclua o Arquivo Impossível para acessar as provações.")
    name, duration, survival = TRIALS[route]
    if route=="classe":
        require(isinstance(target,str) and target in CLASSES and target!=register["classe"] and register["nivel"]>=6,
                "A mudança exige outra classe e nível 6.")
    if route=="vigilia":
        require(register.get("chavesOficiais",{}).get("vigilia",0)>0 and sum(register["vitorias"])>=3,
                "A Vigília exige uma chave e três vitórias oficiais.")
    if route=="evolucao":
        require(register.get("despertar") and not register.get("especializacao") and register.get("creditosSistema",0)>=4,
                "O Pulso Duplo exige Segundo Despertar e quatro Créditos do Sistema.")
    if route=="penalidade":
        require(register.get("compensacao"),"Sua assinatura não está em compensação.")
    return {"route":route,"target":target if route=="classe" else register["classe"],
            "name":name,"duration":duration,"survival":survival}


def begin_trial(register, fight):
    trial = fight["trial"]
    route = trial["route"]
    credits = register.get("creditosSistema",0)
    if route=="vigilia":
        register["chavesOficiais"]["vigilia"] -= 1
    if route=="evolucao":
        credits -= 4
    if route in ("classe","vigilia","evolucao"):
        reserve = min(2,credits)
        register["creditosSistema"] = credits-reserve
        register["compensacao"] = True
        trial["reserve"] = reserve


def finish_trial(register, fight, now):
    if fight["state"]!="vitória":
        return
    trial = fight["trial"]
    route = trial["route"]
    register["compensacao"] = False
    register["creditosSistema"] = min(99999,register.get("creditosSistema",0)+trial.get("reserve",0))
    if route=="classe":
        register["classe"] = trial["target"]
        register["especializacao"] = None
        register["equipado"] = None
        register["armadura"] = {}
        register["pontos"] = register.get("pontos",0)+1
    elif route=="evolucao":
        register["especializacao"] = register["classe"]
    elif route=="vigilia":
        titles = register.setdefault("titulos",[])
        if "Vigia do Intervalo" not in titles:
            titles.append("Vigia do Intervalo")
    register.setdefault("provas",{})[route] = now
    signal(register,"prova:"+route)


FIELD_GOALS = {"mortes":15,"fendas":1,"exp":1}


def field_journal(register, now):
    current = register.get("agendaCampo",{})
    return current if current.get("dia")==now//DAY else {"dia":now//DAY,"pego":{}}


def progress_field(register, now, **counts):
    current = register["agendaCampo"] = field_journal(register,now)
    for key,value in counts.items():
        current[key] = min(FIELD_GOALS[key],current.get(key,0)+value)


def claim_field(register, objective, now):
    current = field_journal(register,now)
    require(isinstance(objective,str) and objective in FIELD_GOALS
            and current.get(objective,0)>=FIELD_GOALS[objective] and not current["pego"].get(objective),
            "Cumpra o objetivo de campo válido ou aguarde a próxima missão.")
    current["pego"][objective] = True
    register["cristais"] = min(999999,register["cristais"]+50)
    register["pontos"] = register.get("pontos",0)+1


def license_for(register):
    register.setdefault("licenca","VEYR-"+uuid4().hex[:8].upper())


def signal(register, event):
    log = register.setdefault("eventosOficiais",[])
    log.insert(0,event)
    del log[24:]


def watch(register, fight, now):
    if (register.get("capitulo",1)>=2 and fight["rank"]>=2 and fight["type"]=="comum"
            and register.get("contencao",{}).get("dia")!=now//DAY):
        boss = next(m for m in fight["enemies"] if m["chefe"])
        fight["containment"] = {"boss":boss["nome"],"until":(now+90)*1000}


def finish(register, fight, now):
    chapter = register.get("capitulo",1)
    variant = fight["type"]
    if variant=="testemunha":
        register["testemunhaLiberta"] = True
        materials = register.setdefault("materiais",{})
        materials["runa"] = min(99999,materials.get("runa",0)+1)
        register["creditosSistema"] = min(99999,register.get("creditosSistema",0)+6)
        signal(register,"testemunha")
    if variant=="ruptura" and fight.get("crisis") is not None:
        register["rupturaConcluida"] = fight["crisis"]
        register["rupturasContidas"] = register.get("rupturasContidas",0)+1
    if variant=="maritima":
        wins = register.setdefault("ilhasConcluidas",{})
        island = fight.get("route")
        if island in ISLANDS:
            wins[island] = wins.get(island,0)+1
    if variant=="expedicao":
        if fight.get("expeditionReport"):
            register["cristais"] = min(999999,register["cristais"]+14)
            route = fight.get("route")
            reports = register.setdefault("relatosExpedicao",{})
            if route not in reports:
                reports[route] = now
                signal(register,"expedicao:"+route)
        if fight.get("route")=="bosque" and all(m["vida"]<=0 for m in fight["enemies"] if m["chefe"]):
            register["descobertaBosque"] = True
    if variant=="comum" and (chapter==2 or chapter==1 and fight["rank"]==0):
        register["capitulo"] = chapter+1
        if chapter==1:
            signal(register,"manifestacao")
        if chapter==2:
            register.setdefault("chavesOficiais",{})["dupla"] = 1
            signal(register,"chave")
    if variant=="dupla" and chapter==3:
        register["capitulo"] = 4
        register.setdefault("chavesOficiais",{})["dupla"] = 0
        signal(register,"epilogo")
    if (containment := fight.get("containment")) and now*1000<=containment["until"]:
        if register.get("contencao",{}).get("dia")!=now//DAY:
            register["contencao"] = {"dia":now//DAY,"encontro":fight["id"],"guardiao":containment["boss"],"recebido":False}
            signal(register,"contencao")
    if fight["vida"]>0 and fight["vida"]<=fight["vidaMax"]*.22:
        titles = register.setdefault("titulos",[])
        title = "Sobrevivente do Limiar"
        if title not in titles:
            titles.append(title)
            register["pontos"] = register.get("pontos",0)+1
            register["creditosSistema"] = register.get("creditosSistema",0)+3
            signal(register,"limiar")


def voyage_loss(register, fight, now):
    island = fight.get("route")
    if island not in ISLANDS or fight["state"] not in ("retirada","derrota"):
        return 0
    if fight["state"]=="retirada" and not fight.get("contribution",0) and fight["vida"]==fight["vidaMax"]:
        return 0
    fraction = .16 if island=="nharok" else .22
    remaining = register["xp"]-max(1,round(register["nivel"]*60*fraction))
    lost = register["xp"]-remaining
    if remaining<0 and register["nivel"]>1 and register.get("pontos",0)>=3:
        register["nivel"] -= 1
        register["pontos"] -= 3
        remaining += register["nivel"]*60
    else:
        lost = min(lost,register["xp"])
    register["xp"] = max(0,remaining)
    register["ultimaPerdaMar"] = {"ilha":island,"xp":lost,"quando":now}
    return lost


def score(register, character, contract):
    if contract=="solo":
        return register.get("abates",0)
    if contract=="grupo":
        return register.get("vitoriasGrupo",0)
    if contract=="guilda":
        guild = character.get("guildaFundada") or {}
        return guild.get("vitorias",0)+register.get("patrulhasConcluidas",0)
    if contract=="especial":
        return register.get("rupturasContidas",0)
    if contract=="mineracao":
        return register.get("nucleosExtraidos",0)
    if contract=="coleta":
        return register.get("amostrasColetadas",0)
    if contract=="ressonancia":
        return register.get("vitoriasCripta",0)
    return None


def contracts(register, character, now):
    result = {}
    for contract,(rank,goal,duration,money,reputation) in CONTRACTS.items():
        current = score(register,character,contract)
        if current is None:
            continue
        accepted = register.get("contratosOficiais",{}).get(contract,{})
        active = accepted.get("ate",0)>now and not accepted.get("recebido",False)
        allowed = (register["rank"]>=rank and not active and accepted.get("diaRecebido")!=now//DAY
                   and (contract!="guilda" or bool(character.get("guildaFundada")))
                   and (contract!="ressonancia" or register.get("capitulo",1)>=3)
                   and (contract!="especial" or association_reputation(register)>=50))
        progress = min(goal,max(0,current-accepted["inicio"])) if active else 0
        result[contract] = {"active":active,"start":allowed,"progress":progress,"goal":goal,
                            "claim":active and progress>=goal,"until":accepted.get("ate",0),
                            "claimed":accepted.get("diaRecebido")==now//DAY}
    return result


def manage(register, character, data, now=None):
    now = int(time()) if now is None else now
    require(register and register.get("migration")==1,"Ative seu registro oficial em Auren.")
    command = data["command"]
    if command=="claimFieldQuest":
        claim_field(register,data.get("objective"),now)
        return
    if command=="hunterLicense":
        license_for(register)
        return
    if command=="purchaseTrialKey":
        require(register.get("capitulo",1)>=3 and register.get("creditosSistema",0)>=5,
                "A Chave de Vigília exige cinco Créditos do Sistema.")
        keys = register.setdefault("chavesOficiais",{})
        require(keys.get("vigilia",0)<99,"O arquivo de chaves está cheio.")
        register["creditosSistema"] -= 5
        keys["vigilia"] = keys.get("vigilia",0)+1
        return
    if command=="authorizeVoyage":
        island = data.get("island")
        require(isinstance(island,str) and island in ISLANDS,"Destino marítimo inválido.")
        config = ISLANDS[island]
        require(register["nivel"]>=config["nivel"] and register["rank"]>=config["rank"]
                and (island!="vortharys" or register.get("ilhasConcluidas",{}).get("nharok",0)>0),
                "A convocação exige nível, rank e os relatórios anteriores da Presidência.")
        register.setdefault("convocacoes",{})[island] = True
        return
    if command=="claimContainment":
        report = register.get("contencao",{})
        require(report and report["encontro"]==data.get("encounter") and not report["recebido"],
                "Este protocolo de contenção não pode ser resgatado.")
        report["recebido"] = True
        register["creditosSistema"] = min(99999,register.get("creditosSistema",0)+2)
        return
    identity = data.get("contract")
    require(isinstance(identity,str) and identity in CONTRACTS,"Contrato inválido.")
    entry = contracts(register,character,now).get(identity,{})
    data_store = register.setdefault("contratosOficiais",{})
    _,_,duration,money,reputation = CONTRACTS[identity]
    if command=="acceptContract":
        require(entry.get("start"),"Os requisitos ou o prazo deste contrato não permitem o aceite.")
        data_store[identity] = {"inicio":score(register,character,identity),"ate":now+duration,"recebido":False}
    else:
        require(entry.get("claim"),"Cumpra os objetivos válidos antes de pedir a recompensa.")
        data_store[identity].update(recebido=True,diaRecebido=now//DAY)
        register["cristais"] = min(999999,register["cristais"]+money)
        register["merito"] = min(99999,register.get("merito",0)+reputation)
