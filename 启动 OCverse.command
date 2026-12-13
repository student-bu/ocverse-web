#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
url="http://127.0.0.1:5186/"
if curl -fsS --max-time 2 "$url" 2>/dev/null | grep -q 'OCverse'; then
  open "$url"
  exit 0
fi
npm run dev -- --open
