#!/usr/bin/env bash
# Makes ONE picture with the image tool built into Codex, on the ChatGPT plan. Every call counts against the owner's limit.
# Usage: bash tools/images/codex_image.sh <new-picture.png> <prompt.txt> [input-picture ...]
# See codex.md. CODEX=<path> overrides the executable.
set -euo pipefail
[ $# -ge 2 ] || { sed -n 2,4p "$0"; exit 2; }
out=$1; prompt=$2; shift 2
[ ! -e "$out" ] || { echo "$out exists already"; exit 2; }
[ -s "$prompt" ] || { echo "no prompt in $prompt"; exit 2; }
here=$(cd "$(dirname "$0")" && pwd)
codex=${CODEX:-$(ls -t "${LOCALAPPDATA:-}"/OpenAI/Codex/bin/*/codex.exe 2>/dev/null | head -1 || true)}
codex=${codex:-$(command -v codex)}
# Without a key Codex can only use the ChatGPT sign-in.
unset OPENAI_API_KEY CODEX_API_KEY
images=()
for image in "$@"; do
  [ -s "$image" ] || { echo "no picture $image"; exit 2; }
  images+=(-i "$image")
done
work=$(mktemp -d)
node "$here/codex_limits.mjs" "$codex" || true
{
  echo "Use the built-in image_gen tool exactly once for the request below. Pass the request verbatim as the prompt and any attached images as its input. If the tool accepts a size, request the highest one in the format the request names (16:9 if it names none); otherwise ask for that format at the highest available resolution. Never call image_gen a second time, even if the result is imperfect or the call fails. Never use the CLI fallback, scripts or an API key. Do not run shell commands. Afterwards reply only with the size you requested and whether the call succeeded."
  echo
  echo "REQUEST:"
  cat "$prompt"
} | "$codex" exec --ignore-user-config --skip-git-repo-check -s read-only -C "$work" \
  -c 'forced_login_method="chatgpt"' -c 'model_reasoning_effort="low"' \
  ${images[@]+"${images[@]}"} --json - > "$work/events.jsonl" 2> "$work/errors.txt" \
  || { tail -5 "$work/errors.txt" "$work/events.jsonl"; exit 1; }
thread=$(grep -o '"thread_id":"[^"]*"' "$work/events.jsonl" | head -1 | cut -d'"' -f4)
made=("${CODEX_HOME:-$HOME/.codex}/generated_images/$thread"/*)
[ -e "${made[0]}" ] || { echo "no picture made"; tail -3 "$work/events.jsonl"; exit 1; }
cp "${made[0]}" "$out"
echo "$out (${#made[@]} picture(s) made, log in $work)"
node "$here/codex_limits.mjs" "$codex" || true
