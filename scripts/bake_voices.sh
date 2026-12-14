#!/bin/zsh
cd /Users/levente.szabadkai/Code/turngame/red_riding_doom || exit 1
clear
echo "======================================================"
echo "  RED RIDING DOOM — ElevenLabs Voice Pack Generator"
echo "  Voice ID: ek08NM58tA8Pf4nIPBdo  (63 dark-humor lines)"
echo "======================================================"
echo ""
read -s "ELEVENLABS_API_KEY?Paste ElevenLabs API Key (hidden) and press Enter: "
echo ""
echo ""
if [[ -z "$ELEVENLABS_API_KEY" ]]; then
  echo "No key entered. Aborting."
  exit 1
fi

ELEVENLABS_API_KEY="$ELEVENLABS_API_KEY" node scripts/generate_voices.mjs
STATUS=$?
unset ELEVENLABS_API_KEY

if [[ $STATUS -ne 0 ]]; then
  echo ""
  echo "Voice generation encountered an error (exit $STATUS)."
  exit $STATUS
fi

echo ""
echo "Committing & pushing voice pack to GitHub Pages..."
git add assets/voices && \
git commit -m "Add baked ElevenLabs voice pack (63 Red Riding Hood quips)" && \
git push origin main && \
echo "" && \
echo "DONE! GitHub Actions is deploying your new voices to:" && \
echo "https://szabadkai.github.io/red-riding-doom/"
