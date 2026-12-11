#!/usr/bin/env node
// Parallel 10-50 FLOP Multi-Wallet Batch Agent Runner for FLOP Testnet (MIT)
// Settles cooperative --via auto sessions against https://gridnode-ops.net/api/miners (64 slots/miner, BF16)
import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import { Keyring } from "@polkadot/keyring";
import { cryptoWaitReady } from "@polkadot/util-crypto";
import { connectFlopApi, flopToRaw, formatFlop, getFlopNetworkProfile, runDirectSession } from "@flop-labs/sdk";

dns.setDefaultResultOrder("ipv4first");

const PROMPTS = [
  "Compare Raft and Multi-Paxos leader election under asymmetric network partitions.",
  "Explain zero-copy ring buffer memory barriers on ARM64 vs x86_64.",
  "Design a compact benchmark plan for evaluating MVCC snapshot isolation.",
  "Summarize Reed-Solomon erasure coding in distributed object storage.",
];

function argVal(flag, def) {
  const i = process.argv.indexOf(flag);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const keystoreDir = argVal("--keystore-dir", "./wallets");
const concurrency = Math.max(1, Number(argVal("--concurrency", "4")));
const maxFlopCap = Number(argVal("--max-flop", "45.0"));
const reserveFlop = Number(argVal("--reserve-flop", "0.12"));
const indexerUrl = argVal("--indexer", "https://gridnode-ops.net");
const excludeSet = new Set(argVal("--exclude-miners", "").split(",").map(s => s.trim()).filter(Boolean));
const pw = process.env.FLOP_KEY_PASSWORD || "";

await cryptoWaitReady();
const kr = new Keyring({ type: "sr25519", ss58Format: 42 });
const files = fs.readdirSync(keystoreDir).filter(f => f.endsWith(".json"));
const wallets = files.map(f => {
  const j = JSON.parse(fs.readFileSync(path.join(keystoreDir, f), "utf8"));
  const pair = kr.addFromJson(j);
  pair.decodePkcs8(pw);
  return { file: f, address: pair.address, pair };
});

const prof = getFlopNetworkProfile("testnet");
const api = await connectFlopApi("wss://testnet.flop.network", undefined, { expectedGenesisHash: prof.genesisHash });

async function fetchMiners() {
  const j = await (await fetch(`${indexerUrl}/live`)).json();
  return (j.miners || []).filter(m => !excludeSet.has(m.miner));
}

let cursor = 0;
async function worker(id) {
  while (cursor < wallets.length) {
    const w = wallets[cursor++];
    const acct = await api.query.system.account(w.address);
    const free = Number(acct.data.free.toBigInt()) / 1e18;
    const spend = Math.min(maxFlopCap, Math.floor((free - reserveFlop) * 10) / 10);
    if (spend < 0.85) continue;
    const miners = await fetchMiners();
    const m = miners[id % miners.length];
    if (!m) break;
    try {
      const res = await runDirectSession({
        api,
        signer: w.pair,
        miner: m.miner,
        endpoint: m.endpoint,
        model: m.model,
        prompt: PROMPTS[Math.floor(Math.random() * PROMPTS.length)],
        maxFlop: flopToRaw(spend.toFixed(1)),
        maxTokens: 256,
        maxDurationSeconds: 1200,
        via: "auto",
        indexerUrl,
      });
      console.log(`[worker-${id}] SETTLED ${spend.toFixed(1)} FLOP | wallet=${w.address} -> ${m.endpoint} | tx=${res.settleTx}`);
    } catch (e) {
      console.error(`[worker-${id}] ERR ${w.address}: ${e.message}`);
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));
await api.disconnect();
