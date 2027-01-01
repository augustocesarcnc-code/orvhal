import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { request } from "playwright";

const seconds = Number(process.argv[2] ?? 1800);
assert.ok(Number.isSafeInteger(seconds) && seconds >= 1800, "Mínimo de 30 minutos.");
const temporary = await mkdtemp(join(tmpdir(),"orvhal-raid-"));
const database = join(temporary,"contas.sqlite3");
const clockRate = Number(spawnSync("getconf",["CLK_TCK"],{encoding:"utf8"}).stdout);
assert.ok(clockRate>0);
const players = [];
const latency = [0,25,60];
const password = "Raid-Veyr-ensaio-local";
let server;
let port;

async function start(previousPort = 0) {
  server = spawn("python3",["server/orvhal.py","--bind","127.0.0.1","--local-http",
    "--port",String(previousPort),"--database",database],{stdio:["ignore","pipe","ignore"]});
  port = await new Promise((resolve,reject)=>{
    server.once("error",reject);
    server.once("exit",code=>reject(new Error("Servidor encerrou com código "+code)));
    server.stdout.once("data", chunk=>{
      const found = /port (\d+)/.exec(chunk.toString());
      if (found) resolve(Number(found[1]));
      else reject(new Error("Porta ausente na saída do servidor."));
    });
  });
}

async function stop() {
  if (server && server.exitCode===null && server.signalCode===null) {
    server.kill();
    await once(server,"exit");
  }
}

async function api(client, endpoint, data) {
  const response = await client.post("/api/"+endpoint,{data,timeout:10000});
  assert.ok(response.ok(),await response.text());
  return response.json();
}

function world(player, action, data = {}) {
  return api(players[player],"world",{action,slot:0,...data});
}

async function processInfo() {
  const processPath = "/proc/"+server.pid;
  const status = await readFile(processPath+"/status","utf8");
  const contents = await readFile(processPath+"/stat","utf8");
  const stat = contents.slice(contents.lastIndexOf(")")+2).split(" ");
  return { rss:Number(/VmRSS:\s+(\d+)/.exec(status)[1]), ticks:Number(stat[11])+Number(stat[12]) };
}

async function connect() {
  return request.newContext({baseURL:"http://127.0.0.1:"+port});
}

async function formRaid() {
  for (let index=0;index<10;index++) {
    const client = await connect();
    players.push(client);
    await api(client,"register",{email:`remador${index}@example.test`,password});
    const character = {versao:2,criado:1,nome:`Remador ${index}`,classe:"arqueiro",
      lv:1,bag:[],eq:{},cristaisMana:0};
    await api(client,"campaign",{action:"save",revision:0,operation:crypto.randomUUID(),slot:0,character});
    await api(client,"campaign",{action:"migrate",revision:1,operation:crypto.randomUUID(),slot:0});
  }

  // Prepare high-rank profiles only in the isolated test database.
  // Everything following enrollment travels through the normal HTTP API.
  const setup = spawnSync("python3",["-c",`import json, sqlite3, sys
with sqlite3.connect(sys.argv[1]) as db:
    for owner,body in db.execute("SELECT account, content FROM campaigns").fetchall():
        state = json.loads(body)
        state["registers"][0].update(nivel=20, rank=1, despertar=1,
            atributos={"espirito":45,"forca":20,"vigor":400}, convocacoes={"nharok":True},
            entidades={"varkel":{"name":"","grade":2},"ossario":{"name":"","grade":1}})
        db.execute("UPDATE campaigns SET content=? WHERE account=?", (json.dumps(state),owner))
`,database]);
  assert.equal(setup.status,0,setup.stderr.toString());

  for (const leader of [0,5]) {
    await world(leader,"partyCreate");
    const {invite} = await world(leader,"partyInvite");
    for (let player=leader+1;player<leader+5;player++) await world(player,"partyJoin",{code:invite});
  }
  await world(0,"raidCreate");
  const {raidInvite} = await world(0,"raidInvite");
  await world(5,"raidJoin",{code:raidInvite});
}

async function exercise() {
  const samples = [];
  let cycles=0, restarts=0, maxSummons=0, maxPayload=0, maxRss=0, cpuTicks=0;
  const started = performance.now();
  while (performance.now()-started<seconds*1000) {
    await world(0,"raidReady",{ready:true});
    await world(5,"raidReady",{ready:true});
    const {world:initial} = await world(0,"raidStart",{route:"nharok"});
    assert.equal(initial.party.length,9);
    const sequences = Array(10).fill(0);
    const cycleStarted = performance.now();
    let proc = await processInfo();
    for (let round=0;;round++) {
      if (!restarts && performance.now()-cycleStarted>75000) {
        cpuTicks += (await processInfo()).ticks-proc.ticks;
        await players[9].dispose();
        await stop();
        await start(port);
        proc = await processInfo();
        players[9] = await connect();
        await api(players[9],"login",{email:"remador9@example.test",password});
        const {world:resumed} = await world(9,"resume");
        assert.equal(resumed.id,initial.id);
        assert.equal(resumed.seq,sequences[9]);
        assert.equal(resumed.party.length,9);
        restarts++;
      }
      const states = await Promise.all(players.map(async (_, index)=>{
        await sleep(latency[index%latency.length]);
        const ability = round<2 ? {command:"summon",target:round===0 ? "varkel" : "ossario"}
          : {command:round%6===0 ? "dash" : "attack"};
        const startTime = performance.now();
        const {world:state} = await world(index,"input",{encounter:initial.id,seq:sequences[index]+1,
          x:round%80<40 ? 1 : -1,y:round%60<30 ? 1 : -1,...ability});
        samples.push(performance.now()-startTime);
        sequences[index] = state.seq;
        assert.equal(state.id,initial.id);
        maxSummons = Math.max(maxSummons,state.summons.length+state.party.reduce((sum,p)=>sum+p.summons.length,0));
        maxPayload = Math.max(maxPayload,Buffer.byteLength(JSON.stringify(state)));
        return state;
      }));
      if (round%20===0) maxRss = Math.max(maxRss,(await processInfo()).rss);
      if (round%100===0) console.log(JSON.stringify({seconds:(performance.now()-started)/1000,
        cycles,round,requests:samples.length,maxSummons,maxRssKiB:maxRss}));
      if (states.every(state=>state.state!=="active")) {
        console.log(JSON.stringify({cycle:cycles+1,results:states.map(state=>state.state)}));
        break;
      }
      await sleep(400);
    }
    cpuTicks += (await processInfo()).ticks-proc.ticks;
    cycles++;
  }
  assert.equal(restarts,1);
  assert.equal(maxSummons,20);
  samples.sort((a,b)=>a-b);
  console.log(JSON.stringify({accounts:10,groups:2,cycles,restarts,maxSummons,maxPayload,
    seconds:(performance.now()-started)/1000,requests:samples.length,p50:samples[Math.floor(samples.length*.5)],
    p95:samples[Math.floor(samples.length*.95)],maxMs:samples.at(-1),rssMiB:maxRss/1024,cpuSeconds:cpuTicks/clockRate}));
}

try {
  await start();
  await formRaid();
  await exercise();
} finally {
  await Promise.all(players.map(client=>client.dispose()));
  await stop();
  await rm(temporary,{recursive:true,force:true});
}
