#!/usr/bin/env bash
# 로컬 시험 서버: 저장소 복사본을 "Cloudflare 주소에서 연 것처럼"(ON_CF=true) 만들어 wrangler dev 로 띄운다.
# 사용: bash tests/serve_local.sh   → http://127.0.0.1:8787 (비밀번호 test-pass-1234)
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; T=/tmp/orbital-test
rm -rf "$T" && mkdir -p "$T"
cd "$ROOT" && git ls-files | grep -v '^\.' | while read -r f; do mkdir -p "$T/$(dirname "$f")"; cp "$f" "$T/$f"; done
cp .assetsignore "$T/"
sed -i 's|const ON_CF = /\\.workers\\.dev$/i.test(location.hostname);|const ON_CF = true;|' "$T/app.js"
grep -q "const ON_CF = true" "$T/app.js" || { echo "ON_CF 줄을 찾지 못함"; exit 1; }
echo 'APP_PASSWORD="test-pass-1234"' > "$T/.dev.vars"
pkill -f "wrangler dev" 2>/dev/null || true
cd "$T" && (npx -y wrangler@4 dev --port 8787 > /tmp/orbital-dev.log 2>&1 &)
for i in $(seq 1 40); do curl -s http://127.0.0.1:8787/api/health >/dev/null 2>&1 && { echo "✔ 로컬 서버 준비됨"; exit 0; }; sleep 1; done
echo "✖ 서버가 뜨지 않음: /tmp/orbital-dev.log 확인"; exit 1
