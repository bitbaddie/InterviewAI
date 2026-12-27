#!/bin/bash
set -e
cd "$(dirname "$0")"
original="$HOME/Documents/JobInterviewAI"
command -v node >/dev/null && command -v npm >/dev/null || { echo "Install Node.js 24 and npm first."; exit 1; }
node -e 'const [major,minor]=process.versions.node.split(".").map(Number);if(major<22 || (major===22 && minor<12)){console.error("Use Node 22.12+ or 24."); process.exit(1)}'
for part in client server; do
  if [ ! -f "$part/.env" ]; then
    if [ ! -f "$original/$part/.env" ]; then
      echo "Missing $part/.env. Copy your local file into this project's $part folder. See SETUP.md."
      exit 1
    fi
    (umask 077; cp -n "$original/$part/.env" "$part/.env")
    echo "Copied $part/.env locally from Documents/JobInterviewAI."
  fi
  (cd "$part" && npm ci --no-audit --no-fund)
done
(cd server && node --input-type=module <<'JS'
import dotenv from 'dotenv';
const server=dotenv.parse(await (await import("node:fs/promises")).readFile(".env"));
const client=dotenv.parse(await (await import("node:fs/promises")).readFile("../client/.env"));
for (const [env,key] of [[server,"JWT_SECRET"],[server,"MONGO_URL"],[client,"VITE_FIREBASE_APIKEY"]]){
  if(!env[key]){console.error("Missing "+key+". See SETUP.md.");process.exitCode=1}
}
if(!server.OPENROUTER_API_KEY) console.warn("AI features need OPENROUTER_API_KEY in server/.env");
JS
)
(cd server && exec env PORT=8000 NODE_ENV=development CROSS_SITE_COOKIE=false CLIENT_ORIGIN=http://localhost:5173 node index.js) &
api=$!
trap 'kill "$api" 2>/dev/null || true' EXIT
for ((i=0;i<60;i++)); do
  kill -0 "$api" 2>/dev/null || { echo "Backend stopped. Review the error above."; exit 1; }
  if curl -fsS http://localhost:8000/api/user/current-user >/dev/null 2>&1; then break; fi
  sleep 1
done
if [ "$i" = 60 ]; then echo "Backend unavailable on port 8000."; exit 1; fi
(cd client && VITE_API_URL="" npm run dev -- --open)
