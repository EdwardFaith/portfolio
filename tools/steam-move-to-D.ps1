# Sposta Cyberpunk 2077 (download parziale) da H: a D: tenendo i dati gia' scaricati. Steam deve essere chiuso.
$src='H:\SteamLibrary\steamapps'; $dst='D:\SteamLibrary\steamapps'
if(Get-Process steam -ErrorAction SilentlyContinue){ Write-Host "Chiudi Steam prima"; exit 1 }
$log='C:\Users\Emanuele Baccigalupi\Desktop\github\portfolio\tools\steam-move.log'
robocopy "$src\downloading" "$dst\downloading" /E /MOVE /R:2 /W:2 /NP /NFL /NDL /LOG+:$log
robocopy "$src\common\Cyberpunk 2077" "$dst\common\Cyberpunk 2077" /E /MOVE /R:2 /W:2 /NP /NFL /NDL /LOG+:$log
robocopy "$src" "$dst" appmanifest_1091500.acf /MOV /R:2 /W:2 /NP /LOG+:$log
Write-Host "Fatto. Controlla steam-move.log per errori (FAILED / ERROR)."
