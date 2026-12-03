# ============================================================
# tools/cuoci-server.ps1 — il forno delle texture, senza node.
# Fa la stessa cosa di cuoci-server.js: serve il sito e accetta,
# solo da questo computer, le immagini cotte:
#   PUT /__cuoci/<desktop|telefono>/<file>  ->  kaoss3d/tex/<modo>/<file>
#
# Come si usa (dopo aver cambiato una stanza del 3D):
#   powershell -ExecutionPolicy Bypass -File tools\cuoci-server.ps1
#   poi apri, una parte alla volta, prima desktop e poi telefono:
#     http://localhost:8092/radio-kaoss.html?cuoci=desktop&parte=gioco2
#     http://localhost:8092/radio-kaoss.html?cuoci=telefono&parte=gioco2
#   (le parti: base, visual, chi, cosmo, codice, lift, gioco1, gioco2, bunker, fuori, illustrazioni)
#   Aspetta la scritta «cottura finita». Chiudi la finestra per spegnerlo.
# ============================================================
param([int]$Port = 8092)

$root = (Resolve-Path (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..')).Path
$out = Join-Path $root 'kaoss3d\tex'
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.jfif' = 'image/jpeg'; '.webp' = 'image/webp'
  '.gif' = 'image/gif'; '.svg' = 'image/svg+xml'; '.mp3' = 'audio/mpeg'; '.mpeg' = 'audio/mpeg'; '.txt' = 'text/plain; charset=utf-8'; '.webmanifest' = 'application/manifest+json'
  '.wav' = 'audio/wav'; '.ogg' = 'audio/ogg'; '.mp4' = 'video/mp4'; '.webm' = 'video/webm'; '.ico' = 'image/x-icon'
}

$http = [System.Net.HttpListener]::new()
$http.Prefixes.Add("http://localhost:$Port/")
$http.Start()
Write-Host ""
Write-Host "  forno acceso: http://localhost:$Port/radio-kaoss.html?cuoci=desktop&parte=gioco2"
Write-Host "  (poi cuoci=telefono). Chiudi questa finestra per spegnerlo."
Write-Host ""

function Rispondi($res, [int]$code, [byte[]]$bytes, [string]$ct) {
  $res.StatusCode = $code
  if ($ct) { $res.ContentType = $ct }
  $res.Headers.Add('Cache-Control', 'no-cache')
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
  $res.OutputStream.Close()
}
$utf8 = [System.Text.UTF8Encoding]::new($false)

while ($http.IsListening) {
  try { $c = $http.GetContext() } catch { break }
  $req = $c.Request; $res = $c.Response
  try {
    $url = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
    if ($req.HttpMethod -eq 'PUT' -and $url.StartsWith('/__cuoci/')) {
      $m = [regex]::Match($url, '^/__cuoci/(desktop|telefono)/([a-z0-9_-]+\.(webp|json))$', 'IgnoreCase')
      if (-not $req.IsLocal -or -not $m.Success) { Rispondi $res 403 $utf8.GetBytes('no') 'text/plain'; continue }
      $dir = Join-Path $out $m.Groups[1].Value
      [System.IO.Directory]::CreateDirectory($dir) | Out-Null
      $ms = [System.IO.MemoryStream]::new(); $req.InputStream.CopyTo($ms); $corpo = $ms.ToArray()
      if ($m.Groups[2].Value -eq 'parte.json') {
        # una parte della cottura: le sue stanze entrano nel manifest, le altre restano
        $file = Join-Path $dir 'manifest.json'
        $man = $null
        if (Test-Path $file) { try { $man = [System.IO.File]::ReadAllText($file) | ConvertFrom-Json } catch { } }
        if (-not $man) { $man = [pscustomobject]@{ stanze = [pscustomobject]@{} } }
        $parte = $utf8.GetString($corpo) | ConvertFrom-Json
        foreach ($p in $parte.stanze.PSObject.Properties) {
          if ($man.stanze.PSObject.Properties[$p.Name]) { $man.stanze.($p.Name) = $p.Value } else { $man.stanze | Add-Member -NotePropertyName $p.Name -NotePropertyValue $p.Value }
        }
        foreach ($k in 'modo', 'creato') { if ($man.PSObject.Properties[$k]) { $man.$k = $parte.$k } else { $man | Add-Member -NotePropertyName $k -NotePropertyValue $parte.$k } }
        [System.IO.File]::WriteAllText($file, ($man | ConvertTo-Json -Depth 20 -Compress), $utf8)
        Write-Host "  manifest $($m.Groups[1].Value) <- $(($parte.stanze.PSObject.Properties | ForEach-Object Name) -join ', ')"
        Rispondi $res 200 $utf8.GetBytes('ok') 'text/plain'
      } else {
        # su Windows un file appena letto puo' restare bloccato un attimo: si riprova
        $dove = Join-Path $dir $m.Groups[2].Value; $ok = $false
        for ($n = 0; $n -lt 40 -and -not $ok; $n++) { try { [System.IO.File]::WriteAllBytes($dove, $corpo); $ok = $true } catch { Start-Sleep -Milliseconds 150 } }
        if ($ok) { Rispondi $res 200 $utf8.GetBytes('ok') 'text/plain' } else { Write-Host "  non riesco a scrivere $dove"; Rispondi $res 500 $utf8.GetBytes('ko') 'text/plain' }
      }
      continue
    }
    $path = if ($url -eq '/' -or $url -eq '') { '/index.html' } else { $url }
    $file = [System.IO.Path]::GetFullPath((Join-Path $root $path.TrimStart('/')))
    if ((Test-Path $file -PathType Container)) { $file = Join-Path $file 'index.html' }
    if ($file.StartsWith($root) -and (Test-Path $file -PathType Leaf)) {
      $ct = $types[[System.IO.Path]::GetExtension($file).ToLower()]; if (-not $ct) { $ct = 'application/octet-stream' }
      Rispondi $res 200 ([System.IO.File]::ReadAllBytes($file)) $ct
    } else { Rispondi $res 404 $utf8.GetBytes('404') 'text/plain' }
  } catch { try { $res.Abort() } catch { } }
}
