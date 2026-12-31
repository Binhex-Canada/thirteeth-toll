#!/bin/bash
# Double-click to play the latest version of 13 (The Thirteenth Toll).
# It opens in your browser. Close this window to stop the game.
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
address=http://localhost:5173/

if curl -s --max-time 2 "$address" | grep -q "<title>The Thirteenth Toll"; then
  echo "13 is already running. Opening it."
  open "$address"
  exit 0
fi
if ! command -v npm >/dev/null; then
  echo "13 needs Node.js, from https://nodejs.org"
  read -n 1 -s -r -p "Press any key to close."
  exit 1
fi
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  echo "Getting 13 ready..."
  npm install || { read -n 1 -s -r -p "That didn't work. Press any key to close."; exit 1; }
fi
echo "Starting 13. Keep this window open while you play; close it to stop."
npm run dev -- --port 5173 --strictPort --open || read -n 1 -s -r -p "13 couldn't start. Press any key to close."
