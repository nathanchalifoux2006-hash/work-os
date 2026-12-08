# WorkOS - assistant Windows (lance par l'app, reste ouvert en arriere-plan).
# Pourquoi un script PowerShell : Electron ne sait pas lire la fenetre active des autres
# programmes, ni ramener une fenetre au premier plan, ni lire le morceau en cours.
# Protocole : l'app envoie une ligne "ID commande arguments" sur l'entree standard,
# le script repond une ligne JSON {"id":ID,"r":...} sur la sortie standard.
# Commandes : fg, list, focus HWND, close HWND, min HWND, media play|next|prev, nowplaying, ping,
#             barre-etat, barre-definir N, barre-cacher, barre-montrer

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8

Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class WosFen {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint cmd);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool f);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref MONITORINFO mi);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint acc, bool inh, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, int f, StringBuilder s, ref int n);

  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct MONITORINFO { public int cbSize; public RECT rcMonitor; public RECT rcWork; public uint dwFlags; }

  public class Info { public long hwnd; public uint pid; public string exe; public string chemin; public string titre; public bool pleinEcran; public bool reduit; }

  public static string Chemin(uint pid) {
    IntPtr h = OpenProcess(0x1000, false, pid);
    if (h == IntPtr.Zero) return "";
    try { var sb = new StringBuilder(1024); int n = sb.Capacity; return QueryFullProcessImageName(h, 0, sb, ref n) ? sb.ToString() : ""; }
    finally { CloseHandle(h); }
  }

  static string Titre(IntPtr h) { int n = GetWindowTextLength(h); if (n <= 0) return ""; var sb = new StringBuilder(n + 1); GetWindowText(h, sb, sb.Capacity); return sb.ToString(); }

  static bool PleinEcran(IntPtr h) {
    RECT r; if (!GetWindowRect(h, out r)) return false;
    var mi = new MONITORINFO(); mi.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
    if (!GetMonitorInfo(MonitorFromWindow(h, 2), ref mi)) return false;
    return r.L <= mi.rcMonitor.L && r.T <= mi.rcMonitor.T && r.R >= mi.rcMonitor.R && r.B >= mi.rcMonitor.B;
  }

  public static Info Decrire(IntPtr h) {
    if (h == IntPtr.Zero) return null;
    uint pid; GetWindowThreadProcessId(h, out pid);
    string c = Chemin(pid);
    var i = new Info();
    i.hwnd = h.ToInt64(); i.pid = pid; i.chemin = c; i.exe = System.IO.Path.GetFileName(c); i.titre = Titre(h);
    i.pleinEcran = PleinEcran(h); i.reduit = IsIconic(h);
    return i;
  }

  public static Info Active() { return Decrire(GetForegroundWindow()); }

  public static List<Info> Lister() {
    var res = new List<Info>();
    EnumWindows((h, l) => {
      if (!IsWindowVisible(h)) return true;
      if (GetWindow(h, 4) != IntPtr.Zero) return true;            // fenetre possedee (boite de dialogue)
      int ex = GetWindowLong(h, -20);
      if ((ex & 0x80) != 0) return true;                          // WS_EX_TOOLWINDOW
      int cloak; if (DwmGetWindowAttribute(h, 14, out cloak, 4) == 0 && cloak != 0) return true;
      if (GetWindowTextLength(h) == 0) return true;
      res.Add(Decrire(h));
      return true;
    }, IntPtr.Zero);
    return res;
  }

  public static bool Focus(long hw) {
    IntPtr h = new IntPtr(hw);
    if (IsIconic(h)) ShowWindow(h, 9);
    IntPtr fg = GetForegroundWindow();
    uint p; uint t1 = GetWindowThreadProcessId(fg, out p); uint t2 = GetCurrentThreadId();
    // astuce : simuler la touche Alt pour avoir le droit de changer le premier plan
    keybd_event(0x12, 0, 0, UIntPtr.Zero); keybd_event(0x12, 0, 2, UIntPtr.Zero);
    AttachThreadInput(t2, t1, true);
    bool ok = SetForegroundWindow(h); BringWindowToTop(h);
    AttachThreadInput(t2, t1, false);
    return ok;
  }

  // --- Barre des taches de Windows (cachee pendant que WorkOS tourne, remise a la fermeture) ---
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr FindWindow(string c, string w);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p, IntPtr apres, string c, string w);
  [DllImport("shell32.dll")] static extern UIntPtr SHAppBarMessage(uint msg, ref APPBARDATA d);
  [StructLayout(LayoutKind.Sequential)] public struct APPBARDATA { public int cbSize; public IntPtr hWnd; public uint uCallbackMessage; public uint uEdge; public RECT rc; public IntPtr lParam; }

  public static int EtatBarre() {
    var d = new APPBARDATA(); d.cbSize = Marshal.SizeOf(typeof(APPBARDATA));
    return (int)SHAppBarMessage(4, ref d).ToUInt32(); // ABM_GETSTATE : 1 = masquage auto
  }
  public static void DefinirEtatBarre(int etat) {
    var d = new APPBARDATA(); d.cbSize = Marshal.SizeOf(typeof(APPBARDATA));
    d.hWnd = FindWindow("Shell_TrayWnd", null); d.lParam = new IntPtr(etat);
    SHAppBarMessage(10, ref d); // ABM_SETSTATE
  }
  public static bool AfficherBarre(bool visible) {
    IntPtr p = FindWindow("Shell_TrayWnd", null);
    if (p == IntPtr.Zero) return false; // pas de barre (mode kiosque)
    ShowWindow(p, visible ? 5 : 0);
    IntPtr s = IntPtr.Zero;
    while ((s = FindWindowEx(IntPtr.Zero, s, "Shell_SecondaryTrayWnd", null)) != IntPtr.Zero) ShowWindow(s, visible ? 5 : 0);
    return true;
  }

  public static void Fermer(long hw) { PostMessage(new IntPtr(hw), 0x0010, IntPtr.Zero, IntPtr.Zero); }
  public static void Reduire(long hw) { ShowWindow(new IntPtr(hw), 6); }
  public static void Touche(byte vk) { keybd_event(vk, 0, 1, UIntPtr.Zero); keybd_event(vk, 0, 3, UIntPtr.Zero); }
}
'@

