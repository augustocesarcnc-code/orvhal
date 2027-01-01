"""Archive a legacy character before activating a single official ledger."""
from datetime import datetime, timezone
if __package__:
    from .registry import CLASSES, initial, require
    from .journey import license_for
else:
    from registry import CLASSES, initial, require
    from journey import license_for


VERSION = 1
SCHEMA = """
CREATE TABLE IF NOT EXISTS migration_archives (
  account INTEGER REFERENCES accounts ON DELETE CASCADE,
  slot INTEGER,
  version INTEGER,
  body TEXT NOT NULL,
  PRIMARY KEY (account, slot)
);
"""


def unified(register):
    return bool(register and register.get("migration") == VERSION)


def activate(character, register):
    require(character and character.get("criado") == 1, "Crie um personagem antes da migração.")
    candidate = register or initial()
    chosen = candidate.get("classe") or character.get("classe")
    require(isinstance(chosen, str) and chosen in CLASSES, "Complete a classe do personagem antes de migrar.")
    require(candidate.get("incursao") is None, "Encerre a prova de Auren antes de migrar.")
    candidate["classe"] = chosen
    candidate["migration"] = VERSION
    candidate.setdefault("capitulo", 1)
    license_for(candidate)
    return candidate


def archive(character, register):
    return {"versao": VERSION, "registradoEm": datetime.now(timezone.utc).isoformat(),
            "personagemOriginal": character, "registroAnterior": register,
            "proveniência": "A aventura anterior é um arquivo para recuperação, sem crédito automático."}


def preferences(character, payload):
    require(isinstance(payload, dict), "A ficha migrada deve ser mantida no registro oficial.")
    cfg = payload.get("cfg")
    if isinstance(cfg, dict):
        permitted = {
            "mus", "sfx", "somSistema", "part", "tremor", "num", "brilho", "aura",
            "lootTab", "notificacoes", "hudEscala", "hudOpacidade", "hudTamanho", "hudOculto",
            "chatMinimizado", "telaCheia",
        }
        character["cfg"] = {
            key: value for key, value in cfg.items()
            if key in permitted and type(value) in (str, int, float, bool)
            and (not isinstance(value,str) or len(value) <= 28)
        }


def project(character, register):
    """Use the existing save shape as a read model for the current interface."""
    bag = [dict(item, slot=item.get("slot","arma"), t=min(4,item["tier"]), raridade=min(4,item["tier"]),
                g=item.get("g", []), qualidade="Padrão")
           for item in register.get("itens", [])]
    equipped = dict(register.get("armadura", {}))
    if register.get("equipado"):
        equipped["arma"] = register["equipado"]
    build = register.get("atributos", {})
    stash = register.get("materiais", {})
    wins = register["vitorias"]
    keep = ("versao", "criado", "nome", "cab", "cor", "pele", "cfg", "guilda", "guildaFundada")
    result = {key:character[key] for key in keep if key in character}
    result.update(versao=2, criado=1, classe=register["classe"], lv=register["nivel"], xp=register["xp"],
                  rankOficial=register["rank"], pts=register.get("pontos",0), forca=build.get("forca",0),
                  vigor=build.get("vigor",0), energia=build.get("espirito",0), agil=build.get("agil",0),
                  cristaisMana=register["cristais"], bag=bag, eq=equipped,
                  pocoes=stash.get("pocao",0), hab={0:register.get("habilidade",0)},
                  gemas={key:stash.get(key,0) for key in ("rubi","safira","esmeralda","topazio")},
                  materiais={key:stash.get(key,0) for key in ("fragmento","mana","essencia","retorno","runa","erva","resina")},
                  segundoDespertar=register.get("despertar"),registroCacador=register.get("licenca"),
                  meritoAssociacao=register.get("merito",0),credenciais=register.get("credenciais",[]),
                  descobertas=register.get("descobertas",[]),operacoesConcluidas=register.get("patrulhasConcluidas",0),
                  rupturasContidas=register.get("rupturasContidas",0),incursaoVitorias=register.get("missoes",{}).get("guilda",0),
                  tot={"k":register.get("abates",0), "f":sum(wins), "por":dict(enumerate(wins))},
                  exploracao={"marcos":register.get("marcosExpedicao",[]),
                              "materiais":{key:stash.get(key,0) for key in ("erva","resina")},
                              "fendaOculta":bool(register.get("descobertaBosque"))},
                  tutorial=5, fendaRubra=False,
                  sistema={"manifesto":register.get("capitulo",1)>=2, "capitulo":register.get("capitulo",1)})
    return result
