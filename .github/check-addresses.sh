#!/usr/bin/env bash
# Fails if the served /support/config.js does not carry exactly these donation
# addresses, token contracts and Monero view key, or if the watcher has stopped (GET /donations/fund stale) (docs/THREAT-MODEL.md). Changing an address
# means changing it here too, on purpose. Usage: .github/check-addresses.sh [URL]
set -euo pipefail
url="${1:-https://scrollia.org/support/config.js}"
expected="0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359
0x80671F0056Bd35Af460DA0F1e92Cd84A02352439
0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
0xc2132D05D31c914a87C6611C10748AEb04B58e8F
46XyUFsmtwkAzhkHTgHk4gEgKe7QtEekgcVmnMrMcTPEVp4yibg82XJbFa7DpR7PDVL2eRyKXtMhcModbjPNUXNQUsuJtLk
8C7WbaeNzHg8kxfCvYuY7U8e7SS6tnxQt3dYMx86wCB3HgwYcn66itxRvnNsbJz7UyhUQT14Bg8SyG3MbajuoXCc9pRDmWV
9a0edcb02e039e7c9604de97596b74176ec51e837d632980ef81732f8a3e0d0e
TKgmav3N8gWpKvbEwhvJFSrjyKjsRdXAFk
TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t
bc1qrdse3662q9ytkc3kll55a583my803yjg58wtn0"
served="$(curl -fsS --max-time 30 -H 'Cache-Control: no-cache' "$url" \
  | grep -oE "[\"'](bc1[a-z0-9]{20,}|0x[0-9a-fA-F]{40}|T[1-9A-HJ-NP-Za-km-z]{33}|[48][1-9A-HJ-NP-Za-km-z]{94}|[0-9a-f]{64})[\"']" \
  | tr -d "\"'" | LC_ALL=C sort -u)"
if [ "$served" = "$(LC_ALL=C sort -u <<<"$expected")" ]; then
  echo "ok: $(wc -l <<<"$served") addresses, contracts and keys match"
else
  echo "MISMATCH in $url"; diff <(LC_ALL=C sort -u <<<"$expected") <(echo "$served") || true
  exit 1
fi
fund="$(curl -fsS --max-time 30 https://api.scrollia.org/donations/fund)"
grep -q '"stale": *false' <<<"$fund" || { echo "STALE: the donation watcher has not run in 15 min"; exit 1; }
echo "ok: watcher is running"
