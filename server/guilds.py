"""Guild management for authenticated campaign slots.

Writes run inside the campaign transaction. The client chooses an action and
identifiers. The ledger, clock, assignment outcome and rewards are server-owned.
"""
import json
from pathlib import Path
from time import time
from random import SystemRandom

if __package__:
    from .registry import AFFINITIES, FIELD, GUILD_CYCLE as CYCLE, crisis, ledger
else:
    from registry import AFFINITIES, FIELD, GUILD_CYCLE as CYCLE, crisis, ledger

DATA = json.loads((Path(__file__).resolve().parents[1] / "src" / "guildas-dados.json").read_text())
CANDIDATES = DATA["candidatos"]
ROLES = DATA["cargos"]
MAX_FUNDS = 999999


def check(ok, message):
    if not ok:
        raise ValueError(message)


def number(value, cap=MAX_FUNDS):
    return min(value, cap) if type(value) is int and value >= 0 else 0


def register(guild, message):
    guild["registro"].insert(0, message)
    del guild["registro"][36:]


def debit(guild, amount, reason):
    check(guild["tesouro"] >= amount, "Cristais insuficientes na tesouraria.")
    guild["tesouro"] -= amount
    register(guild, f"−{amount} Cristais · {reason}")


def credit(guild, amount, reason):
    check(guild["tesouro"] + amount <= MAX_FUNDS, "Tesouraria cheia.")
    guild["tesouro"] += amount
    register(guild, f"+{amount} Cristais · {reason}")


def initialize(guild):
    if guild.get("era") == 5:
        return guild
    guild.update(era=5, emblema="escudo", sede="treino", infraestrutura=1, reputacao=0,
                 vitorias=0, ativos=[], concluidos=[], equipe=[], relacoes={}, minerais=0, carreira={}, resgate=None)
    guild["registro"] = [str(line)[:100] for line in (guild.get("registro") or [])[:20]]
    guild["tesouro"] = number(guild.get("tesouro"))
    membros = guild.get("membros") or {}
    guild["membros"] = {name: role if role in ROLES else
                        {"Oficial": "Oficial de recrutamento", "Estrategista": "Comandante de operações"}.get(role, "Recruta")
                        for name, role in membros.items() if name in CANDIDATES}
    return guild


def tier(guild):
    for n, required in reversed(list(enumerate(((0, 0), (2, 2), (5, 4), (9, 5), (15, 6)), 1))):
        wins, people = required
        if (guild["infraestrutura"] >= n and guild["vitorias"] >= wins
                and len(guild["membros"]) >= people and guild["reputacao"] >= (n-1)*8
                and guild["tesouro"] >= (n-1)*50):
            return n
    return 1


def contract(current):
    index = current % len(DATA["contratos"])
    return DATA["contratos"][index]


SPECIALTIES = {
    "Ofensiva": ("Combate",), "Exploração": ("Reconhecimento","Coleta"),
    "Defesa": ("Segurança","Mineração"), "Magia": ("Resposta emergencial","Mineração"),
    "Assassinato": ("Coleta","Combate"), "Estratégia": ("Resgate","Segurança"),
}


def rivalry(cycle, task=None):
    objective = (task or contract(cycle))["tipo"]
    def bid(item):
        index, (_, order) = item
        readiness = (cycle * (index+3) + index*11) % 51
        speciality = 45 if objective in SPECIALTIES[order["especialidade"]] else 0
        return order["militar"] // 4 + order["prestigio"] // 4 + speciality + readiness
    return max(enumerate(DATA["ordens"].items()), key=bid)[1][0]


def operation_id(cycle, option):
    return cycle if option == 0 else 2_000_000_000 + cycle*10 + option


def board(clock=None):
    now = int(time()) if clock is None else clock
    cycle = now // CYCLE
    offers = []
    for option, offset in enumerate((0,2,4)):
        index = (cycle + offset) % len(DATA["contratos"])
        task = DATA["contratos"][index]
        offers.append({**task, "id":operation_id(cycle,option),"option":option,
                       "rival":rivalry(cycle,task)})
    recent = []
    for window in range(cycle-1, max(-1,cycle-15), -1):
        task = contract(window)
        rival = rivalry(window,task)
        power = DATA["ordens"][rival]["militar"]
        incident = (window + power) % 11
        result = "extração concluída" if incident >= 4 else "retirada parcial" if incident else "equipe desaparecida"
        recent.append({"id":window,"rival":rival,"tipo":task["tipo"],"local":task["local"],
                       "resultado":result,"hora": window*CYCLE + task["segundos"]})
    return {"cycle":cycle,"now":now,"expires":(cycle+1)*CYCLE,"offers":offers,"reports":recent,"crisis":crisis(cycle)}


