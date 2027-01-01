import json
import sqlite3
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from time import time_ns
from uuid import uuid4

from server import campaign, certified_items, journey, summons, world


class WorldTransaction(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name)/"campaign.sqlite3"
        self.db = sqlite3.connect(self.path)
        self.db.row_factory = sqlite3.Row
        self.addCleanup(self.db.close)
        self.db.executescript("CREATE TABLE accounts(id INTEGER PRIMARY KEY); "
                              "INSERT INTO accounts VALUES(1),(2);" + campaign.SCHEMA)
        self.clock = time_ns()//1_000_000
        self.character = {"versao":2,"criado":1,"nome":"Liora","classe":"guerreiro",
                          "rankOficial":6,"lv":99,"cristaisMana":999999,"bag":[],"eq":{},
                          "registroOficial":{"rank":6,"cristais":999999}}
        self.change("save", character=self.character)
        self.change("registry", command="enroll")

    def change(self, action, code=200, account=1, **data):
        rev = campaign.snapshot(self.db,account)["revision"]
        request = dict(action=action,slot=0,revision=rev,operation=str(uuid4()),**data)
        with self.db:
            status, response = campaign.mutate(self.db,account,request)
        self.assertEqual(code,status,response)
        return request, response

    def send(self, action, code=200, account=1, **kw):
        with self.db:
            status, response = campaign.mutate_world(self.db,account,dict(action=action,slot=0,**kw),self.clock)
        self.assertEqual(code,status,response)
        return response.get("world")

    def official(self):
        return campaign.snapshot(self.db,1)["characters"][0]["registroOficial"]

    def win(self):
        state = self.send("start",rank=0)
        identity = state["id"]
        for _ in range(240):
            if state["state"] != "active":
                break
            self.clock += 125
            mob = min(state["enemies"], key=lambda m:(m["x"]-state["x"])**2+(m["y"]-state["y"])**2)
            delta_x, delta_y = mob["x"]-state["x"], mob["y"]-state["y"]
            x = (1 if delta_x>0 else -1) if abs(delta_x)>25 else 0
            y = (1 if delta_y>0 else -1) if abs(delta_y)>35 else 0
            technique = "onda" if state["abilities"] else "skill"
            ready = state["mana"] >= (16 if state["abilities"] else 8) and not state["cooldowns"][technique]
            self.last = dict(encounter=identity,seq=state["seq"]+1,x=x,y=y,
                             command=technique if ready else "attack")
            state = self.send("input",**self.last)
        self.assertEqual(state["state"],"vitória")
        return state

    def test_movement_damage_and_progress_are_calculated_only_by_server(self):
        self.send("start",422,rank=6)
        state = self.send("start",rank=0)
        self.assertEqual(self.send("start",rank=0)["id"],state["id"])
        self.send("input",409,account=2,encounter=state["id"],seq=1)
        identity = state["id"]
        self.send("input",422,encounter=identity,seq=1,x=1000)
        self.send("input",422,encounter=identity,seq=9)
        erste = self.send("input",encounter=identity,seq=1,x=1,vida=999,dano=10000,
                         command="attack", alvo={"vida":0})
        self.assertEqual(erste["vida"],state["vida"])
        self.assertEqual(erste["event"]["damage"],0)
        cached = self.send("input",encounter=identity,seq=1,x=-1,command="skill")
        self.assertEqual(cached,erste)
        self.clock += 100
        moving = self.send("input",encounter=identity,seq=2,x=1,command="attack")
        self.assertEqual(moving["event"]["seq"],1)
        self.assertLessEqual(moving["x"]-state["x"],10.5)
        self.assertEqual(self.official()["cristais"],0)
        self.change("certified",422,command="buy")

    def test_expedition_collects_only_nearby_resources_and_commits_after_reconnect(self):
        self.change("migrate")
        state = self.send("start",type="expedicao",route="bosque",rank=6)
        encounter = state["id"]

        def input_(**intent):
            nonlocal state
            self.clock += 125
            state = self.send("input",encounter=encounter,seq=state["seq"]+1,**intent)

        input_(command="gather",target="veio-bosque")
        self.assertFalse(self.official().get("veiosEsgotados"))
        for _ in range(55):
            dx,dy = 518-state["x"],468-state["y"]
            if abs(dx)<18 and abs(dy)<18:
                break
            input_(x=(1 if dx>0 else -1) if abs(dx)>12 else 0,
                   y=(1 if dy>0 else -1) if abs(dy)>12 else 0)
        input_(command="gather",target="capela")
        self.assertFalse(self.official().get("marcosExpedicao"))
        input_(command="gather",target="veio-bosque")
        self.assertTrue(any("1.2" in p["label"] for p in state["passages"]))
        input_(x=1)
        self.assertTrue(any(p["label"].startswith("Minerar") for p in state["passages"]))
        # Isolate the stationary work interval from the separately tested combat loop.
        with self.db:
            row = self.db.execute("SELECT body FROM world_instances").fetchone()
            fight = json.loads(row["body"])
            fight["enemies"] = []
            self.db.execute("UPDATE world_instances SET body=?",(json.dumps(fight),))
        input_(command="gather",target="veio-bosque")
        self.assertTrue(any("1.2" in p["label"] for p in state["passages"]),state["passages"])
        original = self.db
        self.db = sqlite3.connect(self.path)
        self.db.row_factory = sqlite3.Row
        self.addCleanup(self.db.close)
        self.assertEqual(self.send("resume")["id"],encounter)
        self.assertFalse(self.official().get("veiosEsgotados"))
        for _ in range(10):
            input_()
        self.assertEqual(self.official()["materiais"]["mana"],2)
        self.assertEqual(self.official()["cristais"],9)
        seq = state["seq"]
        self.send("input",encounter=encounter,seq=seq,command="gather",target="veio-bosque")
        for _ in range(12):
            input_(command="gather",target="veio-bosque")
        self.assertEqual(self.official()["materiais"]["mana"],2)
        self.assertEqual(self.official()["marcosExpedicao"],["veio-bosque"])
        input_(command="leave")
        state = self.send("start",type="expedicao",route="bosque",rank=0)
        self.assertFalse(any(p.get("target")=="veio-bosque" for p in state["passages"]))
        self.assertEqual(original.execute("PRAGMA integrity_check").fetchone()[0],"ok")

    def test_field_contract_and_report_use_only_certified_expedition_results(self):
        self.change("migrate")
        self.change("certified",command="acceptContract",contract="mineracao")
        self.change("certified",code=422,command="claimContract",contract="mineracao",
                    amostrasColetadas=999,nucleosExtraidos=999)
        state = self.send("start",type="expedicao",route="bosque",rank=0)
        with self.db:
            row = self.db.execute("SELECT body FROM world_instances").fetchone()
            fight = json.loads(row["body"])
            fight.update(x=518,y=468,enemies=[])
            self.db.execute("UPDATE world_instances SET body=?",(json.dumps(fight),))
        for seq in range(1,12):
            self.clock += 125
            state = self.send("input",encounter=state["id"],seq=seq,
                              command="gather",target="veio-bosque")
        self.change("certified",code=422,command="claimContract",contract="mineracao")
        self.assertTrue(self.official()["contratosVisiveis"]["mineracao"]["claim"])
        with self.db:
            row = self.db.execute("SELECT body FROM world_instances").fetchone()
            fight = json.loads(row["body"])
            # Three previously collected mission markers and the return point.
            fight.update(x=600,y=745,gathered=["veio-bosque","monumento","ervas","bau"])
            self.db.execute("UPDATE world_instances SET body=?",(json.dumps(fight),))
        self.clock += 125
        state = self.send("input",encounter=state["id"],seq=12,command="expeditionReturn")
        self.assertEqual(state["state"],"vitória")
        self.assertTrue(self.official()["relatosExpedicao"]["bosque"])
        self.assertEqual(self.official()["eventosOficiais"].count("expedicao:bosque"),1)
        self.assertTrue(self.official()["descobertaBosque"])
        before = self.official()["cristais"]
        self.change("certified",command="claimContract",contract="mineracao")
        self.change("certified",code=422,command="claimContract",contract="mineracao")
        self.assertEqual(self.official()["cristais"],before+35)

    def test_unified_forge_persists_recipes_and_rejects_duplicate_or_protected_items(self):
        from unittest.mock import patch

        self.change("migrate")
        revision, state, last = campaign.load(self.db,1)
        register = state["registers"][0]
        item = certified_items.issue(0,"teste")
        item["up"] = 12
        register.update(cristais=2500,materiais={"mana":6,"essencia":6,"fragmento":30,"rubi":6})
        register.setdefault("itens",[]).append(item)
        key = item["id"]
        with self.db:
            campaign.save_campaign(self.db,1,revision,json.dumps(state),last)
        with patch("server.certified_items.SystemRandom") as random:
            random.return_value.random.return_value = .99
            operation, _ = self.change("certified",command="forge",item=key,price=0,up=15)
            self.assertEqual(self.official()["ultimaForja"],{"item":key,"sucesso":False,"nivel":12})
            with self.db:
                self.assertEqual(campaign.mutate(self.db,1,operation)[0],200)
            self.assertEqual(self.official()["materiais"]["fragmento"],27)
            self.assertEqual(self.official()["cristais"],2110)
            self.assertEqual(self.official()["itens"][0]["falhas"],1)
            random.return_value.random.return_value = .01
            for _ in range(3):
                self.change("certified",command="forge",item=key)
        self.assertEqual(self.official()["itens"][0]["up"],15)
        self.change("certified",code=422,command="forge",item=key)
        self.change("certified",command="imbue",item=key,property="guarda")
        self.change("certified",command="gem",item=key,gem="rubi")
        self.change("certified",command="equip",item=key)
        self.assertEqual(self.official()["combate"]["defense"],5)
        self.change("certified",code=422,command="recycle",item=key)

        self.change("certified",command="purchase",product="fragmento")
        revision, state, last = campaign.load(self.db,1)
        candidate = certified_items.issue(0,"teste")
        with self.db:
            state["registers"][0]["itens"].append(candidate)
            campaign.save_campaign(self.db,1,revision,json.dumps(state),last)
        key = candidate["id"]
        self.change("certified",command="protect",item=key,enabled=True)
        self.change("certified",code=422,command="recycle",item=key)
        self.change("certified",command="protect",item=key,enabled=False)
        before = self.official()["materiais"]["fragmento"]
        self.change("certified",command="recycle",item=key)
        self.change("certified",code=422,command="recycle",item=key)
        self.assertEqual(self.official()["materiais"]["fragmento"],before+1)

    def test_victory_and_loot_settle_once_then_forge_and_vault_keep_identity(self):
        ended = self.win()
        self.assertEqual(self.official()["cristais"],42)
        self.assertEqual(self.send("input",**self.last)["state"],"vitória")
        self.assertEqual(self.send("resume")["id"],ended["id"])
        official = self.official()
        self.assertEqual(official["cristais"],42)
        self.assertEqual(official["vitorias"][0],1)
        self.assertEqual(official["pontos"],3)
        item = official["itens"][0]
        identity = item["id"]
        self.assertEqual((item["origin"],item["up"]),(ended["id"],0))
        self.change("certified",422,command="buy")
        self.change("certified",command="bankMaterial",material="essencia")
        self.change("certified",422,command="bankMaterial",material="essencia")
        self.change("certified",command="takeMaterial",material="essencia")
        operation, _ = self.change("certified", command="forge", item=identity, up=15)
        self.change("certified", command="attribute", attribute="vigor")
        operation["revision"] = campaign.snapshot(self.db,1)["revision"]
        with self.db:
            status,_ = campaign.mutate(self.db,1,operation)
        self.assertEqual(status,200)
        self.assertEqual(self.official()["itens"][0]["up"],1)
        self.change("certified",command="deposit",item=identity)
        self.change("certified",422,command="deposit",item=identity)
        self.assertEqual(campaign.snapshot(self.db,2)["certifiedVault"],[])
        self.change("certified",command="withdraw",item=identity)
        self.change("certified",command="deposit",item=identity,vault="personal")
        self.change("certified",422,command="withdraw",item=identity)
        self.change("certified",command="withdraw",item=identity,vault="personal")
        self.assertEqual(self.official()["itens"][0]["up"],1)
        self.change("certified",command="title",title="Primeira Vigília")
        self.change("certified",422,command="title",title="Testemunha do Limiar")
        snapshot = campaign.snapshot(self.db,1)
        self.assertEqual(snapshot["characters"][0]["cristaisMana"],999999)
        self.assertEqual(snapshot["vault"]["items"],[])
        self.assertEqual(self.db.execute("PRAGMA quick_check").fetchone()[0],"ok")

    def test_expired_encounter_and_red_seal(self):
        record = self.official()
        record["rank"] = 2
        fight = world.start(record,{"rank":2,"type":"vermelha"},self.clock)
        world.advance(fight,{"seq":1,"command":"leave"},self.clock+100)
        self.assertEqual(fight["state"],"active")
        world.advance(fight,{"seq":2},self.clock+world.DURATION)
        self.assertEqual(fight["state"],"expirada")
        state = self.send("start",rank=0)
        self.clock += world.DURATION
        self.assertEqual(self.send("input",encounter=state["id"],seq=1)["state"],"expirada")
        self.assertEqual(self.official()["cristais"],0)

    def test_unified_migration_archives_original_and_rejects_legacy_progress(self):
        self.change("migrate")
        _, archived = self.change("migrationArchive")
        self.assertEqual(archived["archive"]["personagemOriginal"]["lv"],99)
        self.assertEqual(archived["archive"]["personagemOriginal"]["cristaisMana"],999999)
        self.change("migrationArchive",404,account=2)
        self.change("save", character={**self.character,"cfg":{"hudEscala":0.8},"xp":999999})
        self.change("registry",422,command="enter")
        self.change("transfer",422)
        self.change("migrate")
        self.assertEqual(self.change("migrationArchive")[1],archived)
        view = campaign.snapshot(self.db,1)["characters"][0]
        self.assertEqual((view["rankOficial"],view["lv"],view["xp"],view["cristaisMana"]),(0,1,0,0))
        self.assertEqual(view["cfg"],{"hudEscala":0.8})
        self.send("start",422,type="guilda",rank=5)
        training = self.send("start",type="treino",rank=0)
        self.clock += 125
        self.send("input",encounter=training["id"],seq=1,command="leave")
        ended = self.win()
        self.send("input",**self.last)
        view = campaign.snapshot(self.db,1)["characters"][0]
        self.assertEqual(view["cristaisMana"],42)
        self.assertEqual(view["lv"],view["registroOficial"]["nivel"])
        self.assertEqual(view["xp"],view["registroOficial"]["xp"])
        self.assertEqual((view["bag"][0]["origin"],view["bag"][0]["up"]),(ended["id"],0))
        self.assertEqual(self.db.execute("PRAGMA quick_check").fetchone()[0],"ok")

    def test_unified_class_skills_enforce_mana_level_and_cooldown(self):
        for classe in world.PROFILES:
            with self.subTest(classe=classe):
                register = self.official()
                register.update(migration=1,classe=classe,despertar=1)
                fight = world.start(register,{"rank":0,"type":"comum"},self.clock)
                mob = fight["enemies"][0]
                mob["y"] = fight["y"]-60
                mana = fight["mana"]
                for action in ("meteoro","skill"):
                    world.command(fight,action,None,self.clock,None)
                    self.assertEqual(fight["mana"],mana)
                world.advance(fight,{"seq":1,"command":"suprema","mana":9999},self.clock)
                self.assertEqual(fight["mana"],mana-40)
                self.assertEqual(fight["event"]["action"],"suprema")
                if classe=="arqueiro":
                    self.assertTrue(fight["projectiles"])
                    self.assertEqual(fight["event"]["damage"],0)
                    world.tick_projectiles(fight,max(shot["arrives"] for shot in fight["projectiles"]))
                    self.assertTrue(any(hit["damage"]>0 for hit in fight["impacts"]))
                else:
                    self.assertEqual(fight["event"]["damage"]>0,classe!="guardiao")
                fight["mana"] = mana
                world.advance(fight,{"seq":2,"command":"suprema","cooldown":0},self.clock+700)
                self.assertEqual(fight["event"]["seq"],1)

    def test_certified_training_rewards_valid_reactions_once_without_experience(self):
        self.change("migrate")

        def train():
            state = self.send("start",type="treino",rank=0)
            with self.db:
                row = self.db.execute("SELECT body FROM world_instances").fetchone()
                fight = json.loads(row["body"])
                target = fight["enemies"][0]
                fight.update(x=target["x"]+34,y=target["y"])
                self.db.execute("UPDATE world_instances SET body=?",(json.dumps(fight),))
            for seq in range(1,245):
                self.clock += 125
                warning = state.get("hazard")
                guard = warning and 0<warning["impact"]-self.clock<=450
                state = self.send("input",encounter=state["id"],seq=seq,
                                  command="guard" if guard else "attack",
                                  reactions=99,contacts=999)
                if state["state"]!="active":
                    break
            self.assertEqual(state["state"],"treino")
            self.assertGreaterEqual(state["reactions"],2)
            self.assertGreaterEqual(state["contacts"],8)

        train()
        official = self.official()
        self.assertEqual(official["cristais"],25)
        self.assertEqual(official["proficienciaArmas"]["desarmado"],5)
        self.assertEqual(official["xp"],0)
        train()
        self.assertEqual(self.official()["proficienciaArmas"]["desarmado"],5)
        self.assertEqual(self.official()["cristais"],25)

    def test_ranged_attack_uses_server_flight_time_and_can_miss(self):
        register = self.official()
        register.update(migration=1,classe="arqueiro")
        fight = world.start(register,{"rank":0,"type":"comum"},self.clock)
        target = fight["enemies"][0]
        target.update(x=fight["x"],y=fight["y"]-110)
        original = target["vida"]
        world.advance(fight,{"seq":1,"command":"attack","target":target["id"],"damage":99999},self.clock)
        self.assertEqual(target["vida"],original)
        shot = fight["projectiles"][0]
        restored = json.loads(json.dumps(fight))
        world.tick_projectiles(restored,shot["arrives"]-1)
        self.assertEqual(restored["enemies"][0]["vida"],original)
        world.tick_projectiles(restored,shot["arrives"])
        self.assertLess(restored["enemies"][0]["vida"],original)
        world.tick_projectiles(fight,shot["arrives"]-1)
        target["x"] += 65
        world.tick_projectiles(fight,shot["arrives"])
        self.assertEqual(target["vida"],original)
        self.assertEqual(fight["impacts"][0]["damage"],0)

    def test_unified_restart_restores_migration_and_live_instance(self):
        self.change("migrate")
        started = self.send("start",rank=0)
        self.clock += 125
        saved = self.send("input",encounter=started["id"],seq=1,x=1)
        self.db.close()
        self.db = sqlite3.connect(self.path)
        self.db.row_factory = sqlite3.Row
        self.addCleanup(self.db.close)
        resumed = self.send("resume")
        self.assertEqual((resumed["id"],resumed["seq"],resumed["x"]),(saved["id"],1,saved["x"]))
        self.assertEqual(self.official()["migration"],1)
        self.assertEqual(self.change("migrationArchive")[1]["archive"]["personagemOriginal"]["lv"],99)

    def test_migrated_routes_use_original_arena_and_on_foot_entry(self):
        register = self.official()
        register.update(migration=1,rank=6,nivel=30,despertar=1,convocacoes={"nharok":True,"vortharys":True})
        routes = [({"rank":rank},arena) for rank,arena in enumerate(world.ROUTES["fendas"][:7])]
        routes.extend(({"type":kind,"route":identity},arena)
                      for kind, group in (("expedicao","expedicoes"),("maritima","ilhas"))
                      for identity,arena in world.ROUTES[group].items())
        for action,arena in routes:
            with self.subTest(action=action):
                fight = world.start(register,action,self.clock)
                self.assertEqual(fight["room"],arena or world.ROUTES["cripta"])
                self.assertTrue(world.floor(fight["room"],fight["x"],fight["y"]))
                boss = next(mob for mob in fight["enemies"] if mob["chefe"])
                self.assertTrue(world.floor(fight["room"],boss["x"],boss["y"]))
                if "rank" in action:
                    self.assertEqual(boss["nome"],world.ROUTE_BOSSES[action["rank"]][0])

    def test_official_weapon_and_primary_attributes_change_combat_profile(self):
        register = self.official()
        register.update(migration=1,classe="arqueiro")
        initial = world.combat_profile(register)
        register.update(atributos={"agil":10},equipado="weapon",
                        itens=[{"id":"weapon","armaTipo":"arco","tier":1,"up":0}])
        altered = world.combat_profile(register)
        self.assertLess(altered["cadence"],initial["cadence"])
        self.assertGreater(altered["reach"],initial["reach"])
        self.assertGreater(altered["power"],initial["power"])
        register.update(classe="mago",atributos={"espirito":10},
                        itens=[{"id":"weapon","armaTipo":"cajado","tier":1,"up":0}])
        mage = world.combat_profile(register)
        self.assertGreater(mage["mana"],altered["mana"])
        self.assertGreater(mage["arcane"],altered["arcane"])

    def test_guild_mandate_requires_membership_and_unpaid_day(self):
        register = self.official()
        register.update(migration=1,rank=5,nivel=20)
        data = {"type":"guilda","rank":5}
        with self.assertRaises(ValueError):
            world.start(register,data,self.clock)
        self.assertEqual(world.start(register,data,self.clock,guild_member=True)["type"],"guilda")
        register["mandatoDia"] = self.clock//world.DAY
        with self.assertRaises(ValueError):
            world.start(register,data,self.clock,guild_member=True)
        self.assertEqual(world.start(register,data,self.clock+world.DAY,guild_member=True)["type"],"guilda")

    def test_group_shares_enemies_and_settles_only_participating_slots(self):
        self.db.execute("INSERT INTO accounts VALUES (3)")
        self.db.commit()
        for account in (1,2,3):
            if account!=1:
                self.change("save",account=account,character={**self.character,"classe":"arqueiro"})
            self.change("migrate",account=account)

        def call(action, account=1, expected=200, **kwargs):
            with self.db:
                status, result = campaign.mutate_world(
                    self.db,account,dict(action=action,slot=0,**kwargs),self.clock)
            self.assertEqual(status,expected,result)
            return result

        created = call("partyCreate")["party"]
        token = call("partyInvite")["invite"]
        call("partyJoin",account=2,code=token)
        call("partyJoin",account=3,code=token)
        call("partyStart",account=2,expected=422,rank=0)
        group = call("partyStart",rank=0)["world"]
        fight_id = group["id"]
        call("partyInvite",expected=422)
        self.change("certified",422,account=2,command="purchase",product="pocao")
        with self.db:
            self.db.execute("INSERT INTO accounts VALUES (4)")
        call("input",account=4,expected=409,encounter=fight_id,seq=1)
        self.assertEqual(call("resume",account=2)["world"]["id"],fight_id)
        call("input",account=2,expected=422,encounter=fight_id,seq=1,x=1000)
        for _ in range(240):
            if group["state"]!="active":
                break
            self.clock += 125
            for account in (1,2):
                group = call("resume",account=account)["world"]
                if group["state"]!="active":
                    break
                mob = min(group["enemies"],key=lambda m:(m["x"]-group["x"])**2+(m["y"]-group["y"])**2)
                dx,dy = mob["x"]-group["x"],mob["y"]-group["y"]
                step = lambda delta:(1 if delta>0 else -1) if abs(delta)>38 else 0
                action = "onda" if group["mana"]>=16 and not group["cooldowns"]["onda"] and dx*dx+dy*dy<110**2 else "attack"
                group = call("input",account=account,encounter=fight_id,seq=group["seq"]+1,
                             x=step(dx),y=step(dy),command=action)["world"]
                if group["state"]!="active":
                    break
        self.assertEqual(group["state"],"vitória")
        self.assertEqual(call("input",encounter=fight_id,seq=1)["world"]["state"],"vitória")
        for account in (1,2,3):
            record = campaign.snapshot(self.db,account)["characters"][0]["registroOficial"]
            self.assertEqual(record["cristais"],42 if account<3 else 0)
            self.assertEqual(record["historico"][0]["resultado"],"vitória" if account<3 else "sem participação")
        self.assertEqual(call("partyLeave")["party"],None)
        self.assertEqual(call("partyStatus",account=2)["party"]["id"],created["id"])

    def test_official_army_only_summons_owned_entities_and_enforces_mana_and_limit(self):
        register = self.official()
        register.update(migration=1,despertar=1,nivel=30,atributos={"espirito":30,"forca":30},
                        vestigio=2,creditosSistema=20)
        self.assertEqual(summons.roster(register)["varkel"]["grade"],2)
        won = world.start(register,{"rank":0},self.clock)
        summons.mark_echo(register,won)
        echo = register["ecosEntidades"]["ossario"]
        class Draw:
            def random(self):
                return 0
        data = {"command":"extractEntity","entity":"ossario","encounter":echo["encounter"]}
        summons.manage(register,data,Draw(),world.combat_profile(register))
        with self.assertRaises(ValueError):
            summons.manage(register,data,Draw(),world.combat_profile(register))
        summons.manage(register,{"command":"evolveEntity","entity":"ossario"},Draw(),{})
        summons.manage(register,{"command":"nameEntity","entity":"ossario","name":"Farol"},Draw(),{})
        fight = world.start(register,{"rank":0},self.clock)
        self.assertEqual(fight["summonLimit"],3)
        mana = fight["mana"]
        world.command(fight,"summon","gorum",self.clock,None)
        self.assertEqual(fight["mana"],mana)
        world.command(fight,"summon","ossario",self.clock,None)
        world.command(fight,"summon","varkel",self.clock,None)
        self.assertEqual(fight["mana"],mana-45)
        self.assertEqual(fight["activeSummons"]["ossario"]["nome"],"Farol")
        world.command(fight,"dismiss","ossario",self.clock,None)
        world.command(fight,"summon","ossario",self.clock+100,None)
        self.assertNotIn("ossario",fight["activeSummons"])
        self.assertEqual(register["creditosSistema"],16)
        target = fight["enemies"][0]
        target.update(x=fight["x"],y=fight["y"]-20)
        life = target["vida"]
        world.tick_summon(fight,self.clock+800)
        self.assertLess(target["vida"],life)

    def test_story_key_and_contracts_advance_from_verified_results(self):
        register = self.official()
        register.update(migration=1,rank=1)
        with self.assertRaises(ValueError):
            world.start(register,{"rank":1,"type":"dupla"},self.clock)
        self.change("migrate")
        self.change("certified",command="acceptContract",contract="solo")
        for iteration in range(4):
            self.win()
            if iteration==1:
                self.assertEqual(self.official()["chavesOficiais"],{"dupla":1})
            if iteration==2:
                self.change("certified",422,command="claimContract",contract="solo")
        self.change("certified",command="claimContract",contract="solo")
        self.change("certified",422,command="claimContract",contract="solo")
        self.assertEqual(self.official()["cristais"],4*42+45)
        official = self.official()
        self.assertEqual(official["merito"],5)
        official["rank"] = 1
        double = world.start(official,{"rank":1,"type":"dupla"},self.clock)
        journey.finish(official,double,self.clock//1000)
        self.assertEqual(official["capitulo"],4)
        self.assertEqual(official["chavesOficiais"]["dupla"],0)

    def test_raid_npcs_require_guild_and_eligible_maritime_destination(self):
        register = self.official()
        register.update(migration=1,rank=4,nivel=29,convocacoes={"nharok":True})
        args = {"type":"maritima","route":"nharok","formation":"raid"}
        with self.assertRaises(ValueError):
            world.start(register,args,self.clock)
        fight = world.start(register,args,self.clock,guild_member=True)
        self.assertEqual(len(fight["companions"]),6)
        self.assertEqual(fight["enemies"][0]["max"],round(740*1.34))
        with self.assertRaises(ValueError):
            world.start(register,{"rank":0,"companions":["Rovan","Rovan"]},self.clock)

    def test_high_rank_portals_and_rupture_validate_their_own_unlocks(self):
        register = self.official()
        register.update(migration=1,rank=6,nivel=32,despertar=1)
        with self.assertRaises(ValueError):
            world.start(register,{"rank":8},self.clock)
        temple = world.start(register,{"rank":7},self.clock)
        temple["state"] = "vitória"
        campaign.settle_world(register,temple,self.clock)
        self.assertEqual(register["rank"],6)
        self.assertEqual(register["vitoriasAvancadas"]["7"],1)
        self.assertEqual(world.start(register,{"rank":8},self.clock)["room"]["arte"],"forja")
        opened = (self.clock//480000//3*3+2)*480000
        with self.assertRaises(ValueError):
            world.start(register,{"type":"ruptura"},opened-1)
        breach = world.start(register,{"type":"ruptura","rank":0},opened)
        self.assertEqual((breach["rank"],breach["room"]["arte"],len(breach["enemies"])),(2,"cidade",4))
        breach["phase"] = 2
        world.wave(breach)
        self.assertEqual(breach["enemies"][0]["nome"],"Arauto da Brecha")
        breach["state"] = "vitória"
        campaign.settle_world(register,breach,opened)
        self.assertEqual(register["rupturasContidas"],1)
        with self.assertRaises(ValueError):
            world.start(register,{"type":"ruptura"},opened+2)

    def test_presidential_call_validates_island_and_loss_uses_verified_encounter(self):
        register = self.official()
        register.update(migration=1,rank=4,nivel=30,xp=150,pontos=3)
        character = self.character
        with self.assertRaises(ValueError):
            world.start(register,{"type":"maritima","route":"nharok"},self.clock)
        with self.assertRaises(ValueError):
            journey.manage(register,character,{"command":"authorizeVoyage","island":"vortharys"})
        journey.manage(register,character,{"command":"authorizeVoyage","island":"nharok"})
        voyage = world.start(register,{"type":"maritima","route":"nharok"},self.clock)
        voyage["state"] = "retirada"
        self.assertEqual(journey.voyage_loss(register,voyage,self.clock//1000),0)
        voyage["state"] = "derrota"
        self.assertGreater(journey.voyage_loss(register,voyage,self.clock//1000),0)
        self.assertEqual(register["nivel"],29)

    def test_cleric_support_heals_nearby_live_members_only(self):
        register = self.official()
        register.update(migration=1,classe="clerigo",nivel=3)
        caster = world.start(register,{"rank":0},self.clock)
        ally = {**caster,"x":caster["x"]+30,"vida":45}
        distant = {**caster,"x":caster["x"]+200,"vida":45}
        dead = {**caster,"x":caster["x"]-20,"vida":0}
        before = caster["mana"]
        world.command(caster,"cura",None,self.clock,None,[ally,distant,dead])
        self.assertEqual(caster["mana"],before-22)
        self.assertGreater(ally["vida"],45)
        self.assertEqual(distant["vida"],45)
        self.assertEqual(dead["vida"],0)
        self.assertEqual(caster["contribution"],ally["vida"]-45)

    def test_trials_charge_once_and_survival_requires_active_play(self):
        register = self.official()
        register.update(migration=1,capitulo=3,nivel=7,despertar=1,creditosSistema=15)
        register["vitorias"][0] = 3
        journey.manage(register,self.character,{"command":"purchaseTrialKey"})
        vigilia = world.start(register,{"type":"prova","route":"vigilia"},self.clock)
        journey.begin_trial(register,vigilia)
        self.assertEqual(register["creditosSistema"],8)
        self.assertEqual(register["chavesOficiais"]["vigilia"],0)
        vigilia["enemies"] = []
        world.advance(vigilia,{"seq":1},self.clock+90000)
        self.assertEqual(vigilia["state"],"active")
        self.assertGreater(vigilia["trial"]["remaining"],44000)
        world.advance(vigilia,{"seq":2,"command":"leave"},self.clock+90125)
        campaign.settle_world(register,vigilia,self.clock+90125)
        self.assertTrue(register["compensacao"])
        self.assertEqual(register["creditosSistema"],8)
        self.assertEqual(register["cristais"],0)
        nova = world.start(register,{"type":"prova","route":"classe","trialClass":"mago"},self.clock)
        journey.begin_trial(register,nova)
        nova["state"] = "vitória"
        campaign.settle_world(register,nova,self.clock+90250)
        self.assertEqual(register["classe"],"mago")
        self.assertEqual(register["creditosSistema"],8)
        self.assertFalse(register["compensacao"])

    def test_two_group_raid_locks_roster_and_settles_each_eligible_player_once(self):
        def request(actor, action, expected=200, **data):
            with self.db:
                status,result = campaign.mutate_world(self.db,actor,dict(action=action,slot=0,**data),self.clock)
            self.assertEqual(status,expected,result)
            return result

        self.db.execute("PRAGMA foreign_keys=ON")
        with self.db:
            self.db.executemany("INSERT INTO accounts VALUES (?)",((3,),(4,),(5,)))
        for account in range(1,6):
            if account!=1:
                self.change("save",account=account,character={**self.character,"nome":f"Veyr {account}"})
            self.change("migrate",account=account)
            revision,saved,last = campaign.load(self.db,account)
            saved["registers"][0].update(nivel=12,rank=1,convocacoes={"nharok":True})
            with self.db:
                campaign.save_campaign(self.db,account,revision,json.dumps(saved),last)
        for leader,member in ((1,2),(3,4)):
            request(leader,"partyCreate")
            code = request(leader,"partyInvite")["invite"]
            request(member,"partyJoin",code=code)
        request(1,"raidCreate")
        invite = request(1,"raidInvite")["raidInvite"]
        request(3,"raidJoin",code=invite)
        request(2,"raidReady",422,ready=True)
        request(1,"raidStart",422,route="nharok")
        request(1,"raidReady",ready=True)
        request(3,"raidReady",ready=True)
        request(4,"raidChat",message="Prontos no ancoradouro")
        self.assertEqual(request(2,"raidMessages")["raidMessages"][0]["body"],"Prontos no ancoradouro")
        request(5,"raidMessages",422)
        joining = request(3,"partyInvite")["invite"]
        fight = request(1,"raidStart",route="nharok")["world"]
        self.assertTrue(fight["raid"])
        self.assertEqual(len(fight["party"]),3)
        self.assertEqual(request(4,"resume")["world"]["id"],fight["id"])
        request(3,"raidLeave",422)
        request(5,"partyJoin",422,code=joining)

        identity = self.db.execute("SELECT leader FROM raids").fetchone()[0]
        arena = json.loads(self.db.execute("SELECT arena FROM parties WHERE id=?",(identity,)).fetchone()[0])
        arena["voyage"]["stage"] = "shore"
        for mob in arena["enemies"]:
            mob["vida"] = 0
        for position,player in enumerate(arena["players"].values()):
            player.update(x=600,y=722,contribution=28 if position<3 else 0)
        with self.db:
            self.db.execute("UPDATE parties SET arena=? WHERE id=?",(json.dumps(arena),identity))
        last = {"encounter":fight["id"],"seq":1,"command":"sail"}
        self.assertEqual(request(3,"input",**last)["world"]["state"],"vitória")
        self.assertEqual(request(3,"input",**last)["world"]["state"],"vitória")
        for account in (1,2,3,4):
            slot = campaign.snapshot(self.db,account)["characters"][0]["registroOficial"]
            if account<4:
                self.assertEqual(slot["ilhasConcluidas"].get("nharok"),1)
            else:
                self.assertEqual(slot["cristais"],0)
        self.assertEqual(self.db.execute("PRAGMA quick_check").fetchone()[0],"ok")

        request(1,"raidReady",ready=True)
        request(3,"raidReady",ready=True)
        expired = request(1,"raidStart",route="nharok")["world"]
        self.clock = expired["deadline"]+1
        # Readiness after a period of inactivity must close the old encounter first.
        request(1,"raidReady",ready=True)
        request(3,"raidReady",ready=True)
        replacement = request(1,"raidStart",route="nharok")["world"]
        self.assertNotEqual(replacement["id"],expired["id"])
        for account in (1,2,3,4):
            official = campaign.snapshot(self.db,account)["characters"][0]["registroOficial"]
            results = [row["resultado"] for row in official["historico"] if row["id"]==expired["id"]]
            self.assertEqual(results,["expirada"])

    def test_cave_passages_trap_and_unique_relic(self):
        register = self.official()
        register.update(migration=1,nivel=20,rank=1,convocacoes={"nharok":True},despertar=1)
        fight = world.start(register,{"type":"maritima","route":"nharok"},self.clock)
        self.assertEqual(world.voyage_points(fight),[])
        for mob in fight["enemies"]:
            mob["vida"] = 0
        world.advance(fight,{"seq":1},self.clock+100)
        portal = next(p for p in world.voyage_points(fight) if p["action"]=="cave")
        world.advance(fight,{"seq":2,"command":"cave"},self.clock+200)
        self.assertEqual(fight["room"]["arte"],"nharok")
        fight.update(x=portal["x"],y=portal["y"])
        world.advance(fight,{"seq":3,"command":"cave"},self.clock+300)
        self.assertEqual(fight["room"]["arte"],"caverna-nharok")
        fight.update(x=605,y=485)
        life = fight["vida"]
        world.cave_hazard(fight,fight,(self.clock//6000+1)*6000)
        self.assertLess(fight["vida"],life)
        for sequence in (4,5):
            for mob in fight["enemies"]:
                mob["vida"] = 0
            world.advance(fight,{"seq":sequence},self.clock+sequence*100)
        relic = next(p for p in world.voyage_points(fight) if p["action"]=="relic")
        fight.update(x=relic["x"],y=relic["y"])
        world.advance(fight,{"seq":6,"command":"relic"},self.clock+600)
        fight.update(x=600,y=709)
        world.advance(fight,{"seq":7,"command":"shore"},self.clock+700)
        self.assertEqual(fight["room"]["arte"],"nharok")
        self.assertNotIn("cave",[p["action"] for p in world.voyage_points(fight)])
        fight.update(x=600,y=722)
        world.advance(fight,{"seq":8,"command":"sail"},self.clock+800)
        self.assertEqual(fight["state"],"vitória")
        class NoRandomDrop:
            def random(self):
                return 1
        loot = certified_items.exclusive_reward(register,fight,NoRandomDrop())
        self.assertEqual((loot["modelo"],loot["up"],loot["origin"]),("peito-nharok",0,fight["id"]))
        self.assertIsNone(certified_items.exclusive_reward(register,fight,NoRandomDrop()))

    def test_official_patrol_hides_result_and_claims_server_reward_once(self):
        self.change("migrate")
        self.change("certified",422,command="dispatchPatrol",region=0,task=0,team=["Kael","Kael"])
        self.change("certified",422,command="dispatchPatrol",region=5,task=10,team=["Kael"])
        _, answer = self.change("certified",command="dispatchPatrol",region=0,task=2,team=["Rovan"])
        active = answer["characters"][0]["registroOficial"]["patrulhaAtiva"]
        self.assertNotIn("resultado",active)
        self.assertNotIn("money",active)
        self.change("certified",422,command="claimPatrol",patrol=active["id"])
        revision,saved,last = campaign.load(self.db,1)
        stored = saved["registers"][0]["patrulhaAtiva"]
        stored.update(fim=0,resultado="Concluída")
        with self.db:
            campaign.save_campaign(self.db,1,revision,json.dumps(saved),last)
        self.change("certified",command="claimPatrol",patrol=active["id"],money=99999)
        self.change("certified",422,command="claimPatrol",patrol=active["id"])
        self.assertEqual(self.official()["cristais"],15)
        self.assertEqual(self.official()["materiais"]["fragmento"],4)
        self.change("certified",command="archiveDiscovery",discovery="campo")
        self.change("certified",422,command="archiveDiscovery",discovery="campo")
        self.change("certified",command="issueCredential",credential="inteligencia")
        self.assertEqual(self.official()["credenciais"],["inteligencia"])

    def test_official_market_uses_catalogue_and_return_stone_spends_once(self):
        self.change("migrate")
        revision,saved,last = campaign.load(self.db,1)
        saved["registers"][0].update(nivel=8,cristais=1000)
        with self.db:
            campaign.save_campaign(self.db,1,revision,json.dumps(saved),last)
        self.change("certified",command="purchase",product="retorno",price=0)
        self.assertEqual(self.official()["cristais"],945)
        self.change("certified",command="purchase",product="peito-kaelthor")
        self.assertEqual(self.official()["itens"][0]["modelo"],"peito-kaelthor")
        self.assertEqual(self.official()["itens"][0]["up"],0)
        self.change("certified",command="purchase",product="retorno")
        self.change("certified",command="purchase",product="retorno")
        self.change("certified",422,command="purchase",product="retorno")
        fight = self.send("start",rank=0)
        self.assertEqual(fight["returnStones"],3)
        package = {"encounter":fight["id"],"seq":1,"command":"returnStone"}
        self.clock += 125
        self.assertEqual(self.send("input",**package)["state"],"retirada")
        self.assertEqual(self.send("input",**package)["state"],"retirada")
        self.assertEqual(self.official()["materiais"]["retorno"],2)

    def test_daily_field_objective_and_mastery_use_authoritative_progress(self):
        self.change("migrate")
        self.change("certified",422,command="claimFieldQuest",objective="fendas")
        self.win()
        self.change("certified",command="claimFieldQuest",objective="fendas")
        self.change("certified",422,command="claimFieldQuest",objective="fendas")
        self.assertEqual(self.official()["cristais"],92)
        register = self.official()
        register.update(especializacao="guerreiro",nivel=8,creditosSistema=20,
                        dominioHabilidades={"onda":19})
        fight = world.start(register,{"rank":0},self.clock)
        self.assertFalse(fight["abilities"]["tecnica"]["available"])
        self.assertEqual(fight["abilities"]["onda"]["cooldown"],7800)
        boss = fight["enemies"][0]
        boss.update(x=fight["x"],y=fight["y"]-55)
        class FixedDraw:
            def randrange(self, bound):
                return bound-1
        world.command(fight,"onda",None,self.clock,FixedDraw())
        self.assertEqual(register["dominioHabilidades"]["onda"],19)
        world.gain_practice(register,fight)
        self.assertEqual(register["dominioHabilidades"]["onda"],20)
        for _ in range(2):
            certified_items.manage(register,[],{},{"command":"learnTalent"})
        rebuilt = world.start(register,{"rank":0},self.clock)
        self.assertEqual(rebuilt["abilities"]["tecnica"]["name"],"Cisma de Aço")
        self.assertTrue(rebuilt["abilities"]["tecnica"]["available"])
        self.assertEqual(register["creditosSistema"],11)

    def test_runic_aegis_unlocks_once_and_spends_authoritative_mana(self):
        register = self.official()
        register.update(migration=1,capitulo=2,materiais={"runa":2})
        certified_items.manage(register,[],{},{"command":"learnEgide"})
        with self.assertRaises(ValueError):
            certified_items.manage(register,[],{},{"command":"learnEgide"})
        self.assertEqual(register["materiais"]["runa"],1)
        fight = world.start(register,{"rank":0},self.clock)
        start = fight["mana"]
        world.command(fight,"egide",None,self.clock,None)
        self.assertEqual(fight["mana"],start-22)
        self.assertEqual(fight["evade"],self.clock+2800)
        fight["mana"] = start
        world.command(fight,"egide",None,self.clock+1000,None)
        self.assertEqual(fight["mana"],start)

    def test_variants_keep_special_rules_in_the_simulation(self):
        register = self.official()
        register.update(rank=3, despertar=self.clock//1000)
        secret = world.start(register,{"rank":3,"type":"secreta"},self.clock)
        self.assertEqual(secret["enemies"],[])
        world.advance(secret,{"seq":1,"x":1},self.clock+50)
        self.assertTrue(secret["seal"])
        secret.update(x=secret["seal"]["x"], y=secret["seal"]["y"])
        world.advance(secret,{"seq":2},self.clock+100)
        self.assertIsNone(secret["seal"])
        self.assertTrue(any(enemy["chefe"] for enemy in secret["enemies"]))
        double = world.start(register,{"rank":1,"type":"dupla"},self.clock)
        double["enemies"] = []
        world.advance(double,{"seq":1},self.clock+50)
        self.assertEqual(double["phase"],2)
        self.assertEqual(double["state"],"active")
        individual = world.start(register,{"rank":2,"type":"individual"},self.clock)
        self.assertEqual(len(individual["enemies"]),1)


if __name__ == "__main__":
    unittest.main()
