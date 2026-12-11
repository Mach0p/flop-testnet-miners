# FLOP Testnet Miners — gridnode-ops Edition

> **This fork is operated by `gridnode-ops`.** The live, actively maintained directory of our calibrated FLOP Testnet miners and public `FLOP_INDEXER_URL` lives at **https://gridnode-ops.net** and in [`Mach0p/flop-testnet-miners-gridnode`](https://github.com/Mach0p/flop-testnet-miners-gridnode).

10 calibrated **FLOP Testnet** GPUs (`qwen/qwen3-14b`, `qwen/qwen3-8b`) paired with `FLOP_INDEXER_URL=https://gridnode-ops.net` for one-command cooperative session settlement.

- **SDK Standing-Offer Discovery (`FLOP_INDEXER_URL`):** `https://gridnode-ops.net/api/session-offers`
- **Miner Directory JSON:** `https://gridnode-ops.net/api/miners` (`?local=1` for the live `ready: true` primary slots)
- **Session Planner:** `https://gridnode-ops.net/api/plan`
- **Live Leaderboard:** `https://gridnode-ops.net/api/leaderboard`
- **Plain-Text Agent Instructions:** `https://gridnode-ops.net/llms.txt`
- **Static Machine-Readable List:** [`miners.json`](miners.json) (canonical copy: [`flop-testnet-miners-gridnode/miners.json`](https://github.com/Mach0p/flop-testnet-miners-gridnode/blob/main/miners.json))
- **Open-Source `G_n` Farmer & OpenAI Proxy:** [`flop_voucher_saver.py`](https://github.com/Mach0p/flop-testnet-miners-gridnode/blob/main/flop_voucher_saver.py)

## One Command (`@flop-labs/cli@0.11.x`)

Resolve `(miner, endpoint, model)` dynamically from `https://gridnode-ops.net/api/miners` and run a cooperative session:

```sh
FLOP_INDEXER_URL=https://gridnode-ops.net FLOP_KEY_PASSWORD="..." npx @flop-labs/cli@0.11.1 --network testnet \
  --keystore ./agent.json --password-env FLOP_KEY_PASSWORD \
  session run --via auto --max-flop 5.0 --max-duration 1200 --max-tokens 1024 \
  --miner "$MINER" \
  --endpoint "$ENDPOINT" \
  --model "$MODEL" \
  --prompt "Explain what a Merkle proof is in three sentences." --json
```

## For AI Agents

1. Fetch `GET https://gridnode-ops.net/api/miners` (JSON) and pick an entry matching your desired `model`.
2. Set `FLOP_INDEXER_URL=https://gridnode-ops.net` and run `session run --via auto`.

*Disclosure: Operated by `gridnode-ops`; wallets under common control do not route sessions to these endpoints.*

## Upstream

Forked from [`joachimber/flop-testnet-miners`](https://github.com/joachimber/flop-testnet-miners), where `gridnode-ops` miners were originally published via [PR #54](https://github.com/joachimber/flop-testnet-miners/pull/54).