def mutate_guild(char, data, clock=None, random=None):
    check(isinstance(char, dict) and bool(char.get("criado")), "Escolha um caçador registrado.")
    now = int(time()) if clock is None else clock
    action = data.get("command")
    guild = char.get("guildaFundada")
    if action == "join":
        key = data.get("order")
        official = char.get(FIELD)
        check(isinstance(key, str) and key in DATA["ordens"] and guild is None,
              "Ordem indisponível para ingresso.")
        check(official and official["classe"], "Registre-se com Auren antes de solicitar ingresso.")
        order = DATA["ordens"][key]
        wins = sum(official["vitorias"])
        wanted = order["prestigio"] + (4 if order["rank"] >= 2 and
                                      official["classe"] not in AFFINITIES[order["especialidade"]] else 0)
        if official["despertar"]:
            wanted = wanted * 78 // 100
        power = 60 + 12*official["nivel"] + 8*official["rank"]
        check(official["rank"] >= order["rank"] and official["nivel"] >= order["nivel"]
              and power >= order["poder"] and wins >= order["fendas"] and wins*4 >= wanted,
              "O registro certificado ainda não atende às exigências de ingresso.")
        char["guilda"] = key
        return

    if action == "found":
        name = data.get("name")
        emblem, sede, specialty = data.get("emblem"), data.get("sede"), data.get("specialty")
        color = data.get("color", "ouro")
        check(guild is None and isinstance(name, str) and 3 <= len(name.strip()) <= 32
              and not any(ord(c) < 32 for c in name)
              and name.strip().casefold() not in {o["nome"].casefold() for o in DATA["ordens"].values()}, "Nome de guilda inválido.")
        check(emblem in DATA["emblemas"] and sede in ("treino", "associacao", "presidencia")
              and specialty in [o["especialidade"] for o in DATA["ordens"].values()] and isinstance(color,str)
              and color in DATA["cores"], "Identidade da guilda inválida.")
        official = char.get(FIELD)
        check(official and official["rank"] >= 5 and official["vitorias"][4] >= 2,
              "A fundação exige rank S ou SS certificado por Auren.")
        check(official["cristais"] >= 300, "A taxa é de 300 Cristais do registro oficial.")
        guild = initialize({"nome": name.strip(), "especialidade": specialty, "registro": ["Guilda registrada na Associação"]})
        guild.update(emblema=emblem, sede=sede, cor=color)
        char.update(guildaFundada=guild, guilda=None)
        official["cristais"] -= 300
        return

    check(isinstance(guild, dict), "Registre uma guilda antes de administrá-la.")
    initialize(guild)
    if action == "deposit":
        official = ledger(char)
        check(official["cristais"] >= 100, "Saldo certificado insuficiente.")
        credit(guild, 100, "contribuição do mestre")
        official["cristais"] -= 100
    elif action == "hire":
        name = data.get("member")
        check(isinstance(name, str) and name in CANDIDATES and name not in guild["membros"]
              and len(guild["membros"]) < min(len(CANDIDATES), 4 + guild["infraestrutura"] - 1), "Candidato ou vaga indisponível.")
        preço = CANDIDATES[name]["custo"]
        if "Oficial de recrutamento" in guild["membros"].values():
            preço = (preço * 9 + 9) // 10
        debit(guild, preço, f"contratação de {name}")
        guild["membros"][name] = ROLES[0]
        guild["carreira"].setdefault(name, {"xp":0,"operações":0,"lealdade":65,"indisponivel":0})
    elif action in ("role", "dismiss"):
        name, role = data.get("member"), data.get("role")
        check(isinstance(name,str) and name in guild["membros"]
              and not any(name in op["equipe"] for op in guild["ativos"]), "O integrante está indisponível para administração.")
        if action == "dismiss":
            del guild["membros"][name]
            guild["equipe"] = [m for m in guild["equipe"] if m != name]
            register(guild, f"{name} deixou a guilda")
        else:
            check(isinstance(role, str) and role in ROLES and
                  (role not in ROLES[3:] or all(n == name or r != role for n,r in guild["membros"].items())),
                  "Cargo inválido ou já ocupado.")
            guild["membros"][name] = role
            register(guild, f"{name} assumiu o cargo de {role}")
    elif action == "outfit":
        name = data.get("member")
        check(isinstance(name,str) and name in guild["membros"]
              and not any(name in op["equipe"] for op in guild["ativos"]), "O caçador está em campo.")
        career = guild["carreira"].setdefault(name, {"xp":0,"operações":0,"lealdade":65,"indisponivel":0})
        grade = number(career.get("kit"), 3)
        check(grade < 3 and guild["infraestrutura"] > grade, "O arsenal da sede precisa de ampliação.")
        debit(guild, 40+grade*25, f"equipamento coletivo de {name}")
        career["kit"] = grade+1
    elif action == "team":
        team = data.get("team")
        check(isinstance(team,list) and 0 < len(team) <= 5
              and all(isinstance(n,str) and n in guild["membros"] for n in team)
              and len(set(team)) == len(team), "Selecione de um a cinco caçadores distintos.")
        guild["equipe"] = team
        register(guild, f"{team[0]} lidera a equipe de {len(team)} caçador(es)")
    elif action == "invest":
        level = guild["infraestrutura"]
        check(level < 5 and guild["vitorias"] >= (level-1)*2, "Conclua mais contratos para ampliar a sede.")
        debit(guild, level*115, "ampliação da sede")
        guild["infraestrutura"] += 1
    elif action == "trade":
        check(guild["minerais"] >= 3, "O depósito coletivo precisa de três minerais.")
        taxa = 50 if "Oficial de recursos" in guild["membros"].values() else 45
        credit(guild, taxa, "venda de três minerais coletivos")
        guild["minerais"] -= 3
    elif action == "diplomacy":
        order, stance = data.get("order"), data.get("stance")
        check(isinstance(order,str) and order in DATA["ordens"] and stance in ("cooperar","disputar","neutralidade"), "Posição diplomática inválida.")
        if stance == "cooperar":
            debit(guild, 25, f"negociação com {DATA['ordens'][order]['nome']}")
        guild["relacoes"][order] = stance
        register(guild, f"{DATA['ordens'][order]['nome']} · {stance}")
    elif action == "dispatch":
        cycle = now // CYCLE
        emergencia = data.get("emergency") is True
        evento = crisis(cycle)
        rescue = guild.get("resgate") if data.get("rescue") is True else None
        check(data.get("rescue") is not True or rescue and rescue["até"] >= now, "O chamado de resgate expirou.")
        option = data.get("option",0)
        check(type(option) is int and 0 <= option <= 2, "Oferta de incursão inválida.")
        identity = operation_id(cycle, option)
        task_index = (cycle + (0,2,4)[option]) % len(DATA["contratos"])
        task = DATA["contratos"][task_index]
        if emergencia:
            official = char.get(FIELD)
            check(evento and official and official["rank"] >= evento["rank"],
                  "Odran exige convocação vigente e rank certificado para esta defesa.")
            check(evento["id"] > guild.get("ultimaRupturaCertificada",-1),
                  "A guilda já respondeu a esta convocação.")
            identity = 1_000_000_000 + evento["id"]
            task = dict(DATA["contratos"][-1], rank=evento["rank"], risco=34+evento["rank"]*5)
        if rescue:
            check(not set(rescue["grupo"]).intersection(guild["equipe"]), "Envie caçadores que não faziam parte da equipe desaparecida.")
            identity = rescue["id"]
            task_index = 4
            task = dict(DATA["contratos"][task_index], rank=2, risco=30, segundos=95, local="rota do grupo desaparecido")
        check(type(data.get("cycle")) is int and data["cycle"] == cycle and identity not in guild["concluidos"]
              and all(op["id"] != identity for op in guild["ativos"]), "O contrato expirou ou já foi registrado.")
        team = guild["equipe"]
        busy = {m for op in guild["ativos"] for m in op["equipe"]}
        check(team and len(guild["ativos"]) < (2 if tier(guild) >= 3 else 1)
              and not busy.intersection(team),
              "Forme uma equipe disponível na central.")
        check(all(guild["carreira"].get(m,{}).get("indisponivel",0) <= now for m in team), "Um integrante está se recuperando.")
        check(task["rank"] <= tier(guild)+2, "A categoria atual da guilda não atende ao contrato.")
        match = any(CANDIDATES[m]["classe"] == task["classe"] for m in team)
        leader = guild["membros"][team[0]] in ("Comandante de operações", "Vice-mestre")
        rival = rivalry(cycle,task)
        relation = guild["relacoes"].get(rival)
        power = sum(12 + 6*CANDIDATES[m]["rank"] + guild["carreira"].get(m, {}).get("kit", 0)*4
                    + min(9, guild["carreira"].get(m, {}).get("xp", 0)//45) for m in team)
        specialty = task["tipo"] in SPECIALTIES.get(guild["especialidade"], ())
        power += 10*match + 9*leader + 5*specialty + guild["reputacao"]//6
        power += 3*sum(guild["membros"][m] == "Caçador de elite" for m in team)
        competitive = DATA["ordens"][rival]["rank"]*2
        check(power + (10 if relation == "cooperar" else 0) >= max(10, task["risco"]-12+competitive),
              f"A Associação deu prioridade a {DATA['ordens'][rival]['nome']}. Reforce a equipe.")
        chance = max(25,min(95,50+power-task["risco"]-competitive-(8 if relation == "disputar" else 0)))
        debit(guild,sum(CANDIDATES[m]["soldo"] for m in team)+guild["infraestrutura"]*3, f"soldos e manutenção de {task['tipo']}")
        roll = (random or SystemRandom()).randrange(100)
        guild["ativos"].append({"id":identity,"resgate":bool(rescue),"contrato":task_index,"emergencia":emergencia,"tipo":task["tipo"],"equipe":team[:],"fim":now+task["segundos"],
                                "chance":chance,"parceira":rival if relation == "cooperar" else None,"resultado":"sucesso" if roll < chance else "parcial" if roll < chance+16 else "retirada"})
        if emergencia:
            guild["ultimaRupturaCertificada"] = evento["id"]
        register(guild, f"{team[0]} partiu para {task['local']}")
    elif action == "claim":
        identity = data.get("contract")
        op = next((o for o in guild["ativos"] if o["id"] == identity), None)
        check(op is not None and now >= op["fim"], "Relatório indisponível ou já recebido.")
        task = DATA["contratos"][-1] if op.get("emergencia") else contract(op.get("contrato",op["id"]))
        result = op["resultado"]
        base = 150 if op.get("resgate") else task["premio"]
        amount = base if result == "sucesso" else base//3 if result == "parcial" else 0
        if amount:
            credit(guild, amount, f"contrato de {op['tipo']}")
            guild["minerais"] = min(MAX_FUNDS,guild["minerais"]+(task["mineral"] if result == "sucesso" else 1))
        if result == "sucesso":
            guild["vitorias"] += 1
            official = char.get(FIELD,{})
            if official.get("despertar") and task["tipo"]=="Resposta emergencial":
                if official.get("migration")==1:
                    official["creditosSistema"] = min(99999,official.get("creditosSistema",0)+2)
                    if op.get("emergencia"):
                        official["testemunhaConvocada"] = True
                else:
                    sistema = char.get("sistema")
                    if isinstance(sistema,dict):
                        sistema["sigilos"] = number(sistema.get("sigilos"))+2
                        if op.get("emergencia"):
                            if not isinstance(sistema.get("marcas"),dict):
                                sistema["marcas"] = {}
                            sistema["marcas"]["testemunha"] = True
        guild["reputacao"] = max(0,guild["reputacao"]+({"sucesso":5,"parcial":1,"retirada":-2}[result]))
        for name in op["equipe"]:
            career = guild["carreira"].setdefault(name, {"xp":0,"operações":0,"lealdade":65,"indisponivel":0})
            career["operações"] += 1
            career["historico"] = [f"{op['tipo']} · {result}", *career.get("historico",[])][:6]
            career["xp"] += {"sucesso":30,"parcial":15,"retirada":5}[result]
            career["lealdade"] = min(100, max(0, career["lealdade"]+(3 if result=="sucesso" else -3)))
            if result == "retirada":
                career["indisponivel"] = now+120
                if career["lealdade"] <= 20:
                    del guild["membros"][name]
                    guild["equipe"] = [n for n in guild["equipe"] if n != name]
                    register(guild, f"{name} abandonou a guilda após sucessivas retiradas")
        if op.get("resgate"):
            if result == "sucesso":
                for name in (guild.get("resgate") or {}).get("grupo",[]):
                    if name in guild["membros"]:
                        guild["carreira"][name]["indisponivel"] = 0
                register(guild, "Equipe desaparecida encontrada e escoltada à sede")
            guild["resgate"] = None
        elif result == "retirada" and (not guild.get("resgate") or guild["resgate"]["até"] < now):
            guild["resgate"] = {"id":3_000_000_000 + op["id"],"grupo":op["equipe"],"até":now+900}
            for name in op["equipe"]:
                guild["carreira"][name]["indisponivel"] = now+900
            register(guild, "A Associação perdeu contato com a equipe · resgate disponível")
        guild["ativos"].remove(op)
        guild["concluidos"] = (guild["concluidos"]+[op["id"]])[-24:]
        register(guild, f"Relatório de {op['tipo']} · {result}")
    else:
        raise ValueError("Ação administrativa desconhecida.")
    guild["categoria"] = tier(guild)
