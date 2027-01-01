import sqlite3
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from time import time_ns
from uuid import uuid4

from server import campaign, world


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
                self.assertEqual(fight["event"]["damage"]>0,classe!="guardiao")
                fight["mana"] = mana
                world.advance(fight,{"seq":2,"command":"suprema","cooldown":0},self.clock+700)
                self.assertEqual(fight["event"]["seq"],1)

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
        register.update(migration=1,rank=6,nivel=30,despertar=1)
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
