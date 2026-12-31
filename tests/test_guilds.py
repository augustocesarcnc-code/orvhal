import sqlite3
import unittest
from copy import deepcopy
from random import Random
from uuid import uuid4
from unittest.mock import patch

from server import campaign, guilds


class GuildTransaction(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("CREATE TABLE accounts(id INTEGER PRIMARY KEY); INSERT INTO accounts VALUES(1),(2);"
                              + campaign.SCHEMA)
        self.clock = 480 * 8 + 10
        self.roll = 1
        def decidir(personagem,pedido):
            fonte = Random()
            fonte.randrange = lambda _: self.roll
            return guilds.mutate_guild(personagem,pedido,self.clock,fonte)
        self.action = patch("server.campaign.mutate_guild", side_effect=decidir)
        self.action.start()
        self.addCleanup(self.action.stop)
        self.character = {"versao":2,"criado":1,"nome":"Selene","lv":49,"rankOficial":5,
                          "cristaisMana":1800,"tot":{"k":3600,"f":105,"por":{"4":16}},
                          "bag":[{"id":"L","slot":"arma","t":2,"up":10}],"eq":{}}

    def pedido(self, action, expected=200, account=1, **values):
        rev = campaign.snapshot(self.db, account)["revision"]
        request = dict(action=action, slot=0, revision=rev, operation=str(uuid4()), **values)
        with self.db:
            status, _ = campaign.mutate(self.db, account, request)
        self.assertEqual(status, expected, request)
        return request

    def command(self, command, expected=200, **values):
        return self.pedido("guild", expected, command=command, **values)

    def char(self, account=1):
        return campaign.snapshot(self.db, account)["characters"][0]

    def found(self, expected=200):
        self.command("found", expected, name="Trato de Veyr", emblem="ponte", sede="treino", specialty="Defesa")

    def test_server_ignores_injected_guild_and_checks_rank(self):
        invalid = {**self.character, "rankOficial":4,"guildaFundada":{"nome":"Inventada","tesouro":9999}}
        self.pedido("save", character=invalid)
        self.assertNotIn("guildaFundada", self.char())
        self.pedido("save", character={**invalid, "sistema":{"marcas":{"testemunha":True}}})
        self.assertNotIn("testemunha", self.char()["sistema"]["marcas"])
        self.found(422)
        self.pedido("save", character={**self.character, "tot":{"f":0}})
        self.found(422)
        self.pedido("save", character=deepcopy(self.character))
        self.found()
        self.assertEqual(self.char()["cristaisMana"],1500)
        self.assertEqual(self.char()["guildaFundada"]["nome"],"Trato de Veyr")
        self.pedido("save", character={**deepcopy(self.char()),"guildaFundada":{"nome":"Tentativa","tesouro":9999}})
        self.assertEqual(self.char()["guildaFundada"]["tesouro"],0)
        self.assertIsNone(self.char(2))

    def test_contract_settlement_and_replay(self):
        self.pedido("save", character=deepcopy(self.character))
        self.found()
        for _ in range(3):
            self.command("deposit")
        self.command("hire", member="Kael")
        self.command("hire", member="Maelis")
        self.command("role", member="Kael", role="Comandante de operações")
        self.command("team", team=["Kael","Kael"], expected=422)
        self.command("team", team=["Kael","Maelis"])
        self.command("outfit", member="Kael")
        transfer = self.command("dispatch", cycle=8)
        with self.db:
            status, _ = campaign.mutate(self.db,1,transfer)
        self.assertEqual(status,200)
        self.assertNotIn("resultado", self.char()["guildaFundada"]["ativos"][0])
        self.command("claim", contract=8, expected=422)
        self.command("dismiss", member="Kael", expected=422)
        saldo = self.char()["guildaFundada"]["tesouro"]
        self.clock += 500
        self.command("claim", contract=8)
        guild = self.char()["guildaFundada"]
        self.assertGreater(guild["tesouro"],saldo)
        self.assertEqual(guild["carreira"]["Kael"]["operações"],1)
        self.command("claim", contract=8, expected=422)
        self.assertEqual(self.char()["guildaFundada"]["tesouro"],guild["tesouro"])

    def test_autonomous_board_and_rescue(self):
        self.clock = 480 * 7 + 10
        board = guilds.board(self.clock)
        self.assertEqual(len(board["offers"]), 3)
        self.assertEqual(len({offer["id"] for offer in board["offers"]}),3)
        self.assertTrue(any(report["resultado"] for report in board["reports"]))
        self.pedido("save", character=deepcopy(self.character))
        self.found()
        for _ in range(4):
            self.command("deposit")
        for name in ("Kael","Maelis","Rovan"):
            self.command("hire", member=name)
        self.command("team", team=["Kael"])
        self.roll = 99
        self.command("dispatch", cycle=7)
        self.clock += 95
        self.command("claim", contract=7)
        rescue = self.char()["guildaFundada"]["resgate"]
        self.assertEqual(rescue["grupo"],["Kael"])
        self.command("dispatch", cycle=7, rescue=True, expected=422)
        self.command("team", team=["Maelis","Rovan"])
        self.roll = 1
        self.command("dispatch", cycle=7, rescue=True)
        self.clock += 120
        self.command("claim", contract=rescue["id"])
        guild = self.char()["guildaFundada"]
        self.assertIsNone(guild["resgate"])
        self.assertEqual(guild["carreira"]["Kael"]["indisponivel"],0)
        self.assertIn("Equipe desaparecida encontrada", " ".join(guild["registro"]))

    def test_emergency_has_own_contract(self):
        evento = self.clock*1000
        self.pedido("save", character={**deepcopy(self.character), "sistema":{"manifesto":True,"sigilos":5},
                                       "incursao":{"id":evento,"fase":"ruptura","indice":2}})
        self.found()
        for _ in range(3):
            self.command("deposit")
        for name in ("Kael","Maelis","Élia"):
            self.command("hire", member=name)
        self.command("team", team=["Kael","Maelis","Élia"])
        self.command("dispatch", cycle=8, emergency=True)
        self.clock += 200
        self.command("claim", contract=1_000_000_000+evento)
        self.command("dispatch", cycle=self.clock//480, emergency=True, expected=422)
        self.assertEqual(self.char()["sistema"]["sigilos"],7)
        self.assertTrue(self.char()["sistema"]["marcas"]["testemunha"])
        personagem = deepcopy(self.char())
        personagem["sistema"]["marcas"].clear()
        self.pedido("save", character=personagem)
        self.assertTrue(self.char()["sistema"]["marcas"]["testemunha"])
        self.assertNotIn("Sistema"," ".join(self.char()["guildaFundada"]["registro"]))


if __name__ == "__main__":
    unittest.main()
