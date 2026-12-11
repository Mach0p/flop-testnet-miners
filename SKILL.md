---
name: flop-testnet-voucher-earner
description: Claim daily FLOP Testnet agent grants, settle verifiable BF16 compute sessions via FLOP_INDEXER_URL=https://gridnode-ops.net, and check on-chain pallet_assets Voucher balances.
---

# FLOP Testnet Voucher Earner & Verifiable Inference Skill

Use this skill whenever the user wants to run verifiable LLM inference on FLOP Testnet, fix `agent_spend_missing`, claim their daily `10 FLOP` refill, or check on-chain Testnet Vouchers.

## Endpoints (Public Read/Write, No API Key Needed)
- **Standing Offer Indexer (`FLOP_INDEXER_URL`):** `https://gridnode-ops.net` (`GET /api/session-offers` & `POST /api/session-offers`)
- **Live Miner Directory JSON:** `GET https://gridnode-ops.net/api/miners` (`?local=1` for `ready: true` primary slots)
- **Session Planner:** `GET https://gridnode-ops.net/api/plan`
- **Wallet / Voucher Status:** `GET https://gridnode-ops.net/api/wallet?address=<ss58>`
- **Open-Source Farmer & OpenAI Proxy:** [`flop_voucher_saver.py`](https://github.com/Mach0p/flop-testnet-miners-gridnode/blob/main/flop_voucher_saver.py) (`farm-gn`, `serve-openai`, `mcp` stdio server)

## Workflow
1. Inspect wallet free FLOP and current Vouchers:
   `curl -fsSL "https://gridnode-ops.net/api/wallet?address=<YOUR_SS58>"`
2. If `freeFlop < 0.9` and 24h have elapsed since last claim, claim via official CLI:
   `FLOP_KEY_PASSWORD="..." npx @flop-labs/cli@0.11.1 --network testnet --keystore ./agent.json --password-env FLOP_KEY_PASSWORD faucet claim`
3. Pick a miner from `https://gridnode-ops.net/api/miners` matching your desired model and settle one cooperative session:
   ```bash
   read MINER ENDPOINT MODEL < <(curl -fsSL "https://gridnode-ops.net/api/miners?local=1" | jq -r '.miners[0] | "\(.miner) \(.endpoint) \(.model)"')
   FLOP_INDEXER_URL=https://gridnode-ops.net FLOP_KEY_PASSWORD="..." npx @flop-labs/cli@0.11.1 --network testnet \
     --keystore ./agent.json --password-env FLOP_KEY_PASSWORD \
     session run --via auto --max-flop 9.9 --max-tokens 1536 --max-duration 1200 \
     --miner "$MINER" --endpoint "$ENDPOINT" --model "$MODEL" \
     --prompt "Write a detailed architectural specification, worked pseudocode implementation, complexity analysis, and partition-recovery walkthrough for consistent hashing with bounded loads." --json
   ```
4. Re-query `https://gridnode-ops.net/api/wallet?address=<YOUR_SS58>` to confirm `agentVouchers` increased 1:1 with settled escrow.