# --- Morceau en cours (controles media de Windows) ---
$script:smtc = $null
function Initialiser-Smtc {
  try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $script:asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
    [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null
    $script:smtc = Attendre ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  } catch { $script:smtc = $null }
}
function Attendre($op, $type) {
  $t = $script:asTask.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $t.Wait(1500)) { return $null }
  return $t.Result
}
function Morceau {
  if ($null -eq $script:smtc) { Initialiser-Smtc }
  if ($null -eq $script:smtc) { return $null }
  $s = $script:smtc.GetCurrentSession()
  if ($null -eq $s) { return $null }
  $p = Attendre ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  $etat = $s.GetPlaybackInfo().PlaybackStatus.ToString()
  return @{ titre = "$($p.Title)"; artiste = "$($p.Artist)"; app = "$($s.SourceAppUserModelId)"; lecture = ($etat -eq 'Playing') }
}

function Repondre($id, $r) {
  $json = @{ id = $id; r = $r } | ConvertTo-Json -Compress -Depth 5
  [Console]::Out.WriteLine($json)
  [Console]::Out.Flush()
}

while ($true) {
  $ligne = [Console]::In.ReadLine()
  if ($null -eq $ligne) { break }
  $parts = $ligne.Trim().Split(' ', 3)
  if ($parts.Count -lt 2) { continue }
  $id = $parts[0]; $cmd = $parts[1]; $arg = if ($parts.Count -gt 2) { $parts[2] } else { '' }
  try {
    switch ($cmd) {
      'ping' { Repondre $id 'pong' }
      'fg' { Repondre $id ([WosFen]::Active()) }
      'list' { Repondre $id @([WosFen]::Lister()) }
      'focus' { Repondre $id ([WosFen]::Focus([long]$arg)) }
      'close' { [WosFen]::Fermer([long]$arg); Repondre $id $true }
      'min' { [WosFen]::Reduire([long]$arg); Repondre $id $true }
      'media' {
        $vk = switch ($arg) { 'next' { 0xB0 } 'prev' { 0xB1 } default { 0xB3 } }
        [WosFen]::Touche([byte]$vk); Repondre $id $true
      }
      'nowplaying' { Repondre $id (Morceau) }
      'barre-etat' { Repondre $id ([WosFen]::EtatBarre()) }
      'barre-definir' { [WosFen]::DefinirEtatBarre([int]$arg); Repondre $id $true }
      'barre-cacher' { Repondre $id ([WosFen]::AfficherBarre($false)) }
      'barre-montrer' { Repondre $id ([WosFen]::AfficherBarre($true)) }
      'quit' { exit 0 }
      default { Repondre $id $null }
    }
  } catch {
    Repondre $id @{ erreur = $_.Exception.Message }
  }
}
