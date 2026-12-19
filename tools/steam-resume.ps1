# Ogni 40s controlla se Steam sta scrivendo su disco. Se e' fermo per 2 controlli di fila
# (disco H: perso o download in pausa), apre Download e preme Riprendi. Non riavvia da zero.
param([int]$Interval=40, [int]$MinBytes=1000000)
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Text;
public class W {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] public static extern void mouse_event(int f,int x,int y,int d,int e);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X,Y; }
  public static IntPtr Find(string title){ IntPtr f=IntPtr.Zero;
    EnumWindows((h,l)=>{ var s=new StringBuilder(256); GetWindowText(h,s,256);
      if(IsWindowVisible(h) && s.ToString()==title){ f=h; return false;} return true;}, IntPtr.Zero); return f; }
}
'@
$log='C:\Program Files (x86)\Steam\logs\content_log.txt'; $app=1091500
function Last-State {
  $l = Get-Content $log -Tail 200 | Where-Object { $_ -match "AppID $app (scheduler finished|update started)" } | Select-Object -Last 1
  $l
}
function Press-Retry {
  Start-Process "steam://open/downloads"; Start-Sleep 3
  $h=[W]::Find("Steam"); if($h -eq [IntPtr]::Zero){ Write-Host "finestra Steam non trovata"; return }
  [W]::ShowWindow($h,9) | Out-Null; [W]::SetForegroundWindow($h) | Out-Null; Start-Sleep 1
  $r=New-Object W+RECT; [W]::GetWindowRect($h,[ref]$r) | Out-Null
  $p=New-Object W+POINT; [W]::GetCursorPos([ref]$p) | Out-Null
  [W]::SetCursorPos($r.R-82, $r.T+524) | Out-Null   # pulsante "riprova" in "Non programmati"
  [W]::mouse_event(2,0,0,0,0); [W]::mouse_event(4,0,0,0,0)
  Start-Sleep -Milliseconds 300; [W]::SetCursorPos($p.X,$p.Y) | Out-Null
}
$handled=''
while($true){
  $st = Last-State
  if($st -match 'Disk write failure'){
    if(Test-Path 'H:\SteamLibrary\steamapps'){
      Write-Host "$(Get-Date -f T) errore disco, disco H: di nuovo presente: riprendo"
      Start-Process "steam://install/$app"; Start-Sleep 20
      if((Last-State) -match 'Disk write failure'){ Press-Retry; Start-Sleep 20 }

    } else { Write-Host "$(Get-Date -f T) errore disco, H: ancora assente" }
  } else { Write-Host "$(Get-Date -f T) ok" }
  Start-Sleep $Interval
}
