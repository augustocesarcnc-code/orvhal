"""Provenance and transactions for equipment earned in certified incursions."""
import json
from pathlib import Path
from random import SystemRandom
from datetime import datetime, timezone
from uuid import uuid4

if __package__:
    from .registry import require
    from . import summons, world
else:
    from registry import require
    import summons
    import world

CAPACITY = 48
VAULT_CAPACITY = 60
ATTRIBUTES = ("forca", "vigor", "espirito", "agil")
TITLES = {"comum":"Primeira Vigília", "vermelha":"Atravessador do Selo", "dupla":"Vigia das Duas Margens",
          "secreta":"Cartógrafo do Véu", "oculta":"Batedor das Passagens", "ruptura":"Defensor de Veyr", "testemunha":"Guardião da Testemunha", "individual":"Testemunha do Limiar", "expedicao":"Batedor de Veyr", "maritima":"Vigia do Mar", "guilda":"Arauto da Guilda"}


PRICES = (90, 180, 360, 700, 1400)
ROWS = json.loads((Path(__file__).resolve().parents[1] / "src" / "colecao-veyr-dados.json").read_text())
MARKET = {}
for classe, number, weapon, weapon_type, tier, outfit, armor_tier in ROWS:
    family = f"{classe}-{number}"
    MARKET[f"arma-veyr-{family}"] = ("arma",tier,classe,weapon_type)
    for slot in ("elmo", "peito"):
        MARKET[f"{slot}-veyr-{family}"] = (slot,armor_tier,classe,None)
_catalog = json.loads((Path(__file__).resolve().parents[1]/"src"/"despojos-orvhal.json").read_text())
TROPHIES = _catalog["gear"]
GEAR_SHOP = json.loads((Path(__file__).resolve().parents[1]/"src"/"mercado-orvhal.json").read_text())
WEAPON_CLASSES = {entry["type"]:entry.get("classes",[]) for entry in GEAR_SHOP.values() if "type" in entry and not entry.get("model")}
BOSS_TROPHIES = ("juramento","capa-marulho","elmo-rikk","peito-astrolabio","capa-lua-cinza",
                 "elmo-casulo","peito-geleira","elmo-voto","peito-premonicao","capa-abissal")
ROUTE_TROPHIES = {"vermelha":("vinco-rubro","elmo-cicatriz","peito-cicatriz"),"oculta":("capa-raizes",),
                  "dupla":("fratura",),"individual":("elmo-contraface",),"testemunha":("elmo-contraface",)}

SUPPLIES = {"pocao":20, "fragmento":12, "mana":32, "essencia":58,
            "rubi":38, "safira":38, "esmeralda":38, "topazio":38,"retorno":55}
MATERIALS = frozenset(SUPPLIES) | {"runa", "erva", "resina"}
GEMS = ("rubi", "safira", "esmeralda", "topazio")


def named_item(model, origin):
    if model in MARKET:
        slot,tier,_,weapon = MARKET[model]
    else:
        details = TROPHIES[model]
        slot,tier,weapon = details["slot"],details["tier"],details.get("type")
    item = dict(issue(tier,origin), slot=slot, modelo=model)
    if weapon:
        item["armaTipo"] = weapon
    return item


def owns_equipped(register, item):
    return item == register.get("equipado") or item in register.get("armadura",{}).values()


def issue(tier, origin):
    return {"id":str(uuid4()), "tier":tier, "up":0, "origin":origin}


def day(now=None):
    return datetime.fromtimestamp(now,timezone.utc).date().isoformat() if now is not None else datetime.now(timezone.utc).date().isoformat()


def exclusive_reward(register, fight, random):
    if register.get("migration")!=1 or len(register.get("itens",[]))>=CAPACITY:
        return None
    kind = fight["type"]
    if kind=="maritima":
        island = world.MARITIME.get(fight.get("route"))
        if not island:
            return None
        model = island["relic"]["model"]
        claimed = register.setdefault("reliquiasMar",[])
        if fight.get("relicFound") and fight.get("voyage",{}).get("explored") and model not in claimed:
            claimed.append(model)
            return named_item(model,fight["id"])
        candidates = [entry[0] for entry in island["rewards"]]
    elif kind=="comum":
        rank = fight["rank"]
        candidates = [BOSS_TROPHIES[rank]]+ (["abissal"] if rank>=6 else [])
    elif kind=="prova" and fight["trial"]["route"]=="vigilia":
        candidates = ["farol"]
    else:
        candidates = ROUTE_TROPHIES.get(kind,())
    for model in candidates:
        if random.random()<TROPHIES[model]["chance"]:
            return named_item(model,fight["id"])
    return None


