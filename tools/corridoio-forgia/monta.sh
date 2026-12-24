#!/bin/sh
# monta.sh <cartella dei fotogrammi> largo|alto : ne fa liminal/corridoio-*.mp4 (con l'alone delle luci) e la prima immagine
set -e; D=$1; N=$2; [ "$N" = alto ] && { W=576:1024; Q=31; } || { W=1280:720; Q=30; }
ffmpeg -v error -y -framerate 24 -start_number 24 -i "$D/%04d.jpg" -framerate 24 -start_number 0 -t 1 -i "$D/%04d.jpg" -filter_complex \
"[0]settb=1/24[u];[1]settb=1/24[v];[u][v]xfade=duration=1:offset=15,scale=$W:flags=lanczos,format=gbrp,split[a][b];[b]gblur=sigma=16,lutrgb=r='max(val-34,0)*1.2':g='max(val-34,0)*1.2':b='max(val-34,0)*1.2'[c];[a][c]blend=all_mode=screen:all_opacity=.6,format=yuv420p" \
-c:v libx264 -preset slow -crf $Q -profile:v high -g 48 -an -movflags +faststart "liminal/corridoio-$N.mp4"
ffmpeg -v error -y -i "liminal/corridoio-$N.mp4" -frames:v 1 "$D/primo.png"; python3 -c "from PIL import Image;Image.open('$D/primo.png').save('liminal/corridoio-$N.webp',quality=70,method=6)"
ls -la liminal/corridoio-$N.*
