#!/usr/bin/env bash
# Comprime i .glb dell'hangar per il sito (meshopt + quantizzazione: ~3 volte più piccoli)
# e fa la versione 2048 della AO dell'hangar per i telefoni.
# Uso, dopo aver rifatto un modello con Blender:  bash kaoss3d/blender/comprimi.sh [ragno lumaca statua hangar]
# Serve Node (npx scarica @gltf-transform/cli la prima volta) e Python con Pillow.
set -e
cd "$(dirname "$0")/../hangar"
modelli=${@:-ragno lumaca statua hangar}
for m in $modelli; do
  npx -y @gltf-transform/cli@4 meshopt "$m.glb" "$m.glb"
done
python3 -c "from PIL import Image; Image.open('hangar_ao.webp').resize((2048, 2048), Image.LANCZOS).save('hangar_2k_ao.webp', quality=88)"
ls -la
