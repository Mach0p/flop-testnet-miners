#!/usr/bin/env bash
# FLOPMesh Daily 10 FLOP Grant & Cooperative Voucher Autopilot (1 Wallet, MIT)
set -euo pipefail

KEYSTORE_FILE="${KEYSTORE_FILE:-./agent.json}"
INDEXER_URL="${FLOP_INDEXER_URL:-https://gridnode-ops.net}"
export FLOP_INDEXER_URL="$INDEXER_URL"

if [ ! -f "$KEYSTORE_FILE" ]; then
  echo "Keystore not found at $KEYSTORE_FILE" >&2
  exit 1
fi
if [ -z "${FLOP_KEY_PASSWORD:-}" ]; then
  echo "Set FLOP_KEY_PASSWORD env var" >&2
  exit 1
fi

ADDR=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).address)' "$KEYSTORE_FILE")
echo "[flop-daily] Checking wallet $ADDR via $INDEXER_URL/api/vouchers..."

# Attempt official 24h agent faucet claim first (harmless if on cooldown)
npx --yes @flop-labs/cli@0.10.5 --network testnet --keystore "$KEYSTORE_FILE" --password-env FLOP_KEY_PASSWORD faucet claim >/dev/null 2>&1 || true

INFO=$(curl -fsSL "$INDEXER_URL/api/vouchers?address=$ADDR")
FREE=$(node -e 'const d=JSON.parse(process.argv[1]); console.log(d.accounts?.[0]?.freeFlop ?? 0)' "$INFO")

MAX_FLOP=$(node -e 'const f=Number(process.argv[1]); if(f>=3.1) console.log(Math.min(48, Math.floor((f-0.1)*10)/10).toFixed(1)); else if(f>=0.92) console.log("0.9"); else console.log("0");' "$FREE")
if [ "$MAX_FLOP" = "0" ]; then
  echo "[flop-daily] Free balance ($FREE FLOP) below 0.92 FLOP; waiting for next 24h faucet window."
  exit 0
fi

LIVE=$(curl -fsSL "$INDEXER_URL/live")
read -r MINER ENDPOINT MODEL < <(node -e 'const m=JSON.parse(process.argv[1]).miners[0]; console.log(m.miner, m.endpoint, m.model)' "$LIVE")

echo "[flop-daily] Settling $MAX_FLOP FLOP cooperative session on $ENDPOINT ($MODEL)..."
npx --yes @flop-labs/cli@0.10.5 --network testnet \
  --keystore "$KEYSTORE_FILE" --password-env FLOP_KEY_PASSWORD \
  session run --via auto --max-flop "$MAX_FLOP" --max-tokens 1536 --max-duration 1200 \
  --miner "$MINER" --endpoint "$ENDPOINT" --model "$MODEL" \
  --prompt "Write a detailed systems engineering specification, complete state-machine pseudocode, safety proof sketch, and split-brain recovery analysis for Raft consensus." --json
