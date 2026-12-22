#!/usr/bin/env bash
# Comprime i .glb dell'hangar per il sito (meshopt + quantizzazione: ~3 volte più piccoli)
# e fa la versione 2048 della AO dell'hangar.
# Uso, dopo aver rifatto un modello con Blender:  bash kaoss3d/blender/comprimi.sh [ragno lumaca statua hangar cumuli cumuli_lo porte]
# Serve Node (npx scarica @gltf-transform/cli la prima volta) e Python con Pillow.
set -e
cd "$(dirname "$0")/../hangar"
modelli=${@:-ragno lumaca statua hangar cumuli cumuli_lo porte}
for m in $modelli; do
  # ragno, lumaca e statua: prima una semplificazione leggera (metà triangoli, errore 0,08%), poi meshopt
  case $m in ragno|lumaca|statua) npx -y @gltf-transform/cli@4 simplify "$m.glb" "$m.glb" --ratio 0.5 --error 0.0008 ;; esac
  npx -y @gltf-transform/cli@4 meshopt "$m.glb" "$m.glb"
  # e la versione per il telefono: ancora meno triangoli (hangar.js la usa quando la qualita' e' bassa)
  case $m in ragno|lumaca|statua)
    npx -y @gltf-transform/cli@4 simplify "$m.glb" "${m}_lo.glb" --ratio 0.35 --error 0.01
    npx -y @gltf-transform/cli@4 meshopt "${m}_lo.glb" "${m}_lo.glb" ;;
  esac
done
# la AO dell'hangar: Blender la cuoce a 4096, il sito usa la 2048 (pesa la metà; la 4096 non si pubblica)
if [ -f hangar_ao.webp ]; then
  python3 -c "from PIL import Image; Image.open('hangar_ao.webp').resize((2048, 2048), Image.LANCZOS).save('hangar_2k_ao.webp', quality=88)"
  rm hangar_ao.webp
fi
ls -la