def reward(register, fight, random=None, now=None):
    random = random or SystemRandom()
    rank = fight["rank"]
    materials = register.setdefault("materiais", {})
    for material, amount in (("essencia", 1+rank//2), ("runa", int(rank >= 2 and random.randrange(4) == 0))):
        materials[material] = min(99999, materials.get(material, 0)+amount)
    inventory = register.setdefault("itens", [])
    loot = exclusive_reward(register,fight,random)
    if loot:
        inventory.append(loot)
        register["primeiraArma"] = True
    elif len(inventory) < CAPACITY and (not register.get("primeiraArma") or random.randrange(100) < 62):
        tier = min(6, rank + int(random.randrange(100) < 18))
        if register.get("migration") == 1:
            eligible = [model for model, (_, rarity, classe, _) in MARKET.items()
                        if classe == register["classe"] and rarity == min(tier,4)]
            loot = named_item(random.choice(eligible),fight["id"])
        else:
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
    if register.get("migration") == 1:
        today = day(now)
        daily = register.get("diario")
        if not daily or daily["dia"] != today:
            daily = register["diario"] = {"dia":today,"vitorias":0,"recebido":False}
        daily["vitorias"] = min(2,daily["vitorias"]+1)
        materials["fragmento"] = min(99999, materials.get("fragmento",0)+1)
        materials["mana"] = min(99999, materials.get("mana",0)+1)
    if register.get("migration")==1:
        summons.mark_echo(register,fight)
    elif register.get("despertar") and rank >= 2:
        register["eco"] = {"id":fight["id"], "rank":rank}
    return loot


def collect(register, fight, reward_data):
    identity = reward_data["id"]
    if reward_data["unique"]:
        spent = register.setdefault("veiosEsgotados",[])
        if identity in spent:
            return
        spent.append(identity)
    discoveries = register.setdefault("marcosExpedicao",[])
    if identity not in discoveries:
        discoveries.append(identity)
    materials = register.setdefault("materiais",{})
    for material,amount in reward_data["materials"].items():
        added = min(99999-materials.get(material,0),amount)
        materials[material] = materials.get(material,0)+added
        counter = ("nucleosExtraidos" if reward_data.get("mine") and material=="mana" else
                   "amostrasColetadas" if material in ("erva","resina") else None)
        if counter:
            register[counter] = register.get(counter,0)+added
    register["cristais"] = min(999999,register["cristais"]+reward_data["crystals"])
    if reward_data["chest"]:
        inventory = register.setdefault("itens",[])
        if len(inventory)<CAPACITY:
            collection = next(model for model,(slot,tier,classe,_) in MARKET.items()
                              if slot=="elmo" and tier==1 and classe==register["classe"])
            inventory.append(named_item(collection,fight["id"]))
            if (len(inventory)<CAPACITY and fight.get("route")=="bosque"
                    and not register.get("exclusivoBosque") and SystemRandom().random()<TROPHIES["silvestre"]["chance"]):
                inventory.append(named_item("silvestre",fight["id"]))
                register["exclusivoBosque"] = True


def debit(register, cost):
    require(register["cristais"] >= cost, "Cristais certificados insuficientes.")
    register["cristais"] -= cost


def allowed_gear(register, details):
    return (register["nivel"]>=details.get("level",1) and register["rank"]>=details.get("rank",0)
            and (not details.get("classes") or register["classe"] in details["classes"]))


def purchase(register, product, inventory, materials):
    require(register.get("migration")==1 and isinstance(product,str),"Compra indisponível.")
    if product in SUPPLIES:
        require(product!="retorno" or register["nivel"]>=6,"A pedra exige nível 6.")
        require(materials.get(product,0)<99999,"Bolsa de materiais cheia.")
        stock = 12 if product=="pocao" else 6 if product in ("fragmento","mana","essencia") else 3
        price = SUPPLIES[product]
        item = None
    else:
        require(len(inventory)<CAPACITY,"Inventário cheio.")
        if product in MARKET:
            _,tier,classe,_ = MARKET[product]
            require(classe==register["classe"],"Peça de outra classe.")
            price,stock = PRICES[tier],2
            item = named_item(product,"mercado")
        else:
            details = GEAR_SHOP.get(product)
            require(details and allowed_gear(register,details),"Peça indisponível para este personagem.")
            price,stock = details["price"],details["stock"]
            item = dict(issue(details["tier"],"mercado"),slot=details["slot"])
            if details.get("type"):
                item["armaTipo"] = details["type"]
            if details.get("model"):
                item["modelo"] = details["model"]
    stamp = day()
    sales = register.get("comprasOficiais",{})
    if sales.get("dia")!=stamp:
        sales = register["comprasOficiais"] = {"dia":stamp,"itens":{}}
    counts = sales["itens"]
    require(counts.get(product,0)<stock,"O estoque diário desta oferta se esgotou.")
    debit(register,price)
    counts[product] = counts.get(product,0)+1
    if item:
        inventory.append(item)
    else:
        materials[product] = materials.get(product,0)+1


IMBUEMENTS = ("brasa", "guarda", "sede")


def forge_plan(item, character):
    level = item["up"]+1
    tier = min(4,item["tier"])
    ingredients = {}
    if level>=4:
        ingredients["fragmento"] = 1+(level-4)//4
    if level>=7:
        ingredients["mana"] = 1
    if level>=10:
        ingredients[GEMS[tier%4]] = 1
    if level>=13:
        ingredients["essencia"] = 1
    discount = 10 if character.get("guilda")=="forja" else 0
    return {"nivel":level,"cristaisMana":(30*level*(tier+1)*(100-discount)+50)//100,
            "materiais":ingredients,
            "chance":min(100,max(32,100-6*max(0,level-3))+18*item.get("falhas",0))/100}


def pay_recipe(register, materials, cost, ingredients):
    require(all(materials.get(key,0)>=amount for key,amount in ingredients.items()),
            "Insumos insuficientes para a receita.")
    debit(register,cost)
    for key,amount in ingredients.items():
        materials[key] -= amount


def manage(register, shared, stacks, data, random=None, character=None):
    random = random or SystemRandom()
    require(register is not None and register.get("classe"), "Abra seu registro certificado com Auren.")
    inventory = register.setdefault("itens", [])
    materials = register.setdefault("materiais", {})
    command = data.get("command")
    key = data.get("item")
    item = next((p for p in inventory if p["id"] == key), None)
    if command=="purchase":
        purchase(register,data.get("product"),inventory,materials)
    elif command == "sellMaterial":
        material = data.get("material")
        require(register.get("migration")==1 and isinstance(material,str) and material in SUPPLIES
                and materials.get(material,0)>0, "Material indisponível para venda.")
        materials[material] -= 1
        register["cristais"] = min(999999, register["cristais"]+SUPPLIES[material]//3)
    elif command == "buy":
        require(register.get("migration")!=1,"Use o catálogo oficial do mercado.")
        require(len(inventory) < CAPACITY, "Inventário certificado cheio.")
        debit(register, 70)
        inventory.append(issue(0,"mercado"))
    elif command == "sell":
        require(item and not item.get("protegido") and not owns_equipped(register,key), "Desequipe e selecione um item seu.")
        inventory.remove(item)
        register["cristais"] = min(999999, register["cristais"]+25+item["tier"]*12+item["up"]*3)
    elif command == "equip":
        require(item is not None, "Selecione uma arma certificada deste personagem.")
        model = item.get("modelo")
        if model in MARKET:
            require(MARKET[model][2]==register["classe"],"Peça de outra classe.")
        elif model:
            details = TROPHIES.get(model) or GEAR_SHOP.get(model)
            require(details and allowed_gear(register,details),"O personagem não atende aos requisitos da peça.")
        elif weapon_type := item.get("armaTipo"):
            classes = WEAPON_CLASSES.get(weapon_type)
            require(not classes or register["classe"] in classes,"Peça de outra classe.")
        slot = item.get("slot","arma")
        if slot == "arma":
            register["equipado"] = key
        else:
            register.setdefault("armadura",{})[slot] = key
    elif command == "unequip":
        slot = data.get("slot","arma")
        require(slot=="arma" or slot in register.get("armadura",{}), "Slot indisponível.")
        if slot == "arma":
            register["equipado"] = None
        else:
            register.setdefault("armadura",{}).pop(slot,None)
    elif command == "gem":
        gem = data.get("gem")
        require(register.get("migration")==1 and item and gem in GEMS and materials.get(gem,0)>0
                and len(item.get("g",[]))<2, "Gema ou encaixe indisponível.")
        materials[gem] -= 1
        item.setdefault("g",[]).append(gem)
    elif command == "forge":
        require(item is not None and item["up"] < 15, "A arma não está disponível para forja.")
        if register.get("migration")==1:
            plan = forge_plan(item,character or {})
            pay_recipe(register,materials,plan["cristaisMana"],plan["materiais"])
            success = plan["chance"]==1 or random.random()<plan["chance"]
            item["up"] += int(success)
            item["falhas"] = 0 if success else item.get("falhas",0)+1
            register["ultimaForja"] = {"item":key,"sucesso":success,"nivel":item["up"]}
        else:
            pay_recipe(register,materials,24+item["up"]*9,{"essencia":1})
            item["up"] += 1
    elif command == "imbue":
        property_ = data.get("property")
        require(register.get("migration")==1 and item and property_ in IMBUEMENTS
                and property_!=item.get("imbuido"),"Propriedade indisponível para esta peça.")
        pay_recipe(register,materials,45,{"mana":1,"essencia":1})
        item["imbuido"] = property_
    elif command == "protect":
        require(register.get("migration")==1 and item and type(data.get("enabled")) is bool,
                "Selecione uma peça e o estado de proteção.")
        item["protegido"] = data["enabled"]
    elif command == "recycle":
        require(register.get("migration")==1 and item and not owns_equipped(register,key)
                and not item.get("protegido") and item["up"]<7 and min(4,item["tier"])<3
                and not item.get("g") and not item.get("imbuido"),"A peça está indisponível ou protegida.")
        total = materials.get("fragmento",0)+1+item["tier"]+item["up"]//3
        require(total<=99999,"Não há espaço para os fragmentos.")
        inventory.remove(item)
        materials["fragmento"] = total
    elif command in ("deposit","withdraw"):
        withdraw = command == "withdraw"
        personal = data.get("vault") == "personal"
        vault = register.setdefault("reserva", []) if personal else shared
        source, destination = (vault, inventory) if withdraw else (inventory, vault)
        selected = next((p for p in source if p["id"] == key), None)
        require(selected and (withdraw or not owns_equipped(register,key)) and
                len(destination) < (CAPACITY if withdraw else VAULT_CAPACITY),
                "O item está indisponível ou o destino está cheio.")
        source.remove(selected)
        destination.append(selected)
    elif command in ("bankMaterial","takeMaterial"):
        material = data.get("material")
        require(isinstance(material,str) and material in
                (MATERIALS if register.get("migration")==1 else ("essencia","runa")), "Material oficial inválido.")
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
    elif command=="learnEgide":
        require(register.get("migration")==1 and register.get("capitulo",1)>=2
                and not register.get("egideOficial") and materials.get("runa",0)>0,
                "A Égide precisa de manifestação do Sistema e uma Pedra Rúnica.")
        materials["runa"] -= 1
        register["egideOficial"] = True
    elif command=="learnTalent":
        classe = register["classe"]
        talents = register.setdefault("talentosOficiais",{})
        grade = talents.get(classe,0)
        base = world.ABILITIES[world.SPECIALTIES[classe]["pratica"]][0]
        practice = register.get("dominioHabilidades",{}).get(base,0)
        price = 3*(grade+1)
        require(register.get("migration")==1 and register.get("especializacao")==classe and grade<3
                and practice>=10*(grade+1) and register.get("creditosSistema",0)>=price,
                "O talento exige especialização, domínio da técnica-base e Créditos do Sistema.")
        register["creditosSistema"] -= price
        talents[classe] = grade+1
    elif command == "skill":
        level = register.get("habilidade",0)
        require(level < 5 and register["nivel"] >= 3+level and materials.get("runa",0)>0,
                "É necessária uma Pedra Rúnica e nível suficiente.")
        materials["runa"] -= 1
        register["habilidade"] = level+1
    elif command in summons.ACTIONS:
        require(register.get("migration")==1,"Ative a aventura oficial para gerenciar o exército.")
        summons.manage(register,data,random,world.combat_profile(register))
    elif command == "claimDaily":
        daily = register.get("diario",{})
        require(register.get("migration")==1 and daily.get("dia")==day()
                and daily.get("vitorias",0)>=2 and not daily.get("recebido"), "Recompensa diária indisponível.")
        daily["recebido"] = True
        register["creditosSistema"] = min(99999,register.get("creditosSistema",0)+3)
        register["cristais"] = min(999999,register["cristais"]+25)
    elif command == "specialize":
        require(register.get("migration")!=1,"Conclua a Provação do Pulso Duplo para especializar o personagem.")
        require(register.get("despertar") and register.get("missoes",{}).get("individual",0) > 0
                and register.get("habilidade",0) >= 1 and not register.get("especializacao"),
                "Conclua a Fenda individual e aprenda uma técnica rúnica.")
        register["especializacao"] = register["classe"]
    elif command == "title":
        title = data.get("title")
        require(title in register.get("titulos", []), "Título indisponível.")
        register["titulo"] = title
    elif command == "extract":
        require(register.get("migration")!=1,"Use o catálogo oficial de ecos.")
        echo = register.get("eco")
        require(echo and echo["id"] == data.get("encounter") and not register.get("vestigio"),
                "Nenhum eco elegível para extração.")
        register["eco"] = None
        success = random.randrange(100) < min(85, 42+register["nivel"]-echo["rank"]*3)
        register["ultimaExtracao"] = "Vestígio extraído." if success else "O eco se desfez."
        if success:
            register["vestigio"] = 1
    elif command == "evolve":
        require(register.get("migration")!=1,"Use o catálogo oficial de entidades.")
        stage = register.get("vestigio",0)
        require(1 <= stage < 3 and materials.get("essencia",0) >= 3*stage and register["nivel"] >= 4*stage,
                "O vestígio exige nível e essências certificados.")
        materials["essencia"] -= 3*stage
        register["vestigio"] = stage+1
    else:
        raise ValueError("Operação certificada desconhecida.")
