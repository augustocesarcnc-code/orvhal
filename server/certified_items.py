"""Provenance and transactions for equipment earned in certified incursions."""
from random import SystemRandom
from uuid import uuid4

if __package__:
    from .registry import require
else:
    from registry import require

CAPACITY = 48
VAULT_CAPACITY = 60
ATTRIBUTES = ("forca", "vigor", "espirito")
TITLES = {"comum":"Primeira Vigília", "vermelha":"Atravessador do Selo", "dupla":"Vigia das Duas Margens",
          "secreta":"Cartógrafo do Véu", "individual":"Testemunha do Limiar"}


def issue(tier, origin):
    return {"id":str(uuid4()), "tier":tier, "up":0, "origin":origin}


def reward(register, fight, random=None):
    random = random or SystemRandom()
    rank = fight["rank"]
    materials = register.setdefault("materiais", {})
    for material, amount in (("essencia", 1+rank//2), ("runa", int(rank >= 2 and random.randrange(4) == 0))):
        materials[material] = min(99999, materials.get(material, 0)+amount)
    inventory = register.setdefault("itens", [])
    loot = None
    if len(inventory) < CAPACITY and (not register.get("primeiraArma") or random.randrange(100) < 62):
        tier = min(6, rank + int(random.randrange(100) < 18))
        loot = issue(tier, fight["id"])
        inventory.append(loot)
        register["primeiraArma"] = True
    variant = fight["type"]
    missions = register.setdefault("missoes", {})
    missions[variant] = min(99999, missions.get(variant, 0)+1)
    title = TITLES[variant]
    titles = register.setdefault("titulos", [])
    if title not in titles:
        titles.append(title)
    if register.get("despertar") and rank >= 2:
        register["eco"] = {"id":fight["id"], "rank":rank}
    return loot


def debit(register, cost):
    require(register["cristais"] >= cost, "Cristais certificados insuficientes.")
    register["cristais"] -= cost


def manage(register, shared, stacks, data, random=None):
    random = random or SystemRandom()
    require(register is not None and register.get("classe"), "Abra seu registro certificado com Auren.")
    inventory = register.setdefault("itens", [])
    materials = register.setdefault("materiais", {})
    command = data.get("command")
    key = data.get("item")
    item = next((p for p in inventory if p["id"] == key), None)
    if command == "buy":
        require(len(inventory) < CAPACITY, "Inventário certificado cheio.")
        debit(register, 70)
        inventory.append(issue(0,"mercado"))
    elif command == "sell":
        require(item and key != register.get("equipado"), "Desequipe e selecione um item seu.")
        inventory.remove(item)
        register["cristais"] = min(999999, register["cristais"]+25+item["tier"]*12+item["up"]*3)
    elif command == "equip":
        require(item is not None, "Selecione uma arma certificada deste personagem.")
        register["equipado"] = key
    elif command == "unequip":
        register["equipado"] = None
    elif command == "forge":
        require(item is not None and item["up"] < 15, "A arma não está disponível para forja.")
        cost = 24+item["up"]*9
        require(materials.get("essencia",0) >= 1, "É necessária uma essência certificada.")
        debit(register,cost)
        materials["essencia"] -= 1
        item["up"] += 1
    elif command in ("deposit","withdraw"):
        withdraw = command == "withdraw"
        personal = data.get("vault") == "personal"
        vault = register.setdefault("reserva", []) if personal else shared
        source, destination = (vault, inventory) if withdraw else (inventory, vault)
        selected = next((p for p in source if p["id"] == key), None)
        require(selected and (withdraw or key != register.get("equipado")) and
                len(destination) < (CAPACITY if withdraw else VAULT_CAPACITY),
                "O item está indisponível ou o destino está cheio.")
        source.remove(selected)
        destination.append(selected)
    elif command in ("bankMaterial","takeMaterial"):
        material = data.get("material")
        require(material in ("essencia","runa"), "Material certificado inválido.")
        source, destination = (materials, stacks) if command == "bankMaterial" else (stacks, materials)
        require(source.get(material,0)>0 and destination.get(material,0)<99999, "Material indisponível.")
        source[material] -= 1
        destination[material] = destination.get(material,0)+1
    elif command == "attribute":
        attribute = data.get("attribute")
        require(attribute in ATTRIBUTES and register.get("pontos",0)>0, "Atributo indisponível.")
        current = register.setdefault("atributos",{})
        current[attribute] = current.get(attribute,0)+1
        register["pontos"] -= 1
    elif command == "skill":
        level = register.get("habilidade",0)
        require(level < 5 and register["nivel"] >= 3+level and materials.get("runa",0)>0,
                "É necessária uma Pedra Rúnica e nível suficiente.")
        materials["runa"] -= 1
        register["habilidade"] = level+1
    elif command == "specialize":
        require(register.get("despertar") and register.get("missoes",{}).get("individual",0) > 0
                and register.get("habilidade",0) >= 1 and not register.get("especializacao"),
                "Conclua a Fenda individual e aprenda uma técnica rúnica.")
        register["especializacao"] = register["classe"]
    elif command == "title":
        title = data.get("title")
        require(title in register.get("titulos", []), "Título indisponível.")
        register["titulo"] = title
    elif command == "extract":
        echo = register.get("eco")
        require(echo and echo["id"] == data.get("encounter") and not register.get("vestigio"),
                "Nenhum eco elegível para extração.")
        register["eco"] = None
        success = random.randrange(100) < min(85, 42+register["nivel"]-echo["rank"]*3)
        register["ultimaExtracao"] = "Vestígio extraído." if success else "O eco se desfez."
        if success:
            register["vestigio"] = 1
    elif command == "evolve":
        stage = register.get("vestigio",0)
        require(1 <= stage < 3 and materials.get("essencia",0) >= 3*stage and register["nivel"] >= 4*stage,
                "O vestígio exige nível e essências certificados.")
        materials["essencia"] -= 3*stage
        register["vestigio"] = stage+1
    else:
        raise ValueError("Operação certificada desconhecida.")
